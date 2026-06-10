"""
ATLAS MULTI-STRATEGY RUNNER
==============================
Run multiple trading strategies simultaneously with Darwinian capital
allocation.  Winning strategies get more capital; losers get culled.

Integrates with:
  - strategy_engine.py   — individual strategy signal generation
  - risk_math.py         — position sizing, Kelly, Sharpe
  - live_market_data.py  — real-time prices from CoinGecko
  - regime_intel.py      — HMM market regime detection
  - paper_trading.py     — paper trade execution
  - capital_allocation.py — Riskfolio-Lib allocation

Tables (3):
  multi_strategy_allocations — per-user capital weights per strategy
  strategy_performance       — rolling performance per strategy/asset
  darwinian_log              — promotion/demotion audit trail
"""

import json
import logging
import math
import sqlite3
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

log = logging.getLogger("atlas.multi_strategy")

DB_PATH = "/var/www/aitrading/ai-engine/atlas_org/db/atlas.db"
HISTORICAL_DIR = "/var/www/aitrading/ai-engine/historical_data"

# ---------------------------------------------------------------------------
# Strategy universe
# ---------------------------------------------------------------------------

STRATEGY_CONFIGS = {
    "trend_following": {
        "description": "MA crossover, breakout — ride momentum",
        "default_pct": 50.0,
        "min_pct": 5.0,
        "max_pct": 60.0,
        "ema_fast": 12,
        "ema_slow": 26,
        "atr_period": 14,
        "atr_multiplier": 2.0,
        "min_adx": 25,
        "favoured_regimes": ["bull_trending", "bear_trending"],
    },
    "mean_reversion": {
        "description": "RSI oversold/overbought, Bollinger bounce",
        "default_pct": 20.0,
        "min_pct": 5.0,
        "max_pct": 60.0,
        "bb_period": 20,
        "bb_std": 2.0,
        "rsi_period": 14,
        "rsi_oversold": 30,
        "rsi_overbought": 70,
        "favoured_regimes": ["ranging", "squeeze"],
    },
    "momentum": {
        "description": "Relative strength, volume breakout",
        "default_pct": 15.0,
        "min_pct": 5.0,
        "max_pct": 60.0,
        "lookback": 20,
        "breakout_pct": 2.0,
        "volume_mult": 1.5,
        "rsi_min": 50,
        "favoured_regimes": ["bull_trending", "bull_volatile", "euphoria"],
    },
    "funding_arb": {
        "description": "Funding rate arbitrage opportunities",
        "default_pct": 5.0,
        "min_pct": 5.0,
        "max_pct": 30.0,
        "min_funding_rate": 0.01,
        "max_funding_rate": 0.05,
        "favoured_regimes": ["bull_volatile", "ranging", "euphoria"],
    },
    "cash_reserve": {
        "description": "Always hold minimum cash — safety buffer",
        "default_pct": 10.0,
        "min_pct": 10.0,
        "max_pct": 50.0,
        "favoured_regimes": ["capitulation", "bear_trending", "bear_volatile"],
    },
}

STRATEGY_TYPES = list(STRATEGY_CONFIGS.keys())

# Top assets for multi-strategy scanning
TOP_ASSETS = [
    "BTC", "ETH", "SOL", "BNB", "XRP", "ADA", "AVAX", "DOT",
    "LINK", "MATIC", "UNI", "ATOM", "NEAR", "SUI", "ARB",
    "OP", "INJ", "FET", "RENDER", "DOGE", "PEPE", "APT",
    "SEI", "TIA",
]

# Regime -> strategy weight overrides (additive adjustments)
REGIME_ADJUSTMENTS = {
    "bull_trending":  {"trend_following": +10, "momentum": +5, "mean_reversion": -10, "cash_reserve": -5},
    "bear_trending":  {"trend_following": +5, "cash_reserve": +10, "momentum": -10, "mean_reversion": -5},
    "ranging":        {"mean_reversion": +10, "trend_following": -10, "momentum": -5, "funding_arb": +5},
    "squeeze":        {"mean_reversion": +5, "momentum": +5, "trend_following": -5, "cash_reserve": -5},
    "bull_volatile":  {"momentum": +5, "funding_arb": +5, "trend_following": -5, "cash_reserve": -5},
    "bear_volatile":  {"cash_reserve": +15, "trend_following": -5, "momentum": -5, "mean_reversion": -5},
    "capitulation":   {"cash_reserve": +20, "trend_following": -10, "momentum": -10, "mean_reversion": 0},
    "euphoria":       {"momentum": +10, "funding_arb": +5, "cash_reserve": -10, "mean_reversion": -5},
}


# ---------------------------------------------------------------------------
# Database helpers
# ---------------------------------------------------------------------------

