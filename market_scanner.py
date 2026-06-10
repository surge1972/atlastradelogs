"""
ATLAS MARKET SCANNER
======================
Scans all 26 tracked crypto assets for trading opportunities using
multiple signal types: breakout, RSI extreme, volume spike, MA crossover,
funding rate, and regime change.

Reads historical OHLCV from CSV files + live prices from cache.
Stores results in atlas.db for tracking and accuracy evaluation.

Tables (2):
  market_scanner_results — detected signals with strength scores
  scanner_config         — per-user scan preferences
"""

import json
import logging
import math
import os
import sqlite3
import time
from datetime import datetime, timezone, timedelta
from typing import Any, Dict, List, Optional

log = logging.getLogger("atlas.market_scanner")

DB_PATH = "/var/www/aitrading/ai-engine/atlas_org/db/atlas.db"
HISTORICAL_DIR = "/var/www/aitrading/ai-engine/historical_data"
PRICE_CACHE_PATH = "/tmp/atlas_price_cache.json"

try:
    import pandas as pd
    _HAS_PANDAS = True
except ImportError:
    _HAS_PANDAS = False
    log.warning("pandas not installed — market scanner limited")

# ──────────────────────────────────────────────────────────────────────────
# Asset mapping (ticker -> CSV filename)
# ──────────────────────────────────────────────────────────────────────────

_TICKER_CSV = {
    "BTC": "btc_daily.csv",
    "ETH": "eth_daily.csv",
    "SOL": "sol_daily.csv",
    "BNB": "BNB_daily.csv",
    "XRP": "XRP_daily.csv",
    "ADA": "ADA_daily.csv",
    "AVAX": "AVAX_daily.csv",
    "DOT": "DOT_daily.csv",
    "LINK": "LINK_daily.csv",
    "DOGE": "DOGE_daily.csv",
    "UNI": "UNI_daily.csv",
    "ATOM": "ATOM_daily.csv",
    "NEAR": "NEAR_daily.csv",
    "SUI": "SUI_daily.csv",
    "ARB": "ARB_daily.csv",
    "OP": "OP_daily.csv",
    "INJ": "INJ_daily.csv",
    "FET": "FET_daily.csv",
    "RENDER": "RENDER_daily.csv",
    "MATIC": "MATIC_daily.csv",
    "PEPE": "PEPE_daily.csv",
    "APT": "APT_daily.csv",
    "SEI": "SEI_daily.csv",
    "TIA": "TIA_daily.csv",
    "LTC": "LTC_daily.csv",
    "FIL": "FIL_daily.csv",
}

# ──────────────────────────────────────────────────────────────────────────
# Schema
# ──────────────────────────────────────────────────────────────────────────

_SCHEMA = """
CREATE TABLE IF NOT EXISTS market_scanner_results (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp        TEXT NOT NULL,
    asset            TEXT NOT NULL,
    signal_type      TEXT NOT NULL,
    signal_strength  INTEGER NOT NULL,
    direction        TEXT NOT NULL,
    details          TEXT,
    regime           TEXT,
    acted_on         INTEGER DEFAULT 0,
    outcome_pnl      REAL
);

CREATE TABLE IF NOT EXISTS scanner_config (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id               TEXT NOT NULL UNIQUE,
    scan_interval_minutes INTEGER DEFAULT 30,
    enabled_signals       TEXT DEFAULT '["breakout","rsi_extreme","volume_spike","ma_crossover","funding","regime_change"]',
    min_signal_strength   INTEGER DEFAULT 50,
    assets_to_scan        TEXT DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_scanner_ts ON market_scanner_results(timestamp);
CREATE INDEX IF NOT EXISTS idx_scanner_asset ON market_scanner_results(asset);
CREATE INDEX IF NOT EXISTS idx_scanner_type ON market_scanner_results(signal_type);
"""


# ──────────────────────────────────────────────────────────────────────────
# Main class
# ──────────────────────────────────────────────────────────────────────────

