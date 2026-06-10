"""
ATLAS STRATEGY MARKETPLACE
============================
Users can publish, browse, download, rate, and verify trading strategies.

Tables (3):
  marketplace_strategies  — Strategy catalog with config & performance
  marketplace_reviews     — 1-5 star ratings with comments
  marketplace_downloads   — Download/install tracking
"""

import json
import logging
import math
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

logger = logging.getLogger("atlas.strategy_marketplace")

DB_PATH = "/var/www/aitrading/ai-engine/atlas_org/db/atlas.db"
HISTORICAL_DIR = "/var/www/aitrading/ai-engine/historical_data"

# ---------------------------------------------------------------------------
# Schema
# ---------------------------------------------------------------------------

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS marketplace_strategies (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    author_user_id   TEXT NOT NULL DEFAULT 'atlas',
    name             TEXT NOT NULL,
    description      TEXT NOT NULL DEFAULT '',
    strategy_type    TEXT NOT NULL DEFAULT 'trend_following',
    config           TEXT NOT NULL DEFAULT '{}',
    performance      TEXT NOT NULL DEFAULT '{}',
    backtest_verified INTEGER NOT NULL DEFAULT 0,
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL,
    is_public        INTEGER NOT NULL DEFAULT 1,
    downloads        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS marketplace_reviews (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    strategy_id  INTEGER NOT NULL,
    user_id      TEXT NOT NULL,
    rating       INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment      TEXT NOT NULL DEFAULT '',
    created_at   TEXT NOT NULL,
    UNIQUE(strategy_id, user_id)
);

CREATE TABLE IF NOT EXISTS marketplace_downloads (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    strategy_id   INTEGER NOT NULL,
    user_id       TEXT NOT NULL,
    downloaded_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mkt_strat_type
    ON marketplace_strategies(strategy_type);
CREATE INDEX IF NOT EXISTS idx_mkt_strat_downloads
    ON marketplace_strategies(downloads);
CREATE INDEX IF NOT EXISTS idx_mkt_reviews_strategy
    ON marketplace_reviews(strategy_id);
CREATE INDEX IF NOT EXISTS idx_mkt_downloads_strategy
    ON marketplace_downloads(strategy_id);
"""

# ---------------------------------------------------------------------------
# Seed strategies — 5 built-in Atlas strategies
# ---------------------------------------------------------------------------

SEED_STRATEGIES = [
    {
        "name": "Atlas Trend Following",
        "description": "SMA 10/30 crossover with ATR trailing stops. Rides trending markets and exits on momentum loss.",
        "strategy_type": "trend_following",
        "config": {
            "sma_fast": 10,
            "sma_slow": 30,
            "atr_period": 14,
            "atr_multiplier": 2.0,
            "timeframe": "1d",
            "indicators": ["SMA", "ATR"],
        },
        "performance": {
            "win_rate": 52.3,
            "sharpe": 1.45,
            "return_pct": 38.7,
            "trades": 142,
            "max_drawdown": 12.1,
        },
    },
    {
        "name": "Atlas Mean Reversion",
        "description": "RSI 30/70 entries with Bollinger Band confirmation. Buys oversold bounces, sells overbought rejections.",
        "strategy_type": "mean_reversion",
        "config": {
            "rsi_period": 14,
            "rsi_oversold": 30,
            "rsi_overbought": 70,
            "bb_period": 20,
            "bb_std": 2.0,
            "timeframe": "1d",
            "indicators": ["RSI", "Bollinger Bands"],
        },
        "performance": {
            "win_rate": 58.1,
            "sharpe": 1.22,
            "return_pct": 27.5,
            "trades": 98,
            "max_drawdown": 8.9,
        },
    },
    {
        "name": "Atlas Breakout",
        "description": "20-day high/low breakout with volume confirmation. Captures explosive moves with tight stops.",
        "strategy_type": "momentum",
        "config": {
            "breakout_period": 20,
            "volume_multiplier": 1.5,
            "stop_atr_mult": 1.5,
            "timeframe": "1d",
            "indicators": ["Donchian Channel", "Volume"],
        },
        "performance": {
            "win_rate": 41.2,
            "sharpe": 1.61,
            "return_pct": 45.3,
            "trades": 67,
            "max_drawdown": 15.3,
        },
    },
    {
        "name": "Atlas Momentum",
        "description": "Relative strength ranking across BTC, ETH, SOL. Allocates to strongest performers on weekly rebalance.",
        "strategy_type": "momentum",
        "config": {
            "lookback": 20,
            "rebalance_days": 7,
            "top_n": 2,
            "timeframe": "1d",
            "indicators": ["Rate of Change", "Relative Strength"],
        },
        "performance": {
            "win_rate": 55.8,
            "sharpe": 1.38,
            "return_pct": 34.2,
            "trades": 52,
            "max_drawdown": 11.7,
        },
    },
    {
        "name": "Atlas Conservative",
        "description": "50/200 SMA golden/death cross with strict 1% risk per trade. Low frequency, high conviction entries only.",
        "strategy_type": "trend_following",
        "config": {
            "sma_fast": 50,
            "sma_slow": 200,
            "risk_per_trade_pct": 1.0,
            "atr_period": 14,
            "atr_multiplier": 3.0,
            "timeframe": "1d",
            "indicators": ["SMA", "ATR"],
        },
        "performance": {
            "win_rate": 62.5,
            "sharpe": 1.15,
            "return_pct": 18.4,
            "trades": 24,
            "max_drawdown": 6.2,
        },
    },
]


class StrategyMarketplace:
    """Atlas Strategy Marketplace — publish, browse, download, verify."""

    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        self._ensure_schema()
        self._seed_if_empty()

    # ------------------------------------------------------------------
    # DB helpers
    # ------------------------------------------------------------------

    def _conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        return conn

    def _ensure_schema(self):
        with self._conn() as conn:
            conn.executescript(SCHEMA_SQL)

    def _seed_if_empty(self):
        with self._conn() as conn:
            count = conn.execute("SELECT COUNT(*) FROM marketplace_strategies").fetchone()[0]
            if count > 0:
                return
            now = datetime.now(timezone.utc).isoformat()
            for s in SEED_STRATEGIES:
                conn.execute(
                    """INSERT INTO marketplace_strategies
                       (author_user_id, name, description, strategy_type, config,
                        performance, backtest_verified, created_at, updated_at, is_public, downloads)
                       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, 1, 0)""",
                    (
                        "atlas",
                        s["name"],
                        s["description"],
                        s["strategy_type"],
                        json.dumps(s["config"]),
                        json.dumps(s["performance"]),
                        now,
                        now,
                    ),
                )
            conn.commit()
            logger.info("Seeded %d strategies into marketplace", len(SEED_STRATEGIES))

    def _row_to_dict(self, row: sqlite3.Row) -> Dict[str, Any]:
        d = dict(row)
        for key in ("config", "performance"):
            if key in d and isinstance(d[key], str):
                try:
                    d[key] = json.loads(d[key])
                except (json.JSONDecodeError, TypeError):
                    pass
        if "backtest_verified" in d:
            d["backtest_verified"] = bool(d["backtest_verified"])
        if "is_public" in d:
            d["is_public"] = bool(d["is_public"])
        return d

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def publish_strategy(
        self,
        user_id: str,
        name: str,
        description: str,
        strategy_type: str,
        config: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Publish a new strategy to the marketplace."""
        now = datetime.now(timezone.utc).isoformat()
        with self._conn() as conn:
            cur = conn.execute(
                """INSERT INTO marketplace_strategies
                   (author_user_id, name, description, strategy_type, config,
                    performance, backtest_verified, created_at, updated_at, is_public, downloads)
                   VALUES (?, ?, ?, ?, ?, '{}', 0, ?, ?, 1, 0)""",
                (user_id, name, description, strategy_type, json.dumps(config), now, now),
            )
            conn.commit()
            strategy_id = cur.lastrowid
        logger.info("User %s published strategy '%s' (id=%d)", user_id, name, strategy_id)
        return {
            "status": "published",
            "strategy_id": strategy_id,
            "name": name,
            "strategy_type": strategy_type,
        }

    def list_strategies(
        self,
        sort_by: str = "downloads",
        strategy_type: Optional[str] = None,
        limit: int = 50,
    ) -> List[Dict[str, Any]]:
        """Browse public strategies."""
        allowed_sort = {
            "downloads": "downloads DESC",
            "name": "name ASC",
            "created_at": "created_at DESC",
            "sharpe": "json_extract(performance, '$.sharpe') DESC",
        }
        order = allowed_sort.get(sort_by, "downloads DESC")
        query = "SELECT * FROM marketplace_strategies WHERE is_public = 1"
        params: list = []
        if strategy_type:
            query += " AND strategy_type = ?"
            params.append(strategy_type)
        query += f" ORDER BY {order} LIMIT ?"
        params.append(limit)
        with self._conn() as conn:
            rows = conn.execute(query, params).fetchall()
        return [self._row_to_dict(r) for r in rows]

    def get_strategy(self, strategy_id: int) -> Dict[str, Any]:
        """Get full details for a strategy including reviews."""
        with self._conn() as conn:
            row = conn.execute(
                "SELECT * FROM marketplace_strategies WHERE id = ?", (strategy_id,)
            ).fetchone()
            if not row:
                return {"error": "Strategy not found"}
            strategy = self._row_to_dict(row)

            reviews = conn.execute(
                "SELECT * FROM marketplace_reviews WHERE strategy_id = ? ORDER BY created_at DESC",
                (strategy_id,),
            ).fetchall()
            strategy["reviews"] = [dict(r) for r in reviews]

            avg = conn.execute(
                "SELECT AVG(rating) as avg_rating, COUNT(*) as review_count FROM marketplace_reviews WHERE strategy_id = ?",
                (strategy_id,),
            ).fetchone()
            strategy["avg_rating"] = round(avg["avg_rating"], 2) if avg["avg_rating"] else 0.0
            strategy["review_count"] = avg["review_count"]
        return strategy

    def download_strategy(self, strategy_id: int, user_id: str) -> Dict[str, Any]:
        """Download/install a strategy for a user."""
        with self._conn() as conn:
            row = conn.execute(
                "SELECT * FROM marketplace_strategies WHERE id = ?", (strategy_id,)
            ).fetchone()
            if not row:
                return {"error": "Strategy not found"}
            strategy = self._row_to_dict(row)

            now = datetime.now(timezone.utc).isoformat()
            conn.execute(
                "INSERT INTO marketplace_downloads (strategy_id, user_id, downloaded_at) VALUES (?, ?, ?)",
                (strategy_id, user_id, now),
            )
            conn.execute(
                "UPDATE marketplace_strategies SET downloads = downloads + 1 WHERE id = ?",
                (strategy_id,),
            )
            conn.commit()

        logger.info("User %s downloaded strategy %d (%s)", user_id, strategy_id, strategy["name"])
        return {
            "status": "downloaded",
            "strategy_id": strategy_id,
            "name": strategy["name"],
            "strategy_type": strategy["strategy_type"],
            "config": strategy["config"],
        }

    def review_strategy(
        self, strategy_id: int, user_id: str, rating: int, comment: str = ""
    ) -> Dict[str, Any]:
        """Submit a review (upsert — one review per user per strategy)."""
        if not 1 <= rating <= 5:
            return {"error": "Rating must be between 1 and 5"}
        now = datetime.now(timezone.utc).isoformat()
        with self._conn() as conn:
            row = conn.execute(
                "SELECT id FROM marketplace_strategies WHERE id = ?", (strategy_id,)
            ).fetchone()
            if not row:
                return {"error": "Strategy not found"}
            conn.execute(
                """INSERT INTO marketplace_reviews (strategy_id, user_id, rating, comment, created_at)
                   VALUES (?, ?, ?, ?, ?)
                   ON CONFLICT(strategy_id, user_id)
                   DO UPDATE SET rating = excluded.rating, comment = excluded.comment, created_at = excluded.created_at""",
                (strategy_id, user_id, rating, comment, now),
            )
            conn.commit()
        return {"status": "reviewed", "strategy_id": strategy_id, "rating": rating}

    def verify_strategy(self, strategy_id: int) -> Dict[str, Any]:
        """Run backtest verification against local historical CSV data."""
        with self._conn() as conn:
            row = conn.execute(
                "SELECT * FROM marketplace_strategies WHERE id = ?", (strategy_id,)
            ).fetchone()
            if not row:
                return {"error": "Strategy not found"}
            strategy = self._row_to_dict(row)

        try:
            import pandas as pd
            import numpy as np
        except ImportError:
            return {"error": "pandas/numpy not available"}

        config = strategy["config"]
        claimed = strategy["performance"]
        strategy_type = strategy["strategy_type"]

        # Gather results across BTC, ETH, SOL
        csv_files = {
            "BTC": Path(HISTORICAL_DIR) / "btc_daily.csv",
            "ETH": Path(HISTORICAL_DIR) / "eth_daily.csv",
            "SOL": Path(HISTORICAL_DIR) / "sol_daily.csv",
        }

        all_returns: List[float] = []
        total_trades = 0
        total_wins = 0

        for asset, csv_path in csv_files.items():
            if not csv_path.exists():
                continue
            try:
                df = pd.read_csv(csv_path, skiprows=1)
            except Exception:
                continue
            if df.empty or "Close" not in df.columns:
                continue

            # Data is newest-first — reverse for chronological
            df = df.iloc[::-1].reset_index(drop=True)
            df["Close"] = pd.to_numeric(df["Close"], errors="coerce")
            df["Open"] = pd.to_numeric(df["Open"], errors="coerce")
            df["High"] = pd.to_numeric(df["High"], errors="coerce")
            df["Low"] = pd.to_numeric(df["Low"], errors="coerce")
            df.dropna(subset=["Close"], inplace=True)

            if len(df) < 50:
                continue

            # Generate signals based on strategy type
            signals = self._generate_signals(df, strategy_type, config)
            # Calculate trade returns from signals
            trades, wins, rets = self._calculate_returns(df, signals)
            total_trades += trades
            total_wins += wins
            all_returns.extend(rets)

        if total_trades == 0:
            return {
                "strategy_id": strategy_id,
                "verified": False,
                "reason": "No trades generated during backtest",
            }

        # Calculate aggregate metrics
        win_rate = (total_wins / total_trades * 100) if total_trades > 0 else 0.0
        total_return = sum(all_returns) * 100
        daily_returns = all_returns if all_returns else [0.0]
        avg_ret = sum(daily_returns) / len(daily_returns) if daily_returns else 0.0
        std_ret = (
            math.sqrt(sum((r - avg_ret) ** 2 for r in daily_returns) / len(daily_returns))
            if len(daily_returns) > 1
            else 0.001
        )
        sharpe = (avg_ret / std_ret) * math.sqrt(252) if std_ret > 0 else 0.0

        # Max drawdown
        cumulative = [1.0]
        for r in all_returns:
            cumulative.append(cumulative[-1] * (1 + r))
        peak = cumulative[0]
        max_dd = 0.0
        for val in cumulative:
            if val > peak:
                peak = val
            dd = (peak - val) / peak if peak > 0 else 0
            if dd > max_dd:
                max_dd = dd
        max_dd_pct = max_dd * 100

        actual = {
            "win_rate": round(win_rate, 1),
            "sharpe": round(sharpe, 2),
            "return_pct": round(total_return, 1),
            "trades": total_trades,
            "max_drawdown": round(max_dd_pct, 1),
        }

        # Verify: within 20% of claimed performance (if claimed exists)
        verified = True
        if claimed and isinstance(claimed, dict):
            for metric in ("sharpe", "return_pct", "win_rate"):
                claimed_val = claimed.get(metric, 0)
                actual_val = actual.get(metric, 0)
                if claimed_val and claimed_val != 0:
                    deviation = abs(actual_val - claimed_val) / abs(claimed_val)
                    if deviation > 0.20:
                        verified = False
                        break

        # Update DB
        now = datetime.now(timezone.utc).isoformat()
        with self._conn() as conn:
            conn.execute(
                """UPDATE marketplace_strategies
                   SET backtest_verified = ?, performance = ?, updated_at = ?
                   WHERE id = ?""",
                (1 if verified else 0, json.dumps(actual), now, strategy_id),
            )
            conn.commit()

        return {
            "strategy_id": strategy_id,
            "verified": verified,
            "claimed_performance": claimed,
            "actual_performance": actual,
            "assets_tested": list(csv_files.keys()),
        }

    def get_top_strategies(self, n: int = 10) -> List[Dict[str, Any]]:
        """Leaderboard by Sharpe ratio."""
        with self._conn() as conn:
            rows = conn.execute(
                """SELECT * FROM marketplace_strategies
                   WHERE is_public = 1
                   ORDER BY json_extract(performance, '$.sharpe') DESC
                   LIMIT ?""",
                (n,),
            ).fetchall()
        return [self._row_to_dict(r) for r in rows]

    def search_strategies(self, query: str) -> List[Dict[str, Any]]:
        """Search strategies by name or description."""
        pattern = f"%{query}%"
        with self._conn() as conn:
            rows = conn.execute(
                """SELECT * FROM marketplace_strategies
                   WHERE is_public = 1 AND (name LIKE ? OR description LIKE ?)
                   ORDER BY downloads DESC""",
                (pattern, pattern),
            ).fetchall()
        return [self._row_to_dict(r) for r in rows]

    # ------------------------------------------------------------------
    # Signal generation helpers (for verify_strategy)
    # ------------------------------------------------------------------

    def _sma(self, series, period: int):
        """Simple moving average."""
        return series.rolling(window=period, min_periods=period).mean()

    def _atr(self, df, period: int = 14):
        """Average True Range."""
        import pandas as pd

        high = df["High"]
        low = df["Low"]
        close = df["Close"]
        tr1 = high - low
        tr2 = (high - close.shift(1)).abs()
        tr3 = (low - close.shift(1)).abs()
        tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
        return tr.rolling(window=period, min_periods=period).mean()

    def _rsi(self, series, period: int = 14):
        """Relative Strength Index."""
        delta = series.diff()
        gain = delta.where(delta > 0, 0.0).rolling(window=period, min_periods=period).mean()
        loss = (-delta.where(delta < 0, 0.0)).rolling(window=period, min_periods=period).mean()
        rs = gain / loss.replace(0, 1e-10)
        return 100 - (100 / (1 + rs))

    def _bollinger(self, series, period: int = 20, std_mult: float = 2.0):
        """Bollinger Bands — returns (upper, middle, lower)."""
        middle = series.rolling(window=period, min_periods=period).mean()
        std = series.rolling(window=period, min_periods=period).std()
        upper = middle + std_mult * std
        lower = middle - std_mult * std
        return upper, middle, lower

    def _generate_signals(self, df, strategy_type: str, config: Dict) -> List[int]:
        """Generate buy(1)/sell(-1)/hold(0) signals for a dataframe."""
        import numpy as np

        n = len(df)
        signals = [0] * n

        if strategy_type == "trend_following":
            fast_p = config.get("sma_fast", 10)
            slow_p = config.get("sma_slow", 30)
            sma_fast = self._sma(df["Close"], fast_p)
            sma_slow = self._sma(df["Close"], slow_p)
            for i in range(slow_p, n):
                if sma_fast.iloc[i] > sma_slow.iloc[i] and sma_fast.iloc[i - 1] <= sma_slow.iloc[i - 1]:
                    signals[i] = 1  # buy
                elif sma_fast.iloc[i] < sma_slow.iloc[i] and sma_fast.iloc[i - 1] >= sma_slow.iloc[i - 1]:
                    signals[i] = -1  # sell

        elif strategy_type == "mean_reversion":
            rsi_period = config.get("rsi_period", 14)
            rsi_os = config.get("rsi_oversold", 30)
            rsi_ob = config.get("rsi_overbought", 70)
            bb_period = config.get("bb_period", 20)
            bb_std = config.get("bb_std", 2.0)
            rsi = self._rsi(df["Close"], rsi_period)
            bb_upper, bb_mid, bb_lower = self._bollinger(df["Close"], bb_period, bb_std)
            start = max(rsi_period, bb_period)
            for i in range(start, n):
                if not np.isnan(rsi.iloc[i]) and not np.isnan(bb_lower.iloc[i]):
                    if rsi.iloc[i] < rsi_os and df["Close"].iloc[i] <= bb_lower.iloc[i]:
                        signals[i] = 1
                    elif rsi.iloc[i] > rsi_ob and df["Close"].iloc[i] >= bb_upper.iloc[i]:
                        signals[i] = -1

        elif strategy_type == "momentum":
            lookback = config.get("lookback", config.get("breakout_period", 20))
            for i in range(lookback, n):
                high_window = df["Close"].iloc[i - lookback : i].max()
                low_window = df["Close"].iloc[i - lookback : i].min()
                if df["Close"].iloc[i] > high_window:
                    signals[i] = 1
                elif df["Close"].iloc[i] < low_window:
                    signals[i] = -1

        return signals

    def _calculate_returns(self, df, signals: List[int]):
        """Calculate trade returns from signals. Returns (trades, wins, returns_list)."""
        trades = 0
        wins = 0
        returns: List[float] = []
        position = 0  # 0=flat, 1=long
        entry_price = 0.0

        for i in range(len(signals)):
            if signals[i] == 1 and position == 0:
                position = 1
                entry_price = df["Close"].iloc[i]
            elif signals[i] == -1 and position == 1:
                exit_price = df["Close"].iloc[i]
                ret = (exit_price - entry_price) / entry_price
                returns.append(ret)
                trades += 1
                if ret > 0:
                    wins += 1
                position = 0

        # Close open position at last bar
        if position == 1:
            exit_price = df["Close"].iloc[-1]
            ret = (exit_price - entry_price) / entry_price
            returns.append(ret)
            trades += 1
            if ret > 0:
                wins += 1

        return trades, wins, returns
