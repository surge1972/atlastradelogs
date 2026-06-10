"""
ATLAS TRADER PROFILER — Instant Profile from Real History
==========================================================
Analyzes a user's exchange/wallet trade history and profiles them instantly.

Connects to real exchanges via CCXT (read-only), imports trade history,
pairs buys/sells to compute PnL, hold times, win rates, then generates
a complete trader profile with strengths, weaknesses, and autopilot params.

Also accepts questionnaire-only profiles for new users with no history.

Tables (3):
  onboarding_questionnaire — self-reported preferences
  profiler_imports         — import job tracking with progress
  profiler_results         — final computed profile
"""

import hashlib
import json
import logging
import os
import re
import sqlite3
import threading
import time
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

logger = logging.getLogger("atlas.trader_profiler")

DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "db", "atlas.db",
)

# ---------------------------------------------------------------------------
# Schema
# ---------------------------------------------------------------------------

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS onboarding_questionnaire (
    user_id TEXT PRIMARY KEY,
    trading_style TEXT,
    frequency TEXT,
    preferred_coins TEXT,
    goals TEXT,
    capital_range TEXT,
    experience_years INTEGER,
    biggest_weakness TEXT,
    submitted_at TEXT
);

CREATE TABLE IF NOT EXISTS profiler_imports (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    source_type TEXT,
    source_name TEXT,
    api_key_hash TEXT,
    wallet_address TEXT,
    status TEXT DEFAULT 'pending',
    trades_imported INTEGER DEFAULT 0,
    progress_pct INTEGER DEFAULT 0,
    error TEXT,
    started_at TEXT,
    completed_at TEXT
);

