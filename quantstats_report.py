"""
Atlas QuantStats Performance Report — institutional-grade tearsheets.

Generates HTML tearsheets and JSON metrics from:
  - Historical CSV data with simulated strategies (SMA Cross, RSI Reversal, Breakout)
  - Paper trading P&L history
"""
import logging
import sqlite3
import math
import os
from datetime import datetime, timezone, timedelta
from pathlib import Path

import pandas as pd
import numpy as np

logger = logging.getLogger("atlas.quantstats")

BASE_DIR = Path("/var/www/aitrading/ai-engine")
HIST_DIR = BASE_DIR / "historical_data"
REPORTS_DIR = BASE_DIR / "reports"
DB_PATH = str(BASE_DIR / "atlas_org" / "db" / "atlas.db")

STRATEGIES = ["sma_cross", "rsi_reversal", "breakout"]

# Asset filename mapping (lowercase on disk)
_ASSET_FILES = {}


def _find_csv(asset: str) -> Path:
    """Find CSV file for an asset (case-insensitive)."""
    if not _ASSET_FILES:
        for f in HIST_DIR.glob("*_daily.csv"):
            _ASSET_FILES[f.stem.replace("_daily", "").upper()] = f
    key = asset.upper().replace("USDT", "")
    p = _ASSET_FILES.get(key)
    if p and p.exists():
        return p
    raise FileNotFoundError(f"No CSV for {asset}. Available: {sorted(_ASSET_FILES.keys())}")