def _get_db() -> sqlite3.Connection:
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def _init_tables():
    """Create multi-strategy tables if they don't exist."""
    conn = _get_db()
    try:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS multi_strategy_allocations (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id         TEXT NOT NULL DEFAULT 'default',
                timestamp       TEXT NOT NULL DEFAULT (datetime('now')),
                strategy_type   TEXT NOT NULL,
                allocated_pct   REAL NOT NULL DEFAULT 0.0,
                allocated_usd   REAL NOT NULL DEFAULT 0.0,
                performance_30d REAL NOT NULL DEFAULT 0.0,
                sharpe_30d      REAL NOT NULL DEFAULT 0.0,
                win_rate_30d    REAL NOT NULL DEFAULT 0.0,
                is_active       INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS ms_strategy_performance (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                strategy_type   TEXT NOT NULL,
                asset           TEXT NOT NULL,
                timestamp       TEXT NOT NULL DEFAULT (datetime('now')),
                trade_count     INTEGER NOT NULL DEFAULT 0,
                win_rate        REAL NOT NULL DEFAULT 0.0,
                total_return_pct REAL NOT NULL DEFAULT 0.0,
                sharpe          REAL NOT NULL DEFAULT 0.0,
                max_drawdown    REAL NOT NULL DEFAULT 0.0,
                regime_at_time  TEXT NOT NULL DEFAULT 'unknown'
            );

            CREATE TABLE IF NOT EXISTS darwinian_log (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp       TEXT NOT NULL DEFAULT (datetime('now')),
                strategy_promoted TEXT,
                strategy_demoted  TEXT,
                reason          TEXT NOT NULL,
                old_allocation  TEXT NOT NULL,
                new_allocation  TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_msa_user
                ON multi_strategy_allocations(user_id, strategy_type);
            CREATE INDEX IF NOT EXISTS idx_msp_strat_asset
                ON ms_strategy_performance(strategy_type, asset);
            CREATE INDEX IF NOT EXISTS idx_darwin_ts
                ON darwinian_log(timestamp);
        """)
        conn.commit()
        log.info("Multi-strategy tables initialised")
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Technical indicator helpers (pure math, no external deps required)
# ---------------------------------------------------------------------------

def _ema(prices: List[float], period: int) -> List[float]:
    """Exponential moving average."""
    if not prices or period <= 0:
        return []
    k = 2.0 / (period + 1)
    ema_vals = [prices[0]]
    for p in prices[1:]:
        ema_vals.append(p * k + ema_vals[-1] * (1 - k))
    return ema_vals


def _sma(prices: List[float], period: int) -> Optional[float]:
    """Simple moving average of last `period` values."""
    if len(prices) < period:
        return None
    return sum(prices[-period:]) / period


def _rsi(prices: List[float], period: int = 14) -> float:
    """Relative Strength Index."""
    if len(prices) < period + 1:
        return 50.0
    deltas = [prices[i] - prices[i - 1] for i in range(1, len(prices))]
    recent = deltas[-period:]
    gains = [d for d in recent if d > 0]
    losses = [-d for d in recent if d < 0]
    avg_gain = sum(gains) / period if gains else 0.0
    avg_loss = sum(losses) / period if losses else 0.0001
    rs = avg_gain / avg_loss
    return 100.0 - (100.0 / (1.0 + rs))


def _bollinger(prices: List[float], period: int = 20, num_std: float = 2.0) -> Dict[str, float]:
    """Bollinger Bands."""
    if len(prices) < period:
        return {"upper": 0.0, "middle": 0.0, "lower": 0.0, "pct_b": 0.5}
    window = prices[-period:]
    mid = sum(window) / period
    variance = sum((p - mid) ** 2 for p in window) / period
    std = math.sqrt(variance) if variance > 0 else 0.0001
    upper = mid + num_std * std
    lower = mid - num_std * std
    band_width = upper - lower
    pct_b = (prices[-1] - lower) / band_width if band_width > 0 else 0.5
    return {"upper": upper, "middle": mid, "lower": lower, "pct_b": pct_b}


def _atr(highs: List[float], lows: List[float], closes: List[float], period: int = 14) -> float:
    """Average True Range."""
    if len(closes) < period + 1:
        # Fallback: use simple high-low range
        if highs and lows:
            return sum(h - l for h, l in zip(highs[-period:], lows[-period:])) / min(len(highs), period)
        return 0.0
    trs = []
    for i in range(1, len(closes)):
        tr = max(
            highs[i] - lows[i],
            abs(highs[i] - closes[i - 1]),
            abs(lows[i] - closes[i - 1]),
        )
        trs.append(tr)
    return sum(trs[-period:]) / period


def _returns(prices: List[float]) -> List[float]:
    """Daily returns from price series."""
    if len(prices) < 2:
        return []
    return [(prices[i] - prices[i - 1]) / prices[i - 1] for i in range(1, len(prices))]


def _sharpe(returns_list: List[float], risk_free: float = 0.0) -> float:
    """Annualised Sharpe ratio."""
    if len(returns_list) < 2:
        return 0.0
    n = len(returns_list)
    mean_r = sum(returns_list) / n
    variance = sum((r - mean_r) ** 2 for r in returns_list) / (n - 1)
    std = math.sqrt(variance) if variance > 0 else 0.0
    if std == 0:
        return 0.0
    return round((mean_r - risk_free) / std * math.sqrt(365), 4)


def _max_drawdown(equity: List[float]) -> float:
    """Maximum drawdown as percentage."""
    if len(equity) < 2:
        return 0.0
    peak = equity[0]
    max_dd = 0.0
    for val in equity:
        if val > peak:
            peak = val
        dd = (peak - val) / peak * 100.0 if peak > 0 else 0.0
        if dd > max_dd:
            max_dd = dd
    return round(max_dd, 4)


# ---------------------------------------------------------------------------
# Historical data loader
# ---------------------------------------------------------------------------

def _load_historical(asset: str) -> Dict[str, List[float]]:
    """Load OHLCV from historical CSV. Returns dict with open/high/low/close/volume lists."""
    import csv
    import os

    # Try both upper and lower case filenames
    for name in [f"{asset.upper()}_daily.csv", f"{asset.lower()}_daily.csv"]:
        path = os.path.join(HISTORICAL_DIR, name)
        if os.path.exists(path):
            break
    else:
        return {"open": [], "high": [], "low": [], "close": [], "volume": []}

    opens, highs, lows, closes, volumes = [], [], [], [], []
    try:
        with open(path, "r") as f:
            reader = csv.reader(f)
            header_found = False
            for row in reader:
                if not header_found:
                    # Skip comment/header lines
                    if row and ("Date" in row[0] or "Unix" in row[0] or "date" in row[0].lower()):
                        header_found = True
                    elif row and row[0].startswith("http"):
                        continue  # CryptoDataDownload header
                    elif row and row[0].isdigit():
                        header_found = True  # No header, data starts
                    else:
                        continue
                    if "Date" in str(row) or "Unix" in str(row):
                        continue  # Skip the actual header row
                if not row or len(row) < 6:
                    continue
                try:
                    opens.append(float(row[3]))
                    highs.append(float(row[4]))
                    lows.append(float(row[5]))
                    closes.append(float(row[6]))
                    volumes.append(float(row[7]) if len(row) > 7 else 0.0)
                except (ValueError, IndexError):
                    continue
    except Exception as e:
        log.warning("Failed to load historical data for %s: %s", asset, e)
        return {"open": [], "high": [], "low": [], "close": [], "volume": []}

    # Data is often newest-first; reverse to oldest-first for indicators
    if closes and len(closes) > 1 and opens[0] > opens[-1] * 1.5:
        opens.reverse()
        highs.reverse()
        lows.reverse()
        closes.reverse()
        volumes.reverse()

    return {"open": opens, "high": highs, "low": lows, "close": closes, "volume": volumes}


# ---------------------------------------------------------------------------
# Signal generation per strategy type
# ---------------------------------------------------------------------------

def _signal_trend_following(asset: str, data: Dict[str, List[float]]) -> Dict[str, Any]:
    """MA crossover + ATR trailing stop."""
    closes = data.get("close", [])
    highs = data.get("high", [])
    lows = data.get("low", [])
    if len(closes) < 30:
        return {"signal": "hold", "confidence": 0.0, "reason": "Insufficient data"}

    cfg = STRATEGY_CONFIGS["trend_following"]
    ema_f = _ema(closes, cfg["ema_fast"])
    ema_s = _ema(closes, cfg["ema_slow"])
    atr_val = _atr(highs, lows, closes, cfg["atr_period"])
    price = closes[-1]

    # Crossover detection
    if len(ema_f) >= 2 and len(ema_s) >= 2:
        fast_now, fast_prev = ema_f[-1], ema_f[-2]
        slow_now, slow_prev = ema_s[-1], ema_s[-2]

        if fast_prev <= slow_prev and fast_now > slow_now:
            # Bullish crossover
            stop = price - atr_val * cfg["atr_multiplier"]
            tp = price + atr_val * cfg["atr_multiplier"] * 2
            return {
                "signal": "long",
                "confidence": 0.7,
                "entry": round(price, 2),
                "stop_loss": round(stop, 2),
                "take_profit": round(tp, 2),
                "reason": f"EMA {cfg['ema_fast']}/{cfg['ema_slow']} bullish crossover",
            }
        elif fast_prev >= slow_prev and fast_now < slow_now:
            # Bearish crossover
            stop = price + atr_val * cfg["atr_multiplier"]
            tp = price - atr_val * cfg["atr_multiplier"] * 2
            return {
                "signal": "short",
                "confidence": 0.65,
                "entry": round(price, 2),
                "stop_loss": round(stop, 2),
                "take_profit": round(tp, 2),
                "reason": f"EMA {cfg['ema_fast']}/{cfg['ema_slow']} bearish crossover",
            }

    # Trend continuation
    if ema_f and ema_s and ema_f[-1] > ema_s[-1]:
        return {"signal": "hold_long", "confidence": 0.5, "reason": "Uptrend intact"}
    elif ema_f and ema_s and ema_f[-1] < ema_s[-1]:
        return {"signal": "hold_short", "confidence": 0.5, "reason": "Downtrend intact"}

    return {"signal": "hold", "confidence": 0.3, "reason": "No clear trend signal"}


def _signal_mean_reversion(asset: str, data: Dict[str, List[float]]) -> Dict[str, Any]:
    """RSI + Bollinger Bands mean reversion."""
    closes = data.get("close", [])
    if len(closes) < 25:
        return {"signal": "hold", "confidence": 0.0, "reason": "Insufficient data"}

    cfg = STRATEGY_CONFIGS["mean_reversion"]
    rsi = _rsi(closes, cfg["rsi_period"])
    bb = _bollinger(closes, cfg["bb_period"], cfg["bb_std"])
    price = closes[-1]

    # Oversold + at lower Bollinger Band
    if rsi < cfg["rsi_oversold"] and bb["pct_b"] < 0.1:
        stop = bb["lower"] * 0.98
        tp = bb["middle"]
        return {
            "signal": "long",
            "confidence": 0.75,
            "entry": round(price, 2),
            "stop_loss": round(stop, 2),
            "take_profit": round(tp, 2),
            "reason": f"RSI {rsi:.0f} oversold + price at lower BB",
        }
    # Overbought + at upper Bollinger Band
    elif rsi > cfg["rsi_overbought"] and bb["pct_b"] > 0.9:
        stop = bb["upper"] * 1.02
        tp = bb["middle"]
        return {
            "signal": "short",
            "confidence": 0.7,
            "entry": round(price, 2),
            "stop_loss": round(stop, 2),
            "take_profit": round(tp, 2),
            "reason": f"RSI {rsi:.0f} overbought + price at upper BB",
        }
    # Mild oversold
    elif rsi < 40 and bb["pct_b"] < 0.3:
        return {"signal": "lean_long", "confidence": 0.4, "reason": f"RSI {rsi:.0f} mildly oversold"}
    # Mild overbought
    elif rsi > 60 and bb["pct_b"] > 0.7:
        return {"signal": "lean_short", "confidence": 0.4, "reason": f"RSI {rsi:.0f} mildly overbought"}

    return {"signal": "hold", "confidence": 0.3, "reason": f"RSI {rsi:.0f} neutral, BB %B {bb['pct_b']:.2f}"}


def _signal_momentum(asset: str, data: Dict[str, List[float]]) -> Dict[str, Any]:
    """Relative strength + volume breakout."""
    closes = data.get("close", [])
    volumes = data.get("volume", [])
    highs = data.get("high", [])
    lows = data.get("low", [])
    if len(closes) < 25:
        return {"signal": "hold", "confidence": 0.0, "reason": "Insufficient data"}

    cfg = STRATEGY_CONFIGS["momentum"]
    lookback = cfg["lookback"]
    price = closes[-1]
    rsi = _rsi(closes, 14)

    # Price breakout
    if len(closes) >= lookback:
        high_n = max(closes[-lookback:])
        breakout_thresh = high_n * (1 + cfg["breakout_pct"] / 100.0)

        # Volume confirmation
        vol_avg = sum(volumes[-lookback:]) / lookback if volumes and len(volumes) >= lookback else 0
        vol_now = volumes[-1] if volumes else 0
        vol_confirmed = vol_now > vol_avg * cfg["volume_mult"] if vol_avg > 0 else False

        if price >= breakout_thresh and rsi > cfg["rsi_min"] and vol_confirmed:
            atr_val = _atr(highs, lows, closes, 14)
            stop = price - atr_val * 2
            tp = price + atr_val * 3
            return {
                "signal": "long",
                "confidence": 0.7,
                "entry": round(price, 2),
                "stop_loss": round(stop, 2),
                "take_profit": round(tp, 2),
                "reason": f"Breakout above {lookback}-day high with volume confirmation",
            }
        elif price >= breakout_thresh and rsi > cfg["rsi_min"]:
            return {"signal": "lean_long", "confidence": 0.45, "reason": "Price breakout, awaiting volume"}

    # Relative strength (price vs 20-day SMA)
    sma_20 = _sma(closes, 20)
    if sma_20 and price > sma_20 * 1.03:
        return {"signal": "lean_long", "confidence": 0.4, "reason": "Strong relative performance"}
    elif sma_20 and price < sma_20 * 0.97:
        return {"signal": "lean_short", "confidence": 0.4, "reason": "Weak relative performance"}

    return {"signal": "hold", "confidence": 0.3, "reason": "No momentum signal"}


def _signal_funding_arb(asset: str, _data: Dict[str, List[float]]) -> Dict[str, Any]:
    """Funding rate arbitrage — check if funding is extreme."""
    # Try to get live funding rates
    try:
        from atlas_org.agents.live_market_data import LiveMarketData
        lmd = LiveMarketData()
        rates = lmd.get_funding_rates()
        ticker = asset.upper()
        if ticker in rates:
            rate = rates[ticker]
            cfg = STRATEGY_CONFIGS["funding_arb"]
            if rate > cfg["min_funding_rate"]:
                return {
                    "signal": "short",
                    "confidence": min(0.6 + rate * 5, 0.85),
                    "reason": f"Funding rate {rate:.4f} — short bias profitable",
                    "funding_rate": rate,
                }
            elif rate < -cfg["min_funding_rate"]:
                return {
                    "signal": "long",
                    "confidence": min(0.6 + abs(rate) * 5, 0.85),
                    "reason": f"Funding rate {rate:.4f} — long bias profitable",
                    "funding_rate": rate,
                }
    except Exception as e:
        log.debug("Funding rate lookup failed for %s: %s", asset, e)

    return {"signal": "hold", "confidence": 0.2, "reason": "Funding rate neutral or unavailable"}


SIGNAL_GENERATORS = {
    "trend_following": _signal_trend_following,
    "mean_reversion": _signal_mean_reversion,
    "momentum": _signal_momentum,
    "funding_arb": _signal_funding_arb,
}


# ---------------------------------------------------------------------------
# MultiStrategy class
# ---------------------------------------------------------------------------

class MultiStrategy:
    """Multi-strategy runner with Darwinian capital allocation."""

    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        _init_tables()
        log.info("MultiStrategy initialised")

    def _db(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=30)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        return conn

    # ------------------------------------------------------------------
    # 1. get_current_allocation
    # ------------------------------------------------------------------

    def get_current_allocation(self, user_id: str = "default") -> Dict[str, Any]:
        """Return current strategy weights for a user."""
        conn = self._db()
        try:
            rows = conn.execute(
                """SELECT strategy_type, allocated_pct, allocated_usd,
                          performance_30d, sharpe_30d, win_rate_30d, is_active
                   FROM multi_strategy_allocations
                   WHERE user_id = ?
                   ORDER BY allocated_pct DESC""",
                (user_id,),
            ).fetchall()

            if not rows:
                # Bootstrap with defaults
                self._bootstrap_allocation(user_id, conn)
                rows = conn.execute(
                    """SELECT strategy_type, allocated_pct, allocated_usd,
                              performance_30d, sharpe_30d, win_rate_30d, is_active
                       FROM multi_strategy_allocations
                       WHERE user_id = ?
                       ORDER BY allocated_pct DESC""",
                    (user_id,),
                ).fetchall()

            allocations = {}
            total_pct = 0.0
            for r in rows:
                allocations[r["strategy_type"]] = {
                    "allocated_pct": r["allocated_pct"],
                    "allocated_usd": r["allocated_usd"],
                    "performance_30d": r["performance_30d"],
                    "sharpe_30d": r["sharpe_30d"],
                    "win_rate_30d": r["win_rate_30d"],
                    "is_active": bool(r["is_active"]),
                }
                total_pct += r["allocated_pct"]

            return {
                "user_id": user_id,
                "total_allocated_pct": round(total_pct, 2),
                "strategy_count": len(allocations),
                "allocations": allocations,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        finally:
            conn.close()

    def _bootstrap_allocation(self, user_id: str, conn: sqlite3.Connection):
        """Seed default allocations for a new user."""
        now = datetime.now(timezone.utc).isoformat()
        for stype, cfg in STRATEGY_CONFIGS.items():
            conn.execute(
                """INSERT OR REPLACE INTO multi_strategy_allocations
                   (user_id, timestamp, strategy_type, allocated_pct, allocated_usd,
                    performance_30d, sharpe_30d, win_rate_30d, is_active)
                   VALUES (?, ?, ?, ?, 0.0, 0.0, 0.0, 0.0, 1)""",
                (user_id, now, stype, cfg["default_pct"]),
            )
        conn.commit()
        log.info("Bootstrapped default allocation for user %s", user_id)

    # ------------------------------------------------------------------
    # 2. propose_trades
    # ------------------------------------------------------------------

    def propose_trades(self, user_id: str = "default") -> Dict[str, Any]:
        """Each strategy independently generates proposals, then combine."""
        alloc = self.get_current_allocation(user_id)
        proposals = []
        strategy_proposals = {}

        for stype in STRATEGY_TYPES:
            if stype == "cash_reserve":
                continue
            if stype not in alloc["allocations"]:
                continue
            if not alloc["allocations"][stype]["is_active"]:
                continue

            weight = alloc["allocations"][stype]["allocated_pct"] / 100.0
            strat_proposals = []

            for asset in TOP_ASSETS:
                data = _load_historical(asset)
                if not data["close"]:
                    continue

                gen = SIGNAL_GENERATORS.get(stype)
                if not gen:
                    continue

                sig = gen(asset, data)
                if sig["signal"] in ("long", "short"):
                    sig["asset"] = asset
                    sig["strategy"] = stype
                    sig["weight"] = weight
                    sig["weighted_confidence"] = round(sig["confidence"] * weight, 4)
                    strat_proposals.append(sig)

            # Sort by confidence within each strategy
            strat_proposals.sort(key=lambda x: x["confidence"], reverse=True)
            strategy_proposals[stype] = strat_proposals
            proposals.extend(strat_proposals)

        # Sort combined by weighted confidence
        proposals.sort(key=lambda x: x.get("weighted_confidence", 0), reverse=True)

        return {
            "user_id": user_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "total_proposals": len(proposals),
            "by_strategy": {k: len(v) for k, v in strategy_proposals.items()},
            "top_proposals": proposals[:10],
            "all_proposals": proposals,
        }

    # ------------------------------------------------------------------
    # 3. rebalance_strategies
    # ------------------------------------------------------------------

    def rebalance_strategies(self, user_id: str = "default") -> Dict[str, Any]:
        """Darwinian rebalance: winning strategies get more, losers get less."""
        return self.darwinian_rebalance(user_id)

    # ------------------------------------------------------------------
    # 4. evaluate_strategies
    # ------------------------------------------------------------------

    def evaluate_strategies(self, user_id: str = "default", days: int = 30) -> Dict[str, Any]:
        """Performance metrics per strategy over last N days."""
        conn = self._db()
        try:
            cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
            results = {}

            for stype in STRATEGY_TYPES:
                if stype == "cash_reserve":
                    results[stype] = {
                        "trade_count": 0,
                        "win_rate": 0.0,
                        "total_return_pct": 0.0,
                        "sharpe": 0.0,
                        "max_drawdown": 0.0,
                        "status": "reserve — no trades",
                    }
                    continue

                rows = conn.execute(
                    """SELECT trade_count, win_rate, total_return_pct, sharpe, max_drawdown, asset
                       FROM ms_strategy_performance
                       WHERE strategy_type = ? AND timestamp >= ?
                       ORDER BY timestamp DESC""",
                    (stype, cutoff),
                ).fetchall()

                if rows:
                    total_trades = sum(r["trade_count"] for r in rows)
                    avg_wr = sum(r["win_rate"] for r in rows) / len(rows) if rows else 0
                    total_ret = sum(r["total_return_pct"] for r in rows)
                    avg_sharpe = sum(r["sharpe"] for r in rows) / len(rows) if rows else 0
                    worst_dd = max(r["max_drawdown"] for r in rows) if rows else 0
                    results[stype] = {
                        "trade_count": total_trades,
                        "win_rate": round(avg_wr, 2),
                        "total_return_pct": round(total_ret, 2),
                        "sharpe": round(avg_sharpe, 4),
                        "max_drawdown": round(worst_dd, 2),
                        "assets_covered": len(rows),
                    }
                else:
                    # Generate performance from historical signals
                    perf = self._simulate_strategy_performance(stype, days)
                    results[stype] = perf

            return {
                "user_id": user_id,
                "evaluation_period_days": days,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "strategies": results,
            }
        finally:
            conn.close()

    def _simulate_strategy_performance(self, stype: str, days: int) -> Dict[str, Any]:
        """Simulate strategy performance from historical data when no DB records exist."""
        all_returns = []
        trade_count = 0
        wins = 0

        for asset in ["BTC", "ETH", "SOL", "BNB", "AVAX"]:
            data = _load_historical(asset)
            closes = data.get("close", [])
            if len(closes) < days:
                continue

            recent = closes[-days:]
            rets = _returns(recent)
            gen = SIGNAL_GENERATORS.get(stype)
            if not gen:
                continue

            # Simulate: generate signal at each point and measure next-day return
            for i in range(max(30, len(recent) - days), len(recent) - 1):
                window = {"close": recent[:i + 1], "high": data.get("high", [])[:i + 1],
                           "low": data.get("low", [])[:i + 1], "volume": data.get("volume", [])[:i + 1]}
                sig = gen(asset, window)
                if sig["signal"] == "long" and i < len(rets):
                    all_returns.append(rets[i])
                    trade_count += 1
                    if rets[i] > 0:
                        wins += 1
                elif sig["signal"] == "short" and i < len(rets):
                    all_returns.append(-rets[i])
                    trade_count += 1
                    if rets[i] < 0:
                        wins += 1

        wr = (wins / trade_count * 100.0) if trade_count > 0 else 0.0
        total_ret = sum(all_returns) * 100.0 if all_returns else 0.0
        sharpe = _sharpe(all_returns) if all_returns else 0.0

        # Build equity curve for drawdown
        equity = [10000.0]
        for r in all_returns:
            equity.append(equity[-1] * (1 + r))
        dd = _max_drawdown(equity)

        return {
            "trade_count": trade_count,
            "win_rate": round(wr, 2),
            "total_return_pct": round(total_ret, 2),
            "sharpe": round(sharpe, 4),
            "max_drawdown": round(dd, 2),
            "assets_covered": 5,
            "simulated": True,
        }

    # ------------------------------------------------------------------
    # 5. adjust_for_regime
    # ------------------------------------------------------------------

    def adjust_for_regime(self, user_id: str = "default", regime: Optional[str] = None) -> Dict[str, Any]:
        """Shift allocation based on market regime."""
        # Auto-detect regime if not provided
        if not regime:
            try:
                from atlas_org.agents.regime_intel import RegimeIntel
                ri = RegimeIntel()
                result = ri.detect_regime("BTC")
                regime = result.regime if hasattr(result, "regime") else "ranging"
                ri.close()
            except Exception as e:
                log.warning("Regime detection failed, defaulting to 'ranging': %s", e)
                regime = "ranging"

        adjustments = REGIME_ADJUSTMENTS.get(regime, {})
        if not adjustments:
            return {
                "user_id": user_id,
                "regime": regime,
                "adjusted": False,
                "reason": f"No adjustment rules for regime '{regime}'",
            }

        alloc = self.get_current_allocation(user_id)
        old_alloc = {s: v["allocated_pct"] for s, v in alloc["allocations"].items()}
        new_alloc = dict(old_alloc)

        # Apply regime adjustments
        for stype, adj in adjustments.items():
            if stype in new_alloc:
                new_alloc[stype] = new_alloc[stype] + adj

        # Enforce constraints
        new_alloc = self._enforce_constraints(new_alloc)

        # Save updated allocations
        conn = self._db()
        try:
            now = datetime.now(timezone.utc).isoformat()
            for stype, pct in new_alloc.items():
                conn.execute(
                    """UPDATE multi_strategy_allocations
                       SET allocated_pct = ?, timestamp = ?
                       WHERE user_id = ? AND strategy_type = ?""",
                    (pct, now, user_id, stype),
                )
            conn.commit()

            # Log the regime adjustment
            conn.execute(
                """INSERT INTO darwinian_log
                   (timestamp, strategy_promoted, strategy_demoted, reason,
                    old_allocation, new_allocation)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (
                    now,
                    max(adjustments, key=adjustments.get) if adjustments else None,
                    min(adjustments, key=adjustments.get) if adjustments else None,
                    f"Regime adjustment: {regime}",
                    json.dumps(old_alloc),
                    json.dumps(new_alloc),
                ),
            )
            conn.commit()
        finally:
            conn.close()

        return {
            "user_id": user_id,
            "regime": regime,
            "adjusted": True,
            "old_allocation": old_alloc,
            "new_allocation": new_alloc,
            "adjustments_applied": adjustments,
        }

    # ------------------------------------------------------------------
    # 6. get_strategy_signals
    # ------------------------------------------------------------------

    def get_strategy_signals(self, asset: str) -> Dict[str, Any]:
        """What each strategy says about a specific asset right now."""
        data = _load_historical(asset)
        signals = {}

        for stype in STRATEGY_TYPES:
            if stype == "cash_reserve":
                signals[stype] = {"signal": "hold", "confidence": 1.0, "reason": "Cash reserve — no opinion"}
                continue

            gen = SIGNAL_GENERATORS.get(stype)
            if gen:
                sig = gen(asset, data)
                sig["strategy"] = stype
                signals[stype] = sig
            else:
                signals[stype] = {"signal": "hold", "confidence": 0.0, "reason": "No generator"}

        # Consensus
        long_count = sum(1 for s in signals.values() if s.get("signal") in ("long", "lean_long"))
        short_count = sum(1 for s in signals.values() if s.get("signal") in ("short", "lean_short"))
        hold_count = len(signals) - long_count - short_count
        avg_conf = sum(s.get("confidence", 0) for s in signals.values()) / len(signals) if signals else 0

        if long_count > short_count and long_count >= 2:
            consensus = "bullish"
        elif short_count > long_count and short_count >= 2:
            consensus = "bearish"
        else:
            consensus = "neutral"

        return {
            "asset": asset.upper(),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "signals": signals,
            "consensus": consensus,
            "long_count": long_count,
            "short_count": short_count,
            "hold_count": hold_count,
            "average_confidence": round(avg_conf, 4),
        }

    # ------------------------------------------------------------------
    # 7. darwinian_rebalance
    # ------------------------------------------------------------------

    def darwinian_rebalance(self, user_id: str = "default") -> Dict[str, Any]:
        """
        Promote top performers, demote bottom, log changes.

        Rules:
          - Top performing strategy gets +5% (capped at 60%)
          - Bottom performing strategy gets -5% (floor at 5%)
          - Strategy with negative Sharpe over 30 days gets halved
          - Cash reserve never below 10%
          - Rebalance every 7 days
        """
        eval_result = self.evaluate_strategies(user_id, days=30)
        strategies = eval_result.get("strategies", {})

        # Build ranking (exclude cash_reserve)
        ranked = []
        for stype, perf in strategies.items():
            if stype == "cash_reserve":
                continue
            score = (
                perf.get("sharpe", 0) * 0.4
                + perf.get("win_rate", 0) / 100.0 * 0.3
                + perf.get("total_return_pct", 0) / 10.0 * 0.3
            )
            ranked.append((stype, score, perf))

        if not ranked:
            return {"user_id": user_id, "rebalanced": False, "reason": "No strategies to rank"}

        ranked.sort(key=lambda x: x[1], reverse=True)
        top_name, top_score, top_perf = ranked[0]
        bottom_name, bottom_score, bottom_perf = ranked[-1]

        alloc = self.get_current_allocation(user_id)
        old_alloc = {s: v["allocated_pct"] for s, v in alloc["allocations"].items()}
        new_alloc = dict(old_alloc)

        promoted = None
        demoted = None
        reason_parts = []

        # Rule: top gets +5%
        if top_name in new_alloc:
            cfg = STRATEGY_CONFIGS[top_name]
            before = new_alloc[top_name]
            new_alloc[top_name] = min(new_alloc[top_name] + 5.0, cfg["max_pct"])
            if new_alloc[top_name] != before:
                promoted = top_name
                reason_parts.append(
                    f"Promoted {top_name} +5% (score {top_score:.2f}, "
                    f"Sharpe {top_perf.get('sharpe', 0):.2f}, "
                    f"WR {top_perf.get('win_rate', 0):.0f}%)"
                )

        # Rule: bottom gets -5%
        if bottom_name in new_alloc:
            cfg = STRATEGY_CONFIGS[bottom_name]
            before = new_alloc[bottom_name]
            new_alloc[bottom_name] = max(new_alloc[bottom_name] - 5.0, cfg["min_pct"])
            if new_alloc[bottom_name] != before:
                demoted = bottom_name
                reason_parts.append(
                    f"Demoted {bottom_name} -5% (score {bottom_score:.2f}, "
                    f"Sharpe {bottom_perf.get('sharpe', 0):.2f}, "
                    f"WR {bottom_perf.get('win_rate', 0):.0f}%)"
                )

        # Rule: negative Sharpe over 30d gets halved
        for stype, score, perf in ranked:
            if perf.get("sharpe", 0) < 0 and stype in new_alloc:
                cfg = STRATEGY_CONFIGS[stype]
                before = new_alloc[stype]
                new_alloc[stype] = max(new_alloc[stype] / 2.0, cfg["min_pct"])
                if new_alloc[stype] != before:
                    reason_parts.append(
                        f"Halved {stype} (negative Sharpe {perf.get('sharpe', 0):.2f})"
                    )

        # Enforce constraints
        new_alloc = self._enforce_constraints(new_alloc)

        # Save
        conn = self._db()
        try:
            now = datetime.now(timezone.utc).isoformat()
            for stype, pct in new_alloc.items():
                perf = strategies.get(stype, {})
                conn.execute(
                    """UPDATE multi_strategy_allocations
                       SET allocated_pct = ?, timestamp = ?,
                           performance_30d = ?, sharpe_30d = ?, win_rate_30d = ?
                       WHERE user_id = ? AND strategy_type = ?""",
                    (
                        pct,
                        now,
                        perf.get("total_return_pct", 0.0),
                        perf.get("sharpe", 0.0),
                        perf.get("win_rate", 0.0),
                        user_id,
                        stype,
                    ),
                )
            conn.commit()

            reason_text = "; ".join(reason_parts) if reason_parts else "No changes needed"
            conn.execute(
                """INSERT INTO darwinian_log
                   (timestamp, strategy_promoted, strategy_demoted, reason,
                    old_allocation, new_allocation)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (now, promoted, demoted, reason_text,
                 json.dumps(old_alloc), json.dumps(new_alloc)),
            )
            conn.commit()
        finally:
            conn.close()

        return {
            "user_id": user_id,
            "rebalanced": True,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "promoted": promoted,
            "demoted": demoted,
            "reason": "; ".join(reason_parts) if reason_parts else "Allocations unchanged",
            "old_allocation": old_alloc,
            "new_allocation": new_alloc,
            "ranking": [(name, round(score, 4)) for name, score, _ in ranked],
        }

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _enforce_constraints(self, alloc: Dict[str, float]) -> Dict[str, float]:
        """
        Enforce:
          - cash_reserve >= 10%
          - each strategy >= its min_pct
          - each strategy <= its max_pct
          - total = 100%
        """
        result = dict(alloc)

        # Floor/ceiling per strategy
        for stype, pct in result.items():
            cfg = STRATEGY_CONFIGS.get(stype, {})
            result[stype] = max(pct, cfg.get("min_pct", 5.0))
            result[stype] = min(result[stype], cfg.get("max_pct", 60.0))

        # Ensure cash_reserve >= 10%
        if "cash_reserve" in result:
            result["cash_reserve"] = max(result["cash_reserve"], 10.0)

        # Normalize to 100%
        total = sum(result.values())
        if total > 0 and abs(total - 100.0) > 0.01:
            factor = 100.0 / total
            for stype in result:
                result[stype] = round(result[stype] * factor, 2)

        # Fix rounding to exactly 100
        diff = 100.0 - sum(result.values())
        if abs(diff) > 0.001:
            # Add rounding remainder to the largest allocation
            largest = max(result, key=result.get)
            result[largest] = round(result[largest] + diff, 2)

        return result

    # ------------------------------------------------------------------
    # Record performance (called by cron)
    # ------------------------------------------------------------------

    def record_strategy_performance(
        self,
        strategy_type: str,
        asset: str,
        trade_count: int,
        win_rate: float,
        total_return_pct: float,
        sharpe: float,
        max_drawdown: float,
        regime: str = "unknown",
    ):
        """Record performance snapshot for a strategy/asset pair."""
        conn = self._db()
        try:
            conn.execute(
                """INSERT INTO ms_strategy_performance
                   (strategy_type, asset, trade_count, win_rate,
                    total_return_pct, sharpe, max_drawdown, regime_at_time)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (strategy_type, asset, trade_count, win_rate,
                 total_return_pct, sharpe, max_drawdown, regime),
            )
            conn.commit()
        finally:
            conn.close()

    # ------------------------------------------------------------------
    # Darwinian history
    # ------------------------------------------------------------------

    def get_darwinian_history(self, limit: int = 20) -> List[Dict[str, Any]]:
        """Return recent Darwinian rebalance log."""
        conn = self._db()
        try:
            rows = conn.execute(
                """SELECT * FROM darwinian_log
                   ORDER BY timestamp DESC LIMIT ?""",
                (limit,),
            ).fetchall()
            return [dict(r) for r in rows]
        finally:
            conn.close()


# ---------------------------------------------------------------------------
# Module-level convenience (matches strategy_engine.py pattern)
# ---------------------------------------------------------------------------

_instance: Optional[MultiStrategy] = None


def _get_instance() -> MultiStrategy:
    global _instance
    if _instance is None:
        _instance = MultiStrategy()
    return _instance


def get_current_allocation(user_id: str = "default") -> Dict[str, Any]:
    return _get_instance().get_current_allocation(user_id)


def propose_trades(user_id: str = "default") -> Dict[str, Any]:
    return _get_instance().propose_trades(user_id)


def rebalance_strategies(user_id: str = "default") -> Dict[str, Any]:
    return _get_instance().rebalance_strategies(user_id)


def evaluate_strategies(user_id: str = "default", days: int = 30) -> Dict[str, Any]:
    return _get_instance().evaluate_strategies(user_id, days)


def adjust_for_regime(user_id: str = "default", regime: Optional[str] = None) -> Dict[str, Any]:
    return _get_instance().adjust_for_regime(user_id, regime)


def get_strategy_signals(asset: str) -> Dict[str, Any]:
    return _get_instance().get_strategy_signals(asset)


def darwinian_rebalance(user_id: str = "default") -> Dict[str, Any]:
    return _get_instance().darwinian_rebalance(user_id)


# ---------------------------------------------------------------------------
# Demo / self-test
# ---------------------------------------------------------------------------

def _demo():
    import json as _json

    ms = MultiStrategy()
    print("=== Multi-Strategy Runner Demo ===\n")

    # 1. Current allocation
    alloc = ms.get_current_allocation("demo_user")
    print("1. Current Allocation:")
    for s, v in alloc["allocations"].items():
        print(f"   {s:20s}: {v['allocated_pct']:5.1f}%")

    # 2. Strategy signals for BTC
    print("\n2. Strategy Signals for BTC:")
    sigs = ms.get_strategy_signals("BTC")
    for s, v in sigs["signals"].items():
        print(f"   {s:20s}: {v.get('signal', 'N/A'):12s} conf={v.get('confidence', 0):.2f} — {v.get('reason', '')}")
    print(f"   Consensus: {sigs['consensus']}")

    # 3. Evaluate strategies
    print("\n3. Strategy Evaluation (30d):")
    ev = ms.evaluate_strategies("demo_user", 30)
    for s, v in ev["strategies"].items():
        print(f"   {s:20s}: trades={v.get('trade_count', 0):3d}  WR={v.get('win_rate', 0):5.1f}%  "
              f"ret={v.get('total_return_pct', 0):+6.1f}%  sharpe={v.get('sharpe', 0):+.2f}")

    # 4. Darwinian rebalance
    print("\n4. Darwinian Rebalance:")
    reb = ms.darwinian_rebalance("demo_user")
    print(f"   Promoted: {reb.get('promoted', 'none')}")
    print(f"   Demoted:  {reb.get('demoted', 'none')}")
    print(f"   Reason:   {reb.get('reason', '')}")
    if reb.get("new_allocation"):
        print("   New allocation:")
        for s, v in reb["new_allocation"].items():
            print(f"     {s:20s}: {v:5.1f}%")

    # 5. Regime adjustment
    print("\n5. Regime Adjustment (bull_trending):")
    adj = ms.adjust_for_regime("demo_user", "bull_trending")
    if adj.get("new_allocation"):
        for s, v in adj["new_allocation"].items():
            old = adj.get("old_allocation", {}).get(s, 0)
            delta = v - old
            print(f"   {s:20s}: {old:5.1f}% -> {v:5.1f}% ({delta:+.1f}%)")

    # 6. Trade proposals
    print("\n6. Trade Proposals:")
    props = ms.propose_trades("demo_user")
    print(f"   Total proposals: {props['total_proposals']}")
    for p in props.get("top_proposals", [])[:5]:
        print(f"   {p['asset']:6s} {p['signal']:5s} via {p['strategy']:20s} "
              f"conf={p['confidence']:.2f} w_conf={p['weighted_confidence']:.4f}")

    print("\n=== Demo Complete ===")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    _demo()