CREATE TABLE IF NOT EXISTS profiler_results (
    user_id TEXT PRIMARY KEY,
    trading_style TEXT,
    risk_appetite TEXT,
    preferred_assets TEXT,
    avg_hold_time_hours REAL,
    win_rate REAL,
    profit_factor REAL,
    total_trades_analyzed INTEGER,
    weaknesses TEXT,
    strengths TEXT,
    suggested_autopilot TEXT,
    analysis_summary TEXT,
    source TEXT,
    created_at TEXT
);
"""

# DEX router addresses for swap detection
DEX_ROUTERS = {
    # Solana
    "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4": "Jupiter",
    "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8": "Raydium",
    # EVM
    "0x7a250d5630b4cf539739df2c5dacb4c659f2488d": "Uniswap V2",
    "0xe592427a0aece92de3edee1f18e0157c05861564": "Uniswap V3",
    "0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45": "Uniswap Universal",
    "0xdef1c0ded9bec7f1a1670819833240f027b25eff": "0x Exchange",
}

# ---------------------------------------------------------------------------
# Trader Profiler
# ---------------------------------------------------------------------------

class TraderProfiler:
    """
    Profiles traders from exchange history, wallet history, or questionnaire.
    """

    def __init__(self, db_path: str = None):
        self.db_path = db_path or DB_PATH
        self._ensure_schema()
        # Cache of CCXT instances keyed by import_id
        self._exchanges: Dict[str, Any] = {}
        # Cache of raw trades keyed by user_id
        self._raw_trades: Dict[str, List[dict]] = {}

    # -- DB helpers ---------------------------------------------------------

    def _get_db(self) -> sqlite3.Connection:
        Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.db_path, timeout=30)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        return conn

    def _ensure_schema(self) -> None:
        conn = self._get_db()
        try:
            conn.executescript(SCHEMA_SQL)
            conn.commit()
        finally:
            conn.close()

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()

    # ======================================================================
    # 1. QUESTIONNAIRE
    # ======================================================================

    def save_questionnaire(self, user_id: str, answers: dict) -> dict:
        """Store onboarding questionnaire and create user via UserModel."""
        conn = self._get_db()
        try:
            preferred_coins = answers.get("preferred_coins", [])
            if isinstance(preferred_coins, list):
                preferred_coins = json.dumps(preferred_coins)

            conn.execute(
                """INSERT OR REPLACE INTO onboarding_questionnaire
                   (user_id, trading_style, frequency, preferred_coins, goals,
                    capital_range, experience_years, biggest_weakness, submitted_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    user_id,
                    answers.get("trading_style", ""),
                    answers.get("frequency", ""),
                    preferred_coins,
                    answers.get("goals", ""),
                    answers.get("capital_range", ""),
                    answers.get("experience_years", 0),
                    answers.get("biggest_weakness", ""),
                    self._now(),
                ),
            )
            conn.commit()
        finally:
            conn.close()

        # Create user in UserModel if available
        try:
            from atlas_org.agents.user_model import UserModel
            um = UserModel(self.db_path)
            # Map experience years to level
            years = answers.get("experience_years", 0)
            if years >= 5:
                exp = "expert"
            elif years >= 3:
                exp = "advanced"
            elif years >= 1:
                exp = "intermediate"
            else:
                exp = "beginner"

            style = answers.get("trading_style", "swing")
            risk = "moderate"
            if style == "scalper":
                risk = "aggressive"
            elif style == "position":
                risk = "conservative"

            um.create_user(user_id, risk_tolerance=risk, experience=exp)
            logger.info("Created user model for %s via profiler", user_id)
        except Exception as e:
            logger.warning("Could not create user model for %s: %s", user_id, e)

        return {"status": "saved", "user_id": user_id}

    # ======================================================================
    # 2. CONNECT EXCHANGE
    # ======================================================================

    def connect_exchange(
        self,
        user_id: str,
        exchange_name: str,
        api_key: str,
        secret: str,
        password: str = None,
    ) -> dict:
        """Connect to a real exchange (read-only) and validate credentials."""
        import ccxt

        exchange_name = exchange_name.lower().strip()

        # Build CCXT config — NOT sandbox, we want real history
        config = {
            "apiKey": api_key,
            "secret": secret,
            "enableRateLimit": True,
            "timeout": 30000,
        }
        if password:
            config["password"] = password

        # Create exchange instance
        exchange_cls = getattr(ccxt, exchange_name, None)
        if exchange_cls is None:
            return {"error": f"Unsupported exchange: {exchange_name}"}

        exchange = exchange_cls(config)

        # Validate connection
        try:
            balance = exchange.fetch_balance()
            logger.info("Validated %s connection for %s", exchange_name, user_id)
        except Exception as e:
            return {"error": f"Connection failed: {str(e)}"}

        # Store import record
        import_id = str(uuid.uuid4())
        key_hash = hashlib.sha256(api_key.encode()).hexdigest()[:16]

        conn = self._get_db()
        try:
            conn.execute(
                """INSERT INTO profiler_imports
                   (id, user_id, source_type, source_name, api_key_hash,
                    status, started_at)
                   VALUES (?, ?, 'exchange', ?, ?, 'connected', ?)""",
                (import_id, user_id, exchange_name, key_hash, self._now()),
            )
            conn.commit()
        finally:
            conn.close()

        # Cache the exchange instance
        self._exchanges[import_id] = exchange

        return {
            "status": "connected",
            "import_id": import_id,
            "exchange": exchange_name,
            "balance_available": True,
        }

    # ======================================================================
    # 3. CONNECT WALLET
    # ======================================================================

    def connect_wallet(self, user_id: str, wallet_address: str, chain: str) -> dict:
        """Validate wallet address format and store import record."""
        chain = chain.lower().strip()

        # Validate address format
        if chain == "solana":
            if not re.match(r'^[1-9A-HJ-NP-Za-km-z]{32,44}$', wallet_address):
                return {"error": "Invalid Solana address format"}
        elif chain in ("ethereum", "evm", "bsc", "polygon", "arbitrum", "base"):
            if not re.match(r'^0x[0-9a-fA-F]{40}$', wallet_address):
                return {"error": "Invalid EVM address format"}
        else:
            return {"error": f"Unsupported chain: {chain}"}

        import_id = str(uuid.uuid4())

        conn = self._get_db()
        try:
            conn.execute(
                """INSERT INTO profiler_imports
                   (id, user_id, source_type, source_name, wallet_address,
                    status, started_at)
                   VALUES (?, ?, 'wallet', ?, ?, 'connected', ?)""",
                (import_id, user_id, chain, wallet_address, self._now()),
            )
            conn.commit()
        finally:
            conn.close()

        return {
            "status": "connected",
            "import_id": import_id,
            "chain": chain,
            "wallet_address": wallet_address,
        }

    # ======================================================================
    # 4. FETCH EXCHANGE HISTORY
    # ======================================================================

    def fetch_exchange_history(
        self, user_id: str, import_id: str, months: int = 6
    ) -> dict:
        """Import trade history from connected exchange via CCXT."""
        exchange = self._exchanges.get(import_id)
        if not exchange:
            return {"error": "Exchange not connected. Call connect_exchange first."}

        conn = self._get_db()
        try:
            conn.execute(
                "UPDATE profiler_imports SET status='importing', progress_pct=0 WHERE id=?",
                (import_id,),
            )
            conn.commit()
        finally:
            conn.close()

        since_ts = int(
            (datetime.now(timezone.utc) - timedelta(days=months * 30)).timestamp() * 1000
        )

        all_trades = []
        use_fetch_my_trades = True

        # Try fetch_my_trades first, fall back to fetch_orders
        try:
            # Get markets for pagination
            exchange.load_markets()
            symbols = list(exchange.markets.keys())

            # Filter to USDT and USD pairs for sanity
            tradeable = [
                s for s in symbols
                if s.endswith("/USDT") or s.endswith("/USD") or s.endswith("/BUSD")
            ]
            if not tradeable:
                tradeable = symbols[:50]  # fallback

            total_symbols = len(tradeable)

            for idx, symbol in enumerate(tradeable):
                progress = int(((idx + 1) / total_symbols) * 90)
                self._update_progress(import_id, progress)

                try:
                    if use_fetch_my_trades:
                        trades = self._paginated_fetch_trades(
                            exchange, symbol, since_ts
                        )
                    else:
                        trades = self._paginated_fetch_orders(
                            exchange, symbol, since_ts
                        )

                    for t in trades:
                        all_trades.append(self._normalize_exchange_trade(t, symbol))

                except Exception as e:
                    err_str = str(e).lower()
                    if "not supported" in err_str or "not available" in err_str:
                        if use_fetch_my_trades:
                            use_fetch_my_trades = False
                            logger.info(
                                "fetch_my_trades not supported on %s, falling back to fetch_orders",
                                exchange.id,
                            )
                            try:
                                trades = self._paginated_fetch_orders(
                                    exchange, symbol, since_ts
                                )
                                for t in trades:
                                    all_trades.append(
                                        self._normalize_order_trade(t, symbol)
                                    )
                            except Exception:
                                pass
                    else:
                        logger.debug("Skip %s: %s", symbol, e)
                        continue

        except Exception as e:
            logger.error("Exchange history fetch failed: %s", e)
            conn = self._get_db()
            try:
                conn.execute(
                    "UPDATE profiler_imports SET status='error', error=? WHERE id=?",
                    (str(e)[:500], import_id),
                )
                conn.commit()
            finally:
                conn.close()
            return {"error": str(e), "trades_imported": 0}

        # Store trades
        if user_id not in self._raw_trades:
            self._raw_trades[user_id] = []
        self._raw_trades[user_id].extend(all_trades)

        # Update import record
        conn = self._get_db()
        try:
            conn.execute(
                """UPDATE profiler_imports
                   SET status='completed', trades_imported=?, progress_pct=100,
                       completed_at=?
                   WHERE id=?""",
                (len(all_trades), self._now(), import_id),
            )
            conn.commit()
        finally:
            conn.close()

        logger.info(
            "Imported %d trades for %s from %s",
            len(all_trades), user_id, exchange.id,
        )
        return {"trades_imported": len(all_trades)}

    def _paginated_fetch_trades(self, exchange, symbol: str, since: int) -> list:
        """Paginate through fetch_my_trades using since parameter."""
        all_trades = []
        current_since = since
        limit = 500

        for _ in range(20):  # max 20 pages = 10k trades per symbol
            trades = exchange.fetch_my_trades(symbol, since=current_since, limit=limit)
            if not trades:
                break
            all_trades.extend(trades)
            # Move since to after last trade
            current_since = trades[-1]["timestamp"] + 1
            if len(trades) < limit:
                break
            time.sleep(exchange.rateLimit / 1000)

        return all_trades

    def _paginated_fetch_orders(self, exchange, symbol: str, since: int) -> list:
        """Fallback: paginate through fetch_orders."""
        all_orders = []
        current_since = since
        limit = 500

        for _ in range(20):
            try:
                orders = exchange.fetch_orders(symbol, since=current_since, limit=limit)
            except Exception:
                break
            if not orders:
                break
            # Only filled orders
            filled = [o for o in orders if o.get("status") == "closed"]
            all_orders.extend(filled)
            current_since = orders[-1]["timestamp"] + 1
            if len(orders) < limit:
                break
            time.sleep(exchange.rateLimit / 1000)

        return all_orders

    def _normalize_exchange_trade(self, trade: dict, symbol: str) -> dict:
        """Normalize a CCXT trade to our standard format."""
        return {
            "asset": symbol.split("/")[0],
            "symbol": symbol,
            "direction": trade.get("side", "buy"),
            "price": float(trade.get("price", 0)),
            "size": float(trade.get("amount", 0)),
            "cost": float(trade.get("cost", 0)),
            "timestamp": trade.get("datetime", ""),
            "timestamp_ms": trade.get("timestamp", 0),
            "fee": float((trade.get("fee") or {}).get("cost", 0)),
            "source": "exchange",
        }

    def _normalize_order_trade(self, order: dict, symbol: str) -> dict:
        """Normalize a CCXT order to our standard trade format."""
        return {
            "asset": symbol.split("/")[0],
            "symbol": symbol,
            "direction": order.get("side", "buy"),
            "price": float(order.get("average", 0) or order.get("price", 0)),
            "size": float(order.get("filled", 0) or order.get("amount", 0)),
            "cost": float(order.get("cost", 0)),
            "timestamp": order.get("datetime", ""),
            "timestamp_ms": order.get("timestamp", 0),
            "fee": float((order.get("fee") or {}).get("cost", 0)),
            "source": "exchange",
        }

    def _update_progress(self, import_id: str, pct: int) -> None:
        conn = self._get_db()
        try:
            conn.execute(
                "UPDATE profiler_imports SET progress_pct=? WHERE id=?",
                (min(pct, 100), import_id),
            )
            conn.commit()
        finally:
            conn.close()

    # ======================================================================
    # 5. FETCH WALLET HISTORY
    # ======================================================================

    def fetch_wallet_history(
        self, user_id: str, import_id: str, months: int = 6
    ) -> dict:
        """Import on-chain trade history from wallet address."""
        import requests

        conn = self._get_db()
        try:
            row = conn.execute(
                "SELECT source_name, wallet_address FROM profiler_imports WHERE id=?",
                (import_id,),
            ).fetchone()
            if not row:
                return {"error": "Import record not found"}
            chain = row["source_name"]
            address = row["wallet_address"]

            conn.execute(
                "UPDATE profiler_imports SET status='importing', progress_pct=10 WHERE id=?",
                (import_id,),
            )
            conn.commit()
        finally:
            conn.close()

        trades = []

        try:
            if chain == "solana":
                trades = self._fetch_solana_trades(address, months)
            elif chain in ("ethereum", "evm", "bsc", "polygon", "arbitrum", "base"):
                trades = self._fetch_evm_trades(address, chain, months)
        except Exception as e:
            logger.warning("Wallet history fetch failed for %s: %s", chain, e)
            # Graceful degradation — don't crash
            conn = self._get_db()
            try:
                conn.execute(
                    """UPDATE profiler_imports
                       SET status='completed', trades_imported=0, progress_pct=100,
                           error=?, completed_at=?
                       WHERE id=?""",
                    (f"Partial: {str(e)[:200]}", self._now(), import_id),
                )
                conn.commit()
            finally:
                conn.close()
            return {"trades_imported": 0}

        # Store trades
        if user_id not in self._raw_trades:
            self._raw_trades[user_id] = []
        self._raw_trades[user_id].extend(trades)

        conn = self._get_db()
        try:
            conn.execute(
                """UPDATE profiler_imports
                   SET status='completed', trades_imported=?, progress_pct=100,
                       completed_at=?
                   WHERE id=?""",
                (len(trades), self._now(), import_id),
            )
            conn.commit()
        finally:
            conn.close()

        logger.info("Imported %d wallet trades for %s on %s", len(trades), user_id, chain)
        return {"trades_imported": len(trades)}

    def _fetch_solana_trades(self, address: str, months: int) -> list:
        """Fetch Solana DEX swaps via Helius or Solscan."""
        import requests

        trades = []
        cutoff = datetime.now(timezone.utc) - timedelta(days=months * 30)

        # Try Helius first (free tier)
        helius_key = os.environ.get("HELIUS_API_KEY", "")
        if helius_key:
            url = f"https://api.helius.xyz/v0/addresses/{address}/transactions?api-key={helius_key}&type=SWAP"
            try:
                resp = requests.get(url, timeout=30)
                if resp.status_code == 200:
                    for tx in resp.json():
                        ts = datetime.fromtimestamp(
                            tx.get("timestamp", 0), tz=timezone.utc
                        )
                        if ts < cutoff:
                            continue
                        desc = tx.get("description", "")
                        trades.append({
                            "asset": self._parse_solana_swap_asset(tx),
                            "symbol": "",
                            "direction": "buy" if "bought" in desc.lower() else "sell",
                            "price": 0,
                            "size": 0,
                            "cost": 0,
                            "timestamp": ts.isoformat(),
                            "timestamp_ms": tx.get("timestamp", 0) * 1000,
                            "fee": tx.get("fee", 0) / 1e9,
                            "source": "solana_wallet",
                        })
                    return trades
            except Exception as e:
                logger.debug("Helius fetch failed: %s", e)

        # Fallback: Solscan
        try:
            url = f"https://api.solscan.io/v2/account/transactions?address={address}&limit=50"
            headers = {"Accept": "application/json"}
            resp = requests.get(url, headers=headers, timeout=30)
            if resp.status_code == 200:
                data = resp.json().get("data", [])
                for tx in data:
                    ts_val = tx.get("blockTime", 0)
                    ts = datetime.fromtimestamp(ts_val, tz=timezone.utc) if ts_val else datetime.now(timezone.utc)
                    if ts < cutoff:
                        continue
                    # Filter for DEX interactions
                    programs = tx.get("parsedInstruction", [])
                    is_swap = any(
                        p.get("programId", "") in DEX_ROUTERS for p in programs
                    ) if programs else False
                    if not is_swap:
                        continue
                    trades.append({
                        "asset": "SOL",
                        "symbol": "",
                        "direction": "buy",
                        "price": 0,
                        "size": 0,
                        "cost": 0,
                        "timestamp": ts.isoformat(),
                        "timestamp_ms": ts_val * 1000,
                        "fee": 0,
                        "source": "solana_wallet",
                    })
        except Exception as e:
            logger.debug("Solscan fetch failed: %s", e)

        return trades

    def _fetch_evm_trades(self, address: str, chain: str, months: int) -> list:
        """Fetch EVM DEX swaps via Etherscan-compatible APIs."""
        import requests

        api_urls = {
            "ethereum": "https://api.etherscan.io/api",
            "evm": "https://api.etherscan.io/api",
            "bsc": "https://api.bscscan.com/api",
            "polygon": "https://api.polygonscan.com/api",
            "arbitrum": "https://api.arbiscan.io/api",
            "base": "https://api.basescan.org/api",
        }

        base_url = api_urls.get(chain, api_urls["ethereum"])
        api_key = os.environ.get("ETHERSCAN_API_KEY", "")

        cutoff_ts = int(
            (datetime.now(timezone.utc) - timedelta(days=months * 30)).timestamp()
        )

        trades = []
        try:
            params = {
                "module": "account",
                "action": "txlist",
                "address": address,
                "startblock": 0,
                "endblock": 99999999,
                "sort": "desc",
                "apikey": api_key,
            }
            resp = requests.get(base_url, params=params, timeout=30)
            if resp.status_code != 200:
                return trades

            data = resp.json()
            if data.get("status") != "1":
                return trades

            dex_addrs = {addr.lower() for addr in DEX_ROUTERS}

            for tx in data.get("result", []):
                ts = int(tx.get("timeStamp", 0))
                if ts < cutoff_ts:
                    continue
                to_addr = (tx.get("to") or "").lower()
                if to_addr not in dex_addrs:
                    continue

                value_eth = int(tx.get("value", 0)) / 1e18
                trades.append({
                    "asset": "ETH",
                    "symbol": "",
                    "direction": "buy" if value_eth > 0 else "sell",
                    "price": 0,
                    "size": value_eth,
                    "cost": value_eth,
                    "timestamp": datetime.fromtimestamp(
                        ts, tz=timezone.utc
                    ).isoformat(),
                    "timestamp_ms": ts * 1000,
                    "fee": int(tx.get("gasUsed", 0))
                    * int(tx.get("gasPrice", 0))
                    / 1e18,
                    "source": f"{chain}_wallet",
                })
        except Exception as e:
            logger.debug("EVM fetch failed: %s", e)

        return trades

    def _parse_solana_swap_asset(self, tx: dict) -> str:
        """Extract the main asset from a Helius swap transaction."""
        desc = tx.get("description", "")
        # Helius descriptions look like "X swapped 1.5 SOL for 100 USDC"
        parts = desc.split()
        for i, word in enumerate(parts):
            if word.lower() == "for" and i + 2 < len(parts):
                return parts[i + 2].upper()
            if word.lower() == "swapped" and i + 2 < len(parts):
                return parts[i + 2].upper()
        return "UNKNOWN"

    # ======================================================================
    # 6. RUN ANALYSIS
    # ======================================================================

    def run_analysis(self, user_id: str) -> dict:
        """
        Profile the trader from imported trades and/or questionnaire.
        Returns the full profile dict.
        """
        raw_trades = self._raw_trades.get(user_id, [])

        # Load questionnaire
        conn = self._get_db()
        try:
            q_row = conn.execute(
                "SELECT * FROM onboarding_questionnaire WHERE user_id=?",
                (user_id,),
            ).fetchone()
            questionnaire = dict(q_row) if q_row else None
        finally:
            conn.close()

        if raw_trades:
            profile = self._analyze_from_trades(user_id, raw_trades, questionnaire)
        elif questionnaire:
            profile = self._analyze_from_questionnaire(user_id, questionnaire)
        else:
            return {"error": "No data available. Submit questionnaire or import trades first."}

        # Generate autopilot params
        autopilot = self.generate_autopilot_params(user_id, profile)
        profile["suggested_autopilot"] = autopilot

        # Store result
        self._store_profile(user_id, profile)

        return profile

    def _analyze_from_trades(
        self, user_id: str, raw_trades: list, questionnaire: Optional[dict]
    ) -> dict:
        """Full analysis from real trade data."""
        # Pair buys with sells per asset
        paired = self._pair_trades(raw_trades)

        # Calculate metrics
        total = len(paired)
        wins = [t for t in paired if t["pnl"] > 0]
        losses = [t for t in paired if t["pnl"] <= 0]

        win_rate = len(wins) / total if total > 0 else 0.0
        gross_profit = sum(t["pnl"] for t in wins) if wins else 0.0
        gross_loss = abs(sum(t["pnl"] for t in losses)) if losses else 0.0
        profit_factor = gross_profit / gross_loss if gross_loss > 0 else 999.0

        avg_hold = (
            sum(t["hold_time_hours"] for t in paired) / total if total > 0 else 0.0
        )

        # Trading style from hold time
        if avg_hold < 1:
            style = "scalper"
        elif avg_hold < 24:
            style = "day_trader"
        elif avg_hold < 14 * 24:
            style = "swing"
        else:
            style = "position"

        # Risk appetite from drawdown patterns
        if losses:
            max_consecutive_loss = self._max_consecutive(paired, losing=True)
            avg_loss_pct = (
                sum(t["pnl"] for t in losses) / len(losses)
                if losses
                else 0
            )
            if max_consecutive_loss >= 5 or avg_loss_pct < -10:
                risk = "aggressive"
            elif max_consecutive_loss >= 3 or avg_loss_pct < -5:
                risk = "moderate"
            else:
                risk = "conservative"
        else:
            risk = "moderate"

        # Preferred assets
        asset_counts: Dict[str, int] = {}
        for t in raw_trades:
            a = t.get("asset", "UNKNOWN")
            asset_counts[a] = asset_counts.get(a, 0) + 1
        sorted_assets = sorted(asset_counts.items(), key=lambda x: -x[1])
        preferred = [a for a, _ in sorted_assets[:5]]

        # Strengths and weaknesses
        strengths = self._detect_strengths(paired, asset_counts, win_rate, profit_factor)
        weaknesses = self._detect_weaknesses(
            paired, raw_trades, win_rate, profit_factor, avg_hold
        )

        # Discrepancy check vs questionnaire
        discrepancies = []
        if questionnaire:
            q_style = questionnaire.get("trading_style", "")
            if q_style and q_style != style:
                discrepancies.append(
                    f"Self-reported style '{q_style}' but data shows '{style}'"
                )
            q_coins = questionnaire.get("preferred_coins", "[]")
            try:
                q_coins_list = json.loads(q_coins) if isinstance(q_coins, str) else q_coins
            except Exception:
                q_coins_list = []
            if q_coins_list and preferred:
                actual_set = set(preferred)
                reported_set = set(q_coins_list)
                if not actual_set.intersection(reported_set):
                    discrepancies.append(
                        f"Says prefers {q_coins_list} but actually trades {preferred}"
                    )

        summary = (
            f"Analyzed {total} paired trades. "
            f"{style.replace('_', ' ').title()} with {risk} risk appetite. "
            f"Win rate {win_rate:.1%}, profit factor {profit_factor:.2f}."
        )
        if discrepancies:
            summary += " Discrepancies: " + "; ".join(discrepancies)

        return {
            "user_id": user_id,
            "trading_style": style,
            "risk_appetite": risk,
            "preferred_assets": preferred,
            "avg_hold_time_hours": round(avg_hold, 2),
            "win_rate": round(win_rate, 4),
            "profit_factor": round(profit_factor, 2),
            "total_trades_analyzed": total,
            "weaknesses": weaknesses,
            "strengths": strengths,
            "analysis_summary": summary,
            "source": "exchange_data",
            "discrepancies": discrepancies,
        }

    def _analyze_from_questionnaire(self, user_id: str, q: dict) -> dict:
        """Derive profile from questionnaire answers only."""
        style = q.get("trading_style", "swing")
        weakness = q.get("biggest_weakness", "").lower()

        # Map self-reported style to risk
        risk_map = {
            "scalper": "aggressive",
            "day_trader": "moderate",
            "swing": "moderate",
            "position": "conservative",
            "hodler": "conservative",
        }
        risk = risk_map.get(style, "moderate")

        # Parse preferred coins
        coins = q.get("preferred_coins", "[]")
        try:
            if isinstance(coins, str):
                preferred = json.loads(coins)
            else:
                preferred = coins
        except Exception:
            preferred = []

        # Hold time estimate from style
        hold_map = {
            "scalper": 0.5,
            "day_trader": 6.0,
            "swing": 72.0,
            "position": 336.0,
            "hodler": 720.0,
        }
        avg_hold = hold_map.get(style, 24.0)

        # Strengths from experience
        years = q.get("experience_years", 0)
        strengths = []
        if years >= 3:
            strengths.append("Experienced trader")
        if preferred:
            strengths.append(f"Focused on {', '.join(preferred[:3])}")
        goals = q.get("goals", "")
        if "growth" in goals.lower():
            strengths.append("Growth-oriented mindset")
        if "income" in goals.lower():
            strengths.append("Income-focused strategy")
        if not strengths:
            strengths.append("Willing to learn")

        # Weaknesses from self-report
        weaknesses = []
        weakness_map = {
            "fomo": "FOMO — chases pumps",
            "overtrading": "Overtrades — too many positions",
            "revenge": "Revenge trading after losses",
            "stops": "Weak stop-loss discipline",
            "patience": "Lacks patience — exits too early",
            "greed": "Holds winners too long — gives back gains",
            "risk": "Takes oversized positions",
        }
        for key, msg in weakness_map.items():
            if key in weakness:
                weaknesses.append(msg)
        if not weaknesses:
            weaknesses.append(f"Self-reported: {q.get('biggest_weakness', 'unknown')}")

        freq = q.get("frequency", "daily")
        summary = (
            f"Profile from questionnaire. "
            f"Self-reported {style.replace('_', ' ')} trader, "
            f"trading {freq}, {years} years experience. "
            f"Goals: {goals}."
        )

        return {
            "user_id": user_id,
            "trading_style": style,
            "risk_appetite": risk,
            "preferred_assets": preferred,
            "avg_hold_time_hours": avg_hold,
            "win_rate": 0.0,
            "profit_factor": 0.0,
            "total_trades_analyzed": 0,
            "weaknesses": weaknesses,
            "strengths": strengths,
            "analysis_summary": summary,
            "source": "questionnaire",
            "discrepancies": [],
        }

    # -- Trade pairing & metrics -------------------------------------------

    def _pair_trades(self, trades: list) -> list:
        """Pair buy/sell trades per asset to compute PnL and hold time."""
        from collections import defaultdict

        buys_by_asset: Dict[str, list] = defaultdict(list)
        paired = []

        # Sort chronologically
        sorted_trades = sorted(trades, key=lambda t: t.get("timestamp_ms", 0))

        for t in sorted_trades:
            asset = t.get("asset", "UNKNOWN")
            direction = t.get("direction", "buy")

            if direction == "buy":
                buys_by_asset[asset].append(t)
            elif direction == "sell" and buys_by_asset[asset]:
                buy = buys_by_asset[asset].pop(0)  # FIFO
                buy_price = buy.get("price", 0)
                sell_price = t.get("price", 0)
                size = min(buy.get("size", 0), t.get("size", 0))

                if buy_price > 0 and sell_price > 0:
                    pnl = (sell_price - buy_price) * size
                    pnl_pct = ((sell_price - buy_price) / buy_price) * 100
                else:
                    pnl = 0
                    pnl_pct = 0

                buy_ts = buy.get("timestamp_ms", 0)
                sell_ts = t.get("timestamp_ms", 0)
                hold_hours = (sell_ts - buy_ts) / (1000 * 3600) if buy_ts and sell_ts else 0

                paired.append({
                    "asset": asset,
                    "entry_price": buy_price,
                    "exit_price": sell_price,
                    "size": size,
                    "pnl": pnl,
                    "pnl_pct": pnl_pct,
                    "hold_time_hours": max(hold_hours, 0),
                    "entry_ts": buy.get("timestamp", ""),
                    "exit_ts": t.get("timestamp", ""),
                })

        return paired

    def _max_consecutive(self, paired: list, losing: bool = True) -> int:
        """Count max consecutive wins or losses."""
        max_run = 0
        current = 0
        for t in paired:
            if losing and t["pnl"] <= 0:
                current += 1
            elif not losing and t["pnl"] > 0:
                current += 1
            else:
                max_run = max(max_run, current)
                current = 0
        return max(max_run, current)

    def _detect_strengths(
        self, paired: list, asset_counts: dict, win_rate: float, pf: float
    ) -> list:
        """Generate strengths list from trade data."""
        strengths = []

        if win_rate > 0.6:
            strengths.append(f"Strong win rate ({win_rate:.0%})")
        if pf > 2.0:
            strengths.append(f"Excellent risk/reward (PF {pf:.1f})")

        # Best asset
        if asset_counts:
            top_asset = max(asset_counts.items(), key=lambda x: x[1])
            strengths.append(f"Good {top_asset[0]} conviction ({top_asset[1]} trades)")

        # Quick losers
        if paired:
            losses = [t for t in paired if t["pnl"] <= 0]
            if losses:
                avg_loss_hold = sum(t["hold_time_hours"] for t in losses) / len(losses)
                wins = [t for t in paired if t["pnl"] > 0]
                avg_win_hold = (
                    sum(t["hold_time_hours"] for t in wins) / len(wins)
                    if wins
                    else avg_loss_hold
                )
                if avg_loss_hold < avg_win_hold * 0.5:
                    strengths.append("Cuts losers quickly")

        if not strengths:
            strengths.append("Active trader — building data")

        return strengths

    def _detect_weaknesses(
        self,
        paired: list,
        raw_trades: list,
        win_rate: float,
        pf: float,
        avg_hold: float,
    ) -> list:
        """Generate weaknesses list from trade data."""
        weaknesses = []

        if win_rate < 0.4:
            weaknesses.append(f"Low win rate ({win_rate:.0%}) — entry timing needs work")

        if pf < 1.0 and pf > 0:
            weaknesses.append("Losing money overall — risk/reward is inverted")

        # Overtrading detection: trades on weekends
        weekend_count = 0
        for t in raw_trades:
            ts = t.get("timestamp", "")
            try:
                dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
                if dt.weekday() >= 5:
                    weekend_count += 1
            except Exception:
                pass
        if weekend_count > len(raw_trades) * 0.3:
            weaknesses.append("Overtrades on weekends")

        # FOMO: buying at recent highs (price went up a lot before buy)
        if paired:
            losses = [t for t in paired if t["pnl"] <= 0]
            if losses:
                big_losses = [t for t in losses if t.get("pnl_pct", 0) < -10]
                if len(big_losses) > len(paired) * 0.15:
                    weaknesses.append("Chases pumps — many large losses")

            # Weak stops
            drawdowns = [abs(t["pnl_pct"]) for t in losses if t.get("pnl_pct", 0) < -15]
            if len(drawdowns) >= 3:
                weaknesses.append("Weak stop discipline — holds losers too long")

        if not weaknesses:
            weaknesses.append("Insufficient data for weakness detection")

        return weaknesses

    # ======================================================================
    # 7. GENERATE AUTOPILOT PARAMS
    # ======================================================================

    def generate_autopilot_params(self, user_id: str, profile_data: dict) -> dict:
        """Map trader profile to autopilot trading parameters."""
        risk_appetite = profile_data.get("risk_appetite", "moderate")

        presets = {
            "conservative": {
                "risk_per_trade_pct": 1.0,
                "stop_loss_pct": 3.0,
                "take_profit_pct": 6.0,
                "max_positions": 3,
            },
            "moderate": {
                "risk_per_trade_pct": 2.0,
                "stop_loss_pct": 5.0,
                "take_profit_pct": 10.0,
                "max_positions": 5,
            },
            "aggressive": {
                "risk_per_trade_pct": 3.0,
                "stop_loss_pct": 7.0,
                "take_profit_pct": 15.0,
                "max_positions": 5,
            },
        }

        params = presets.get(risk_appetite, presets["moderate"]).copy()

        # Tokens from preferred assets (top 5)
        preferred = profile_data.get("preferred_assets", [])
        params["tokens"] = preferred[:5] if preferred else ["BTC", "ETH", "SOL"]

        # Capital from questionnaire
        conn = self._get_db()
        try:
            row = conn.execute(
                "SELECT capital_range FROM onboarding_questionnaire WHERE user_id=?",
                (user_id,),
            ).fetchone()
            if row:
                params["capital_range"] = row["capital_range"]
            else:
                params["capital_range"] = "unknown"
        finally:
            conn.close()

        # Always paper mode for initial profile
        params["mode"] = "paper"
        params["trading_style"] = profile_data.get("trading_style", "swing")

        return params

    # ======================================================================
    # 8 & 9. GETTERS
    # ======================================================================

    def get_profile_result(self, user_id: str) -> Optional[dict]:
        """Fetch stored profile from profiler_results."""
        conn = self._get_db()
        try:
            row = conn.execute(
                "SELECT * FROM profiler_results WHERE user_id=?", (user_id,)
            ).fetchone()
            if not row:
                return None
            result = dict(row)
            # Parse JSON fields
            for field in ("preferred_assets", "weaknesses", "strengths", "suggested_autopilot"):
                if result.get(field) and isinstance(result[field], str):
                    try:
                        result[field] = json.loads(result[field])
                    except Exception:
                        pass
            return result
        finally:
            conn.close()

    def get_import_status(self, user_id: str) -> dict:
        """Fetch latest import status and progress."""
        conn = self._get_db()
        try:
            row = conn.execute(
                """SELECT id, source_type, source_name, status, trades_imported,
                          progress_pct, error, started_at, completed_at
                   FROM profiler_imports
                   WHERE user_id=?
                   ORDER BY started_at DESC LIMIT 1""",
                (user_id,),
            ).fetchone()
            if not row:
                return {"status": "no_imports", "progress_pct": 0}
            return dict(row)
        finally:
            conn.close()

    # -- Storage helper ----------------------------------------------------

    def _store_profile(self, user_id: str, profile: dict) -> None:
        """Persist profile to profiler_results table."""
        conn = self._get_db()
        try:
            conn.execute(
                """INSERT OR REPLACE INTO profiler_results
                   (user_id, trading_style, risk_appetite, preferred_assets,
                    avg_hold_time_hours, win_rate, profit_factor,
                    total_trades_analyzed, weaknesses, strengths,
                    suggested_autopilot, analysis_summary, source, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    user_id,
                    profile.get("trading_style"),
                    profile.get("risk_appetite"),
                    json.dumps(profile.get("preferred_assets", [])),
                    profile.get("avg_hold_time_hours", 0),
                    profile.get("win_rate", 0),
                    profile.get("profit_factor", 0),
                    profile.get("total_trades_analyzed", 0),
                    json.dumps(profile.get("weaknesses", [])),
                    json.dumps(profile.get("strengths", [])),
                    json.dumps(profile.get("suggested_autopilot", {})),
                    profile.get("analysis_summary", ""),
                    profile.get("source", ""),
                    self._now(),
                ),
            )
            conn.commit()
        finally:
            conn.close()