class MarketScanner:

    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        self._ensure_tables()

    # ── DB helpers ────────────────────────────────────────────────────────

    def _conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        return conn

    def _ensure_tables(self):
        with self._conn() as conn:
            conn.executescript(_SCHEMA)

    # ── Data loading ─────────────────────────────────────────────────────

    def _load_csv(self, ticker: str) -> Optional["pd.DataFrame"]:
        """Load historical OHLCV from CSV for a given ticker."""
        if not _HAS_PANDAS:
            return None
        fname = _TICKER_CSV.get(ticker)
        if not fname:
            return None
        path = os.path.join(HISTORICAL_DIR, fname)
        if not os.path.exists(path):
            log.debug("CSV not found for %s: %s", ticker, path)
            return None
        try:
            # CryptoDataDownload CSVs have a header comment line
            df = pd.read_csv(path, skiprows=1)
            if df.empty:
                return None
            # Normalize column names
            col_map = {}
            for c in df.columns:
                cl = c.strip().lower()
                if cl == "open":
                    col_map[c] = "open"
                elif cl == "high":
                    col_map[c] = "high"
                elif cl == "low":
                    col_map[c] = "low"
                elif cl == "close":
                    col_map[c] = "close"
                elif cl == "date":
                    col_map[c] = "date"
                elif "volume" in cl and "usdt" not in cl and "usd" not in cl:
                    col_map[c] = "volume"
            df = df.rename(columns=col_map)
            needed = {"open", "high", "low", "close"}
            if not needed.issubset(set(df.columns)):
                log.debug("Missing OHLC columns for %s: have %s", ticker, list(df.columns))
                return None
            # Ensure numeric
            for col in ["open", "high", "low", "close"]:
                df[col] = pd.to_numeric(df[col], errors="coerce")
            if "volume" in df.columns:
                df["volume"] = pd.to_numeric(df["volume"], errors="coerce")
            else:
                df["volume"] = 0.0
            df = df.dropna(subset=["close"])
            # Sort oldest first
            if "date" in df.columns:
                df = df.sort_values("date").reset_index(drop=True)
            else:
                df = df.iloc[::-1].reset_index(drop=True)
            return df
        except Exception as e:
            log.error("Failed to load CSV for %s: %s", ticker, e)
            return None

    def _load_live_prices(self) -> Dict[str, Dict]:
        """Load live prices from the shared price cache."""
        try:
            if not os.path.exists(PRICE_CACHE_PATH):
                return {}
            with open(PRICE_CACHE_PATH, "r") as f:
                data = json.load(f)
            return data.get("prices", {})
        except Exception as e:
            log.error("Failed to load price cache: %s", e)
            return {}

    # ── Technical indicators ─────────────────────────────────────────────

    @staticmethod
    def _calc_rsi(closes: "pd.Series", period: int = 14) -> float:
        """Calculate RSI from a pandas Series of close prices."""
        if len(closes) < period + 1:
            return 50.0
        delta = closes.diff()
        gain = delta.clip(lower=0)
        loss = (-delta.clip(upper=0))
        avg_gain = gain.iloc[-period:].mean()
        avg_loss = loss.iloc[-period:].mean()
        if avg_loss < 1e-10:
            return 100.0
        rs = avg_gain / avg_loss
        return float(100 - (100 / (1 + rs)))

    @staticmethod
    def _calc_sma(series: "pd.Series", period: int) -> float:
        """Simple moving average of last N values."""
        if len(series) < period:
            return float(series.mean()) if len(series) > 0 else 0.0
        return float(series.iloc[-period:].mean())

    # ── Signal detectors ─────────────────────────────────────────────────

    def _detect_breakout(self, df: "pd.DataFrame", ticker: str, live_price: Optional[float]) -> Optional[Dict]:
        """Breakout: price above 20-day high or below 20-day low."""
        if len(df) < 20:
            return None
        recent = df.iloc[-20:]
        high_20 = float(recent["high"].max())
        low_20 = float(recent["low"].min())
        current = live_price if live_price else float(df.iloc[-1]["close"])

        if current > high_20:
            pct_above = (current - high_20) / high_20 * 100
            strength = min(100, int(60 + pct_above * 5))
            return {
                "signal_type": "breakout",
                "signal_strength": strength,
                "direction": "long",
                "details": json.dumps({
                    "current_price": current,
                    "20d_high": round(high_20, 6),
                    "pct_above_high": round(pct_above, 2),
                }),
            }
        elif current < low_20:
            pct_below = (low_20 - current) / low_20 * 100
            strength = min(100, int(60 + pct_below * 5))
            return {
                "signal_type": "breakout",
                "signal_strength": strength,
                "direction": "short",
                "details": json.dumps({
                    "current_price": current,
                    "20d_low": round(low_20, 6),
                    "pct_below_low": round(pct_below, 2),
                }),
            }
        return None

    def _detect_rsi_extreme(self, df: "pd.DataFrame", ticker: str, live_price: Optional[float]) -> Optional[Dict]:
        """RSI extreme: RSI < 30 (oversold) or RSI > 70 (overbought)."""
        if len(df) < 15:
            return None
        rsi = self._calc_rsi(df["close"], 14)
        if rsi < 30:
            strength = min(100, int(70 + (30 - rsi) * 2))
            return {
                "signal_type": "rsi_extreme",
                "signal_strength": strength,
                "direction": "long",
                "details": json.dumps({
                    "rsi": round(rsi, 2),
                    "condition": "oversold",
                    "current_price": live_price or float(df.iloc[-1]["close"]),
                }),
            }
        elif rsi > 70:
            strength = min(100, int(70 + (rsi - 70) * 2))
            return {
                "signal_type": "rsi_extreme",
                "signal_strength": strength,
                "direction": "short",
                "details": json.dumps({
                    "rsi": round(rsi, 2),
                    "condition": "overbought",
                    "current_price": live_price or float(df.iloc[-1]["close"]),
                }),
            }
        return None

    def _detect_volume_spike(self, df: "pd.DataFrame", ticker: str, live_price: Optional[float]) -> Optional[Dict]:
        """Volume spike: current volume > 2x 20-day average."""
        if len(df) < 21 or "volume" not in df.columns:
            return None
        avg_vol_20 = float(df["volume"].iloc[-21:-1].mean())
        if avg_vol_20 < 1e-10:
            return None
        current_vol = float(df["volume"].iloc[-1])
        ratio = current_vol / avg_vol_20

        if ratio >= 2.0:
            strength = min(100, int(55 + (ratio - 2) * 15))
            # Direction based on price move
            prev_close = float(df["close"].iloc[-2]) if len(df) >= 2 else float(df["close"].iloc[-1])
            curr_close = live_price if live_price else float(df["close"].iloc[-1])
            direction = "long" if curr_close > prev_close else "short"
            return {
                "signal_type": "volume_spike",
                "signal_strength": strength,
                "direction": direction,
                "details": json.dumps({
                    "current_volume": round(current_vol, 2),
                    "avg_volume_20d": round(avg_vol_20, 2),
                    "volume_ratio": round(ratio, 2),
                    "current_price": curr_close,
                }),
            }
        return None

    def _detect_ma_crossover(self, df: "pd.DataFrame", ticker: str, live_price: Optional[float]) -> Optional[Dict]:
        """MA crossover: 10-day MA crosses 50-day MA (detected in last 2 days)."""
        if len(df) < 51:
            return None
        closes = df["close"]
        ma10_now = self._calc_sma(closes, 10)
        ma50_now = self._calc_sma(closes, 50)
        # Previous day MAs
        ma10_prev = self._calc_sma(closes.iloc[:-1], 10)
        ma50_prev = self._calc_sma(closes.iloc[:-1], 50)

        golden = ma10_prev <= ma50_prev and ma10_now > ma50_now
        death = ma10_prev >= ma50_prev and ma10_now < ma50_now

        if golden:
            spread_pct = (ma10_now - ma50_now) / ma50_now * 100
            strength = min(100, int(65 + spread_pct * 10))
            return {
                "signal_type": "ma_crossover",
                "signal_strength": max(50, strength),
                "direction": "long",
                "details": json.dumps({
                    "type": "golden_cross",
                    "ma10": round(ma10_now, 6),
                    "ma50": round(ma50_now, 6),
                    "spread_pct": round(spread_pct, 4),
                    "current_price": live_price or float(df.iloc[-1]["close"]),
                }),
            }
        elif death:
            spread_pct = (ma50_now - ma10_now) / ma50_now * 100
            strength = min(100, int(65 + spread_pct * 10))
            return {
                "signal_type": "ma_crossover",
                "signal_strength": max(50, strength),
                "direction": "short",
                "details": json.dumps({
                    "type": "death_cross",
                    "ma10": round(ma10_now, 6),
                    "ma50": round(ma50_now, 6),
                    "spread_pct": round(spread_pct, 4),
                    "current_price": live_price or float(df.iloc[-1]["close"]),
                }),
            }
        return None

    def _detect_funding(self, ticker: str, live_price: Optional[float]) -> Optional[Dict]:
        """Extreme funding rate detection from price cache or CCXT."""
        # Check price cache for funding data (some providers include it)
        prices = self._load_live_prices()
        asset_data = prices.get(ticker, {})
        # Funding rates aren't in CoinGecko cache; try CCXT
        try:
            import ccxt
            exchange = ccxt.binance({"enableRateLimit": True})
            symbol = f"{ticker}/USDT"
            funding = exchange.fetch_funding_rate(symbol)
            rate = funding.get("fundingRate", 0)
            if rate is None:
                return None
            rate = float(rate)
            if abs(rate) > 0.01:  # > 1% is extreme
                strength = min(100, int(70 + abs(rate) * 500))
                # High positive funding = overleveraged longs, contrarian short
                # High negative funding = overleveraged shorts, contrarian long
                direction = "short" if rate > 0 else "long"
                return {
                    "signal_type": "funding",
                    "signal_strength": strength,
                    "direction": direction,
                    "details": json.dumps({
                        "funding_rate": round(rate, 6),
                        "annualized": round(rate * 365 * 3, 2),
                        "interpretation": "overleveraged longs" if rate > 0 else "overleveraged shorts",
                        "current_price": live_price,
                    }),
                }
        except Exception:
            pass  # CCXT not available or symbol not found
        return None

    def _detect_regime_change(self, df: "pd.DataFrame", ticker: str, live_price: Optional[float]) -> Optional[Dict]:
        """Detect regime change using simple rule-based approach (mirrors regime_intel)."""
        if len(df) < 50:
            return None
        closes = df["close"]
        ma20 = self._calc_sma(closes, 20)
        ma50 = self._calc_sma(closes, 50)
        current = live_price if live_price else float(closes.iloc[-1])

        # Current regime
        if current > ma50 and ma20 > ma50:
            regime = "bull_trending"
        elif current < ma50 and ma20 < ma50:
            regime = "bear_trending"
        else:
            regime = "ranging"

        # Check for regime shift (compare to 5 days ago)
        if len(df) < 55:
            return None
        closes_5ago = closes.iloc[:-5]
        ma20_5ago = self._calc_sma(closes_5ago, 20)
        ma50_5ago = self._calc_sma(closes_5ago, 50)
        price_5ago = float(closes_5ago.iloc[-1])

        if price_5ago > ma50_5ago and ma20_5ago > ma50_5ago:
            prev_regime = "bull_trending"
        elif price_5ago < ma50_5ago and ma20_5ago < ma50_5ago:
            prev_regime = "bear_trending"
        else:
            prev_regime = "ranging"

        if regime != prev_regime:
            strength = 75  # regime changes are always significant
            if regime == "bull_trending":
                direction = "long"
                strength = 80
            elif regime == "bear_trending":
                direction = "short"
                strength = 80
            else:
                direction = "long" if current > ma50 else "short"
            return {
                "signal_type": "regime_change",
                "signal_strength": strength,
                "direction": direction,
                "details": json.dumps({
                    "previous_regime": prev_regime,
                    "current_regime": regime,
                    "ma20": round(ma20, 6),
                    "ma50": round(ma50, 6),
                    "current_price": current,
                }),
                "regime": regime,
            }
        return None

    # ── Core scan ────────────────────────────────────────────────────────

    def scan_all_assets(self) -> List[Dict]:
        """
        Scan all 26 tracked assets for trading opportunities.
        Returns list of detected signals sorted by strength (descending).
        """
        if not _HAS_PANDAS:
            return [{"error": "pandas not installed"}]

        live_prices = self._load_live_prices()
        now = datetime.now(timezone.utc).isoformat()
        signals = []

        for ticker in _TICKER_CSV:
            df = self._load_csv(ticker)
            if df is None or len(df) < 5:
                continue

            live = live_prices.get(ticker, {})
            live_price = live.get("price")

            # Get current regime for all signals
            closes = df["close"]
            regime = "unknown"
            if len(df) >= 50:
                ma20 = self._calc_sma(closes, 20)
                ma50 = self._calc_sma(closes, 50)
                cur = live_price if live_price else float(closes.iloc[-1])
                if cur > ma50 and ma20 > ma50:
                    regime = "bull_trending"
                elif cur < ma50 and ma20 < ma50:
                    regime = "bear_trending"
                else:
                    regime = "ranging"

            detectors = [
                self._detect_breakout,
                self._detect_rsi_extreme,
                self._detect_volume_spike,
                self._detect_ma_crossover,
                self._detect_regime_change,
            ]

            for detector in detectors:
                try:
                    result = detector(df, ticker, live_price)
                    if result:
                        signal = {
                            "timestamp": now,
                            "asset": ticker,
                            "signal_type": result["signal_type"],
                            "signal_strength": result["signal_strength"],
                            "direction": result["direction"],
                            "details": result.get("details", "{}"),
                            "regime": result.get("regime", regime),
                            "acted_on": 0,
                            "outcome_pnl": None,
                        }
                        signals.append(signal)
                except Exception as e:
                    log.error("Detector %s failed on %s: %s", detector.__name__, ticker, e)

            # Funding detector (separate — no df needed)
            try:
                fund = self._detect_funding(ticker, live_price)
                if fund:
                    signals.append({
                        "timestamp": now,
                        "asset": ticker,
                        "signal_type": fund["signal_type"],
                        "signal_strength": fund["signal_strength"],
                        "direction": fund["direction"],
                        "details": fund.get("details", "{}"),
                        "regime": regime,
                        "acted_on": 0,
                        "outcome_pnl": None,
                    })
            except Exception as e:
                log.debug("Funding check failed for %s: %s", ticker, e)

        # Sort by signal_strength descending
        signals.sort(key=lambda s: s["signal_strength"], reverse=True)

        # Store in DB
        if signals:
            self._store_signals(signals)

        log.info("Scan complete: %d signals detected across %d assets",
                 len(signals), len(_TICKER_CSV))
        return signals

    def _store_signals(self, signals: List[Dict]):
        """Persist signals to the database."""
        with self._conn() as conn:
            for s in signals:
                conn.execute(
                    """INSERT INTO market_scanner_results
                       (timestamp, asset, signal_type, signal_strength, direction,
                        details, regime, acted_on, outcome_pnl)
                       VALUES (?,?,?,?,?,?,?,?,?)""",
                    (s["timestamp"], s["asset"], s["signal_type"],
                     s["signal_strength"], s["direction"], s["details"],
                     s["regime"], s["acted_on"], s["outcome_pnl"]),
                )
            conn.commit()

    # ── Query methods ────────────────────────────────────────────────────

    def get_top_opportunities(self, n: int = 5) -> List[Dict]:
        """Return the top N highest-strength signals from the most recent scan."""
        with self._conn() as conn:
            # Get most recent timestamp
            row = conn.execute(
                "SELECT MAX(timestamp) as ts FROM market_scanner_results"
            ).fetchone()
            if not row or not row["ts"]:
                return []
            latest_ts = row["ts"]
            rows = conn.execute(
                """SELECT * FROM market_scanner_results
                   WHERE timestamp = ?
                   ORDER BY signal_strength DESC
                   LIMIT ?""",
                (latest_ts, n),
            ).fetchall()
        return [dict(r) for r in rows]

    def get_scanner_history(self, hours: int = 24) -> List[Dict]:
        """Return all signals from the last N hours."""
        cutoff = (datetime.now(timezone.utc) - timedelta(hours=hours)).isoformat()
        with self._conn() as conn:
            rows = conn.execute(
                """SELECT * FROM market_scanner_results
                   WHERE timestamp >= ?
                   ORDER BY timestamp DESC, signal_strength DESC""",
                (cutoff,),
            ).fetchall()
        return [dict(r) for r in rows]

    def evaluate_past_signals(self, days: int = 30) -> Dict[str, Any]:
        """
        Evaluate which signal types have been most accurate over the last N days.
        Compares signal direction against actual price movement 24h after signal.
        """
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        with self._conn() as conn:
            rows = conn.execute(
                """SELECT * FROM market_scanner_results
                   WHERE timestamp >= ?
                   ORDER BY timestamp ASC""",
                (cutoff,),
            ).fetchall()

        if not rows:
            return {"message": "No signals found in the last {} days".format(days), "accuracy": {}}

        live_prices = self._load_live_prices()
        signal_stats: Dict[str, Dict] = {}

        for row in rows:
            r = dict(row)
            stype = r["signal_type"]
            if stype not in signal_stats:
                signal_stats[stype] = {"total": 0, "correct": 0, "avg_strength": 0, "total_strength": 0}

            signal_stats[stype]["total"] += 1
            signal_stats[stype]["total_strength"] += r["signal_strength"]

            # If we have an outcome_pnl, use it
            if r["outcome_pnl"] is not None:
                if r["outcome_pnl"] > 0:
                    signal_stats[stype]["correct"] += 1
            else:
                # Rough check: compare signal price in details to current live price
                try:
                    details = json.loads(r["details"]) if r["details"] else {}
                    signal_price = details.get("current_price")
                    if signal_price and r["asset"] in live_prices:
                        current = live_prices[r["asset"]].get("price", 0)
                        if current and signal_price:
                            move = (current - signal_price) / signal_price
                            if r["direction"] == "long" and move > 0:
                                signal_stats[stype]["correct"] += 1
                            elif r["direction"] == "short" and move < 0:
                                signal_stats[stype]["correct"] += 1
                except Exception:
                    pass

        accuracy = {}
        for stype, stats in signal_stats.items():
            accuracy[stype] = {
                "total_signals": stats["total"],
                "correct": stats["correct"],
                "accuracy_pct": round(stats["correct"] / stats["total"] * 100, 1) if stats["total"] > 0 else 0,
                "avg_strength": round(stats["total_strength"] / stats["total"], 1) if stats["total"] > 0 else 0,
            }

        return {
            "period_days": days,
            "total_signals": sum(s["total"] for s in signal_stats.values()),
            "accuracy_by_type": accuracy,
            "best_signal_type": max(accuracy, key=lambda k: accuracy[k]["accuracy_pct"]) if accuracy else None,
        }

    def configure_scanner(self, user_id: str, config: Dict) -> Dict:
        """Save or update user scanner preferences."""
        with self._conn() as conn:
            existing = conn.execute(
                "SELECT id FROM scanner_config WHERE user_id = ?", (user_id,)
            ).fetchone()

            interval = config.get("scan_interval_minutes", 30)
            enabled = json.dumps(config.get("enabled_signals",
                ["breakout", "rsi_extreme", "volume_spike", "ma_crossover", "funding", "regime_change"]))
            min_strength = config.get("min_signal_strength", 50)
            assets = json.dumps(config.get("assets_to_scan", []))

            if existing:
                conn.execute(
                    """UPDATE scanner_config
                       SET scan_interval_minutes=?, enabled_signals=?,
                           min_signal_strength=?, assets_to_scan=?
                       WHERE user_id=?""",
                    (interval, enabled, min_strength, assets, user_id),
                )
            else:
                conn.execute(
                    """INSERT INTO scanner_config
                       (user_id, scan_interval_minutes, enabled_signals,
                        min_signal_strength, assets_to_scan)
                       VALUES (?,?,?,?,?)""",
                    (user_id, interval, enabled, min_strength, assets),
                )
            conn.commit()

        return {"status": "ok", "user_id": user_id, "config": config}

    def get_config(self, user_id: str) -> Optional[Dict]:
        """Get scanner config for a user."""
        with self._conn() as conn:
            row = conn.execute(
                "SELECT * FROM scanner_config WHERE user_id = ?", (user_id,)
            ).fetchone()
        if not row:
            return None
        r = dict(row)
        r["enabled_signals"] = json.loads(r["enabled_signals"]) if r["enabled_signals"] else []
        r["assets_to_scan"] = json.loads(r["assets_to_scan"]) if r["assets_to_scan"] else []
        return r