def _load_ohlcv(asset: str) -> pd.DataFrame:
    """Load OHLCV from historical CSV. Returns chronological DataFrame with DatetimeIndex."""
    path = _find_csv(asset)
    df = pd.read_csv(path, skiprows=1)
    df["Date"] = pd.to_datetime(df["Date"])
    df = df.sort_values("Date").reset_index(drop=True)
    df = df.set_index("Date")
    for col in ["Open", "High", "Low", "Close"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    df = df.dropna(subset=["Close"])
    return df


def _simulate_sma_cross(df: pd.DataFrame, fast: int = 10, slow: int = 30) -> pd.Series:
    """SMA crossover strategy. Returns daily returns series."""
    close = df["Close"]
    sma_fast = close.rolling(fast).mean()
    sma_slow = close.rolling(slow).mean()
    signal = (sma_fast > sma_slow).astype(int)
    signal = signal.shift(1).fillna(0)  # trade next day
    daily_ret = close.pct_change().fillna(0)
    strat_ret = daily_ret * signal
    strat_ret.name = "sma_cross"
    return strat_ret


def _simulate_rsi_reversal(df: pd.DataFrame, period: int = 14, oversold: int = 30, overbought: int = 70) -> pd.Series:
    """RSI reversal strategy. Buy when RSI<30, sell when RSI>70."""
    close = df["Close"]
    delta = close.diff()
    gain = delta.where(delta > 0, 0.0).rolling(period).mean()
    loss = (-delta.where(delta < 0, 0.0)).rolling(period).mean()
    rs = gain / loss.replace(0, np.nan)
    rsi = 100 - (100 / (1 + rs))
    rsi = rsi.fillna(50)

    position = 0
    positions = []
    for r in rsi:
        if r < oversold:
            position = 1
        elif r > overbought:
            position = 0
        positions.append(position)

    signal = pd.Series(positions, index=close.index)
    signal = signal.shift(1).fillna(0)
    daily_ret = close.pct_change().fillna(0)
    strat_ret = daily_ret * signal
    strat_ret.name = "rsi_reversal"
    return strat_ret


def _simulate_breakout(df: pd.DataFrame, window: int = 20) -> pd.Series:
    """Breakout strategy. Buy on 20-day high, sell on 20-day low."""
    close = df["Close"]
    high_n = close.rolling(window).max()
    low_n = close.rolling(window).min()

    position = 0
    positions = []
    for i, c in enumerate(close):
        if i >= window:
            if c >= high_n.iloc[i]:
                position = 1
            elif c <= low_n.iloc[i]:
                position = 0
        positions.append(position)

    signal = pd.Series(positions, index=close.index)
    signal = signal.shift(1).fillna(0)
    daily_ret = close.pct_change().fillna(0)
    strat_ret = daily_ret * signal
    strat_ret.name = "breakout"
    return strat_ret


_STRATEGY_FN = {
    "sma_cross": _simulate_sma_cross,
    "rsi_reversal": _simulate_rsi_reversal,
    "breakout": _simulate_breakout,
}


class QuantStatsReport:
    """Institutional-grade performance reporting powered by QuantStats."""

    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    # ------------------------------------------------------------------
    # Core: generate tearsheet HTML
    # ------------------------------------------------------------------
    def generate_tearsheet(self, returns_series: pd.Series, benchmark=None, title: str = "Atlas") -> str:
        """Generate full QuantStats HTML tearsheet. Returns filename."""
        import quantstats as qs

        returns_series = returns_series.dropna()
        if returns_series.empty:
            raise ValueError("Empty returns series")

        ts = datetime.now().strftime("%Y%m%d_%H%M%S")
        safe_title = title.replace(" ", "_").replace("/", "-")
        filename = f"{safe_title}_{ts}.html"
        filepath = REPORTS_DIR / filename

        qs.reports.html(returns_series, benchmark=benchmark, title=title, output=str(filepath))
        logger.info(f"Tearsheet saved: {filepath}")
        return filename

    # ------------------------------------------------------------------
    # Strategy report from historical CSV
    # ------------------------------------------------------------------
    def generate_strategy_report(self, strategy_type: str, asset: str, days: int = 0) -> str:
        """Simulate a strategy on historical data and generate tearsheet.
        days=0 means full history. Returns filename."""
        if strategy_type not in _STRATEGY_FN:
            raise ValueError(f"Unknown strategy: {strategy_type}. Use: {STRATEGIES}")

        df = _load_ohlcv(asset)
        if days > 0:
            cutoff = df.index.max() - pd.Timedelta(days=days)
            df = df[df.index >= cutoff]

        returns = _STRATEGY_FN[strategy_type](df)

        # benchmark = buy-and-hold
        benchmark = df["Close"].pct_change().fillna(0)
        benchmark.name = f"{asset.upper()} Buy&Hold"

        title = f"Atlas {strategy_type.replace('_', ' ').title()} - {asset.upper()}"
        filename = self.generate_tearsheet(returns, benchmark=benchmark, title=title)
        return filename

    # ------------------------------------------------------------------
    # Portfolio report from paper trading
    # ------------------------------------------------------------------
    def generate_portfolio_report(self, user_id: str) -> str:
        """Generate tearsheet from paper trading P&L history."""
        try:
            conn = sqlite3.connect(self.db_path)
            conn.row_factory = sqlite3.Row
            rows = conn.execute(
                "SELECT * FROM paper_trades WHERE user_id=? AND closed_at IS NOT NULL ORDER BY closed_at",
                (user_id,)
            ).fetchall()
            conn.close()
        except Exception as e:
            raise ValueError(f"Could not read paper trades: {e}")

        if not rows:
            raise ValueError(f"No closed paper trades for user {user_id}")

        trades = [dict(r) for r in rows]
        daily = {}
        for t in trades:
            date = t.get("closed_at", "")[:10]
            if date:
                daily[date] = daily.get(date, 0) + (t.get("pnl_usd") or 0)

        dates = sorted(daily.keys())
        capital = 10000.0
        rets = []
        for d in dates:
            r = daily[d] / capital
            rets.append(r)
            capital += daily[d]

        returns_series = pd.Series(rets, index=pd.to_datetime(dates))
        returns_series.name = f"User {user_id}"

        title = f"Atlas Paper Trading - {user_id}"
        return self.generate_tearsheet(returns_series, title=title)

    # ------------------------------------------------------------------
    # Key metrics extraction
    # ------------------------------------------------------------------
    def get_key_metrics(self, returns_series: pd.Series) -> dict:
        """Extract key performance metrics from a returns series."""
        import quantstats as qs

        returns_series = returns_series.dropna()
        if returns_series.empty:
            return {"error": "empty returns"}

        # Win/loss stats
        wins = returns_series[returns_series > 0]
        losses = returns_series[returns_series < 0]
        nonzero = returns_series[returns_series != 0]
        win_rate = len(wins) / len(nonzero) * 100 if len(nonzero) > 0 else 0
        avg_win = float(wins.mean()) if len(wins) > 0 else 0
        avg_loss = float(losses.mean()) if len(losses) > 0 else 0
        profit_factor = abs(wins.sum() / losses.sum()) if losses.sum() != 0 else 0

        return {
            "sharpe": round(float(qs.stats.sharpe(returns_series)), 4),
            "sortino": round(float(qs.stats.sortino(returns_series)), 4),
            "calmar": round(float(qs.stats.calmar(returns_series)), 4),
            "max_drawdown": round(float(qs.stats.max_drawdown(returns_series)) * 100, 2),
            "cagr": round(float(qs.stats.cagr(returns_series)) * 100, 2),
            "win_rate": round(win_rate, 2),
            "profit_factor": round(profit_factor, 4),
            "avg_win": round(avg_win * 100, 4),
            "avg_loss": round(avg_loss * 100, 4),
            "volatility": round(float(qs.stats.volatility(returns_series)) * 100, 2),
            "total_return": round(float(qs.stats.comp(returns_series)) * 100, 2),
            "best_day": round(float(returns_series.max()) * 100, 2),
            "worst_day": round(float(returns_series.min()) * 100, 2),
            "trading_days": len(returns_series),
        }

    # ------------------------------------------------------------------
    # Strategy metrics (JSON, no HTML)
    # ------------------------------------------------------------------
    def get_strategy_metrics(self, strategy_type: str, asset: str, days: int = 0) -> dict:
        """Run strategy simulation and return key metrics as dict."""
        if strategy_type not in _STRATEGY_FN:
            raise ValueError(f"Unknown strategy: {strategy_type}")

        df = _load_ohlcv(asset)
        if days > 0:
            cutoff = df.index.max() - pd.Timedelta(days=days)
            df = df[df.index >= cutoff]

        returns = _STRATEGY_FN[strategy_type](df)
        metrics = self.get_key_metrics(returns)
        metrics["strategy"] = strategy_type
        metrics["asset"] = asset.upper()
        metrics["period_start"] = str(df.index.min().date())
        metrics["period_end"] = str(df.index.max().date())
        return metrics

    # ------------------------------------------------------------------
    # Compare strategies
    # ------------------------------------------------------------------
    def compare_strategies(self, asset: str, days: int = 0) -> dict:
        """Run all strategies on same asset and compare metrics side-by-side."""
        df = _load_ohlcv(asset)
        if days > 0:
            cutoff = df.index.max() - pd.Timedelta(days=days)
            df = df[df.index >= cutoff]

        results = {}
        for name, fn in _STRATEGY_FN.items():
            returns = fn(df)
            metrics = self.get_key_metrics(returns)
            metrics["strategy"] = name
            results[name] = metrics

        # Buy and hold benchmark
        bnh_returns = df["Close"].pct_change().fillna(0)
        bnh_metrics = self.get_key_metrics(bnh_returns)
        bnh_metrics["strategy"] = "buy_and_hold"
        results["buy_and_hold"] = bnh_metrics

        # Rank by Sharpe
        ranked = sorted(results.items(), key=lambda x: x[1].get("sharpe", -999), reverse=True)

        return {
            "asset": asset.upper(),
            "period_start": str(df.index.min().date()),
            "period_end": str(df.index.max().date()),
            "strategies": {k: v for k, v in ranked},
            "best_strategy": ranked[0][0] if ranked else None,
        }

    # ------------------------------------------------------------------
    # Generate comparison tearsheet (multi-strategy HTML)
    # ------------------------------------------------------------------
    def generate_comparison_report(self, asset: str, days: int = 0) -> str:
        """Generate a comparison HTML with all strategies side-by-side."""
        df = _load_ohlcv(asset)
        if days > 0:
            cutoff = df.index.max() - pd.Timedelta(days=days)
            df = df[df.index >= cutoff]

        comparison = self.compare_strategies(asset, days)

        ts = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"Comparison_{asset.upper()}_{ts}.html"
        filepath = REPORTS_DIR / filename

        html_parts = [
            "<!DOCTYPE html><html><head>",
            f"<title>Atlas Strategy Comparison - {asset.upper()}</title>",
            "<style>",
            "body{font-family:'Inter',sans-serif;margin:40px;background:#0a0a0a;color:#e0e0e0}",
            "h1{color:#00d4aa}h2{color:#00b894;margin-top:30px}",
            "table{border-collapse:collapse;width:100%;margin:20px 0}",
            "th,td{padding:12px 16px;text-align:right;border-bottom:1px solid #333}",
            "th{background:#1a1a2e;color:#00d4aa;text-align:left}",
            "td:first-child{text-align:left;font-weight:600}",
            ".positive{color:#00d4aa}.negative{color:#e74c3c}",
            ".best{background:#0d3320;font-weight:bold}",
            ".header{text-align:center;padding:30px 0}",
            ".footer{text-align:center;color:#666;margin-top:40px;font-size:12px}",
            "</style></head><body>",
            f"<div class='header'><h1>Atlas Strategy Comparison</h1>",
            f"<h2>{asset.upper()} - {comparison['period_start']} to {comparison['period_end']}</h2></div>",
            "<table><tr><th>Metric</th>",
        ]

        strats = comparison["strategies"]
        for s in strats:
            label = s.replace("_", " ").title()
            html_parts.append(f"<th>{label}</th>")
        html_parts.append("</tr>")

        metrics_order = [
            ("sharpe", "Sharpe Ratio"),
            ("sortino", "Sortino Ratio"),
            ("calmar", "Calmar Ratio"),
            ("total_return", "Total Return %"),
            ("cagr", "CAGR %"),
            ("max_drawdown", "Max Drawdown %"),
            ("volatility", "Volatility %"),
            ("win_rate", "Win Rate %"),
            ("profit_factor", "Profit Factor"),
            ("best_day", "Best Day %"),
            ("worst_day", "Worst Day %"),
            ("trading_days", "Trading Days"),
        ]

        best = comparison.get("best_strategy", "")
        for key, label in metrics_order:
            html_parts.append(f"<tr><td>{label}</td>")
            vals = [strats[s].get(key, 0) for s in strats]
            if key == "max_drawdown":
                best_val = max(vals)  # max drawdown is negative, least negative is best
            else:
                best_val = max(vals)
            for s in strats:
                v = strats[s].get(key, 0)
                css = ""
                if v == best_val and len(set(vals)) > 1:
                    css = " class='best'"
                if key in ("total_return", "cagr", "sharpe", "sortino", "calmar"):
                    css_color = "positive" if v > 0 else "negative"
                    html_parts.append(f"<td{css}><span class='{css_color}'>{v}</span></td>")
                else:
                    html_parts.append(f"<td{css}>{v}</td>")
            html_parts.append("</tr>")

        html_parts.append("</table>")
        html_parts.append(f"<p style='text-align:center;color:#00d4aa;font-size:18px'>Best Strategy by Sharpe: <b>{best.replace('_', ' ').title()}</b></p>")
        html_parts.append(f"<div class='footer'>Generated by Atlas Intelligence Platform - {datetime.now().strftime('%Y-%m-%d %H:%M:%S UTC')}</div>")
        html_parts.append("</body></html>")

        filepath.write_text("\n".join(html_parts))
        logger.info(f"Comparison report saved: {filepath}")
        return filename

    # ------------------------------------------------------------------
    # List available reports
    # ------------------------------------------------------------------
    def list_reports(self) -> list:
        """List generated HTML report files."""
        reports = []
        for f in sorted(REPORTS_DIR.glob("*.html"), key=os.path.getmtime, reverse=True):
            reports.append({
                "filename": f.name,
                "size_kb": round(f.stat().st_size / 1024, 1),
                "created": datetime.fromtimestamp(f.stat().st_mtime).isoformat(),
            })
        return reports

    # ------------------------------------------------------------------
    # List available assets
    # ------------------------------------------------------------------
    def list_assets(self) -> list:
        """List assets with available historical data."""
        assets = []
        for f in sorted(HIST_DIR.glob("*_daily.csv")):
            name = f.stem.replace("_daily", "").upper()
            assets.append(name)
        return assets


# Backward compat alias
AtlasPerformanceReport = QuantStatsReport
