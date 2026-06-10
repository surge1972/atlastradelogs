"""
ATLAS PAPER TRADING — LIVE PRICE BRIDGE
==========================================
Wires the paper trading engine to CoinGecko live prices for real-time
P&L tracking, auto-close on SL/TP, and AI-driven trade proposals.

Methods:
  run_price_update(user_id)      — fetch live prices, update positions, auto-close SL/TP
  generate_trade_proposal(user_id, asset, direction) — enriched proposal via pipeline_v2
  auto_propose(user_id)          — scan tracked assets, generate proposals for favorable setups
  get_live_portfolio(user_id)    — full portfolio state with live prices + metrics

Logger: atlas.paper_trading_live
"""

import logging
import time
from dataclasses import asdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

log = logging.getLogger("atlas.paper_trading_live")

# ---------------------------------------------------------------------------
# Dependency imports — all wrapped, never crash
# ---------------------------------------------------------------------------

try:
    from atlas_org.agents.paper_trading import PaperTrading
    _HAS_PAPER = True
except ImportError:
    try:
        from paper_trading import PaperTrading
        _HAS_PAPER = True
    except ImportError:
        _HAS_PAPER = False
        log.warning("PaperTrading not available")

try:
    from atlas_org.agents.live_market_data import LiveMarketData, get_market_data, COINGECKO_IDS
    _HAS_LIVE_MARKET = True
except ImportError:
    try:
        from live_market_data import LiveMarketData, get_market_data, COINGECKO_IDS
        _HAS_LIVE_MARKET = True
    except ImportError:
        _HAS_LIVE_MARKET = False
        COINGECKO_IDS = {}
        log.warning("LiveMarketData not available — live prices disabled")

try:
    from atlas_org.agents.atlas_pipeline_v2 import enrich_trade_proposal
    _HAS_PIPELINE = True
except ImportError:
    try:
        from atlas_pipeline_v2 import enrich_trade_proposal
        _HAS_PIPELINE = True
    except ImportError:
        _HAS_PIPELINE = False
        log.warning("atlas_pipeline_v2 not available — trade proposals disabled")

try:
    from atlas_org.agents.observer import ObserverInfrastructure
    _HAS_OBSERVER = True
except ImportError:
    try:
        from observer import ObserverInfrastructure
        _HAS_OBSERVER = True
    except ImportError:
        _HAS_OBSERVER = False
        log.warning("Observer not available — event recording disabled")


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

# Thresholds for auto_propose
REGIME_FAVORABLE_LONG = ("bull_trending", "ranging")
REGIME_FAVORABLE_SHORT = ("bear_trending", "volatile")
FUNDING_EXTREME_THRESHOLD = 0.03    # skip if funding too extreme
MIN_RR_RATIO = 1.5                  # minimum risk:reward
RECOMMEND_THRESHOLD = 70            # atlas_score >= this = recommended

# Default tracked assets for auto_propose
DEFAULT_TRACKED = ["BTC", "ETH", "SOL", "BNB", "XRP", "DOGE",
                   "AVAX", "LINK", "ADA", "DOT", "SUI", "ARB"]


# ---------------------------------------------------------------------------
# Helper: safe dataclass -> dict
# ---------------------------------------------------------------------------

def _safe_dict(obj: Any) -> Any:
    """Convert dataclass to dict, passthrough dicts, handle lists."""
    if obj is None:
        return None
    if isinstance(obj, dict):
        return obj
    if isinstance(obj, list):
        return [_safe_dict(item) for item in obj]
    try:
        return asdict(obj)
    except Exception:
        return str(obj)


# ---------------------------------------------------------------------------
# PaperTradingLive
# ---------------------------------------------------------------------------

class PaperTradingLive:
    """
    Live price bridge for the Atlas paper trading engine.

    Connects PaperTrading to LiveMarketData so positions track real prices,
    SL/TP auto-close with live data, and proposals use real market intelligence.
    """

    def __init__(self, db_path: str = "db/atlas.db"):
        self._db_path = db_path
        self._pt: Optional[PaperTrading] = None
        self._mkt: Optional[LiveMarketData] = None
        self._observer: Optional[Any] = None
        self._init_systems()

    def _init_systems(self):
        """Initialize subsystems with graceful fallback."""
        if _HAS_PAPER:
            try:
                self._pt = PaperTrading(db_path=self._db_path)
                log.info("PaperTrading engine initialized")
            except Exception as e:
                log.error("Failed to init PaperTrading: %s", e)

        if _HAS_LIVE_MARKET:
            try:
                self._mkt = get_market_data(self._db_path)
                log.info("LiveMarketData connected")
            except Exception as e:
                log.error("Failed to init LiveMarketData: %s", e)

        if _HAS_OBSERVER:
            try:
                self._observer = ObserverInfrastructure(db_path=self._db_path)
                log.info("Observer connected for event recording")
            except Exception as e:
                log.warning("Observer init failed: %s", e)

    def _ensure_portfolio(self, user_id: str):
        """Make sure the user has a portfolio, create if not."""
        if not self._pt:
            return
        try:
            portfolio = self._pt.get_portfolio(user_id)
            if not portfolio:
                self._pt.init_portfolio(user_id)
                log.info("Auto-initialized portfolio for %s", user_id)
        except Exception as e:
            log.error("Failed to ensure portfolio for %s: %s", user_id, e)

    # -------------------------------------------------------------------
    # 1. run_price_update
    # -------------------------------------------------------------------

    def run_price_update(self, user_id: str = "default") -> Dict[str, Any]:
        """
        Fetch live CoinGecko prices for all open positions,
        update P&L, auto-close positions that hit SL/TP.

        Returns:
            {positions, auto_closed, prices_fetched, is_live, timestamp}
        """
        if not self._pt:
            return {"error": "PaperTrading engine not available", "positions": []}

        self._ensure_portfolio(user_id)

        try:
            # Get all open positions
            open_positions = self._pt.get_open_positions(user_id)
            if not open_positions:
                return {
                    "positions": [],
                    "auto_closed": [],
                    "prices_fetched": 0,
                    "is_live": False,
                    "message": "No open positions",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }

            # Collect unique assets from open positions
            assets = list(set(pos.asset for pos in open_positions))
            log.info("Fetching live prices for %d assets: %s", len(assets), assets)

            # Fetch live prices
            price_map: Dict[str, float] = {}
            is_live = False

            if self._mkt:
                try:
                    prices_data = self._mkt.get_prices(assets)
                    for asset, data in prices_data.items():
                        if data.get("price", 0) > 0:
                            price_map[asset] = data["price"]
                            if data.get("is_live", False):
                                is_live = True
                    log.info("Got prices for %d/%d assets (live=%s)",
                             len(price_map), len(assets), is_live)
                except Exception as e:
                    log.error("LiveMarketData.get_prices failed: %s", e)

            if not price_map:
                log.warning("No prices fetched, positions unchanged")
                return {
                    "positions": [_safe_dict(p) for p in open_positions],
                    "auto_closed": [],
                    "prices_fetched": 0,
                    "is_live": False,
                    "message": "Could not fetch prices — positions unchanged",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }

            # Feed prices into paper trading engine (handles SL/TP auto-close)
            auto_closed = self._pt.update_prices(user_id, price_map)

            # Record auto-closes in Observer
            for result in auto_closed:
                self._record_observer_event(
                    user_id=user_id,
                    event_type="auto_close",
                    data={
                        "position_id": result.position.id,
                        "asset": result.position.asset,
                        "reason": result.reason,
                        "pnl_usd": result.pnl_usd,
                        "pnl_pct": result.pnl_pct,
                        "exit_price": result.position.current_price,
                    },
                )

            # Get updated positions
            updated_positions = self._pt.get_open_positions(user_id)

            return {
                "positions": [_safe_dict(p) for p in updated_positions],
                "auto_closed": [
                    {
                        "position_id": r.position.id,
                        "asset": r.position.asset,
                        "direction": r.position.direction,
                        "reason": r.reason,
                        "pnl_usd": r.pnl_usd,
                        "pnl_pct": r.pnl_pct,
                        "fees": r.fees,
                    }
                    for r in auto_closed
                ],
                "prices_fetched": len(price_map),
                "price_map": {k: round(v, 2) for k, v in price_map.items()},
                "is_live": is_live,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }

        except Exception as e:
            log.error("run_price_update failed for %s: %s", user_id, e, exc_info=True)
            return {"error": str(e), "positions": []}

    # -------------------------------------------------------------------
    # 2. generate_trade_proposal
    # -------------------------------------------------------------------

    def generate_trade_proposal(
        self,
        user_id: str = "default",
        asset: str = "BTC",
        direction: str = "long",
    ) -> Dict[str, Any]:
        """
        Generate an enriched trade proposal using atlas_pipeline_v2.

        Uses live prices, regime detection, ATR-based stops, and risk math.
        If atlas_score >= RECOMMEND_THRESHOLD, flags as "recommended".
        Records proposal in Observer.
        """
        asset = asset.upper()
        direction = direction.lower()

        if not _HAS_PIPELINE:
            return {
                "error": "atlas_pipeline_v2 not available",
                "asset": asset,
                "direction": direction,
            }

        try:
            log.info("Generating trade proposal: %s %s for %s", asset, direction, user_id)

            proposal = enrich_trade_proposal(
                asset=asset,
                direction=direction,
                user_id=user_id,
            )

            if not proposal:
                return {"error": "Pipeline returned empty proposal", "asset": asset}

            # Add recommendation flag
            atlas_score = proposal.get("atlas_score", 0)
            proposal["recommended"] = atlas_score >= RECOMMEND_THRESHOLD
            proposal["user_id"] = user_id
            proposal["generated_at"] = datetime.now(timezone.utc).isoformat()

            # Record in Observer
            self._record_observer_event(
                user_id=user_id,
                event_type="trade_proposal",
                data={
                    "asset": asset,
                    "direction": direction,
                    "atlas_score": atlas_score,
                    "recommended": proposal["recommended"],
                    "entry_price": proposal.get("entry_price"),
                    "stop_loss": proposal.get("stop_loss"),
                    "take_profit": proposal.get("take_profit"),
                    "size_usd": proposal.get("size_usd"),
                    "regime": proposal.get("regime"),
                },
            )

            return proposal

        except Exception as e:
            log.error("generate_trade_proposal failed: %s", e, exc_info=True)
            return {"error": str(e), "asset": asset, "direction": direction}

    # -------------------------------------------------------------------
    # 3. auto_propose
    # -------------------------------------------------------------------

    def auto_propose(
        self,
        user_id: str = "default",
        assets: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """
        Scan tracked assets and generate proposals for favorable setups.

        For each asset:
          1. Get regime from LiveMarketData
          2. Get funding rate
          3. If conditions align, generate enriched proposal
          4. Sort results by atlas_score descending

        Returns:
            {proposals: [...], scanned: int, filtered: int, timestamp}
        """
        if not _HAS_PIPELINE:
            return {"error": "atlas_pipeline_v2 not available", "proposals": []}

        tracked = assets or DEFAULT_TRACKED
        proposals: List[Dict[str, Any]] = []
        scanned = 0
        filtered = 0

        try:
            log.info("Auto-propose scan: %d assets for %s", len(tracked), user_id)

            for asset in tracked:
                scanned += 1
                try:
                    # Get regime
                    regime_data = {}
                    regime = "unknown"
                    if self._mkt:
                        try:
                            regime_data = self._mkt.get_market_regime(asset)
                            regime = regime_data.get("regime", "unknown")
                        except Exception as e:
                            log.debug("Regime fetch failed for %s: %s", asset, e)

                    # Get funding rate
                    funding = 0.0
                    if self._mkt:
                        try:
                            rates = self._mkt.get_funding_rates()
                            funding = abs(rates.get(asset, 0.0))
                        except Exception as e:
                            log.debug("Funding fetch failed for %s: %s", asset, e)

                    # Skip extreme funding
                    if funding > FUNDING_EXTREME_THRESHOLD:
                        log.debug("Skipping %s: extreme funding %.4f", asset, funding)
                        filtered += 1
                        continue

                    # Determine direction from regime
                    direction = None
                    if regime in REGIME_FAVORABLE_LONG:
                        direction = "long"
                    elif regime in REGIME_FAVORABLE_SHORT:
                        direction = "short"
                    else:
                        # Unknown regime — skip
                        filtered += 1
                        continue

                    # Generate proposal
                    proposal = enrich_trade_proposal(
                        asset=asset,
                        direction=direction,
                        user_id=user_id,
                    )

                    if not proposal or proposal.get("error"):
                        filtered += 1
                        continue

                    # Check R:R
                    entry = proposal.get("entry_price", 0)
                    sl = proposal.get("stop_loss", 0)
                    tp = proposal.get("take_profit", 0)
                    if entry and sl and tp:
                        risk = abs(entry - sl)
                        reward = abs(tp - entry)
                        rr = reward / risk if risk > 0 else 0
                        if rr < MIN_RR_RATIO:
                            filtered += 1
                            continue
                        proposal["risk_reward"] = round(rr, 2)

                    atlas_score = proposal.get("atlas_score", 0)
                    proposal["recommended"] = atlas_score >= RECOMMEND_THRESHOLD
                    proposal["regime"] = regime
                    proposal["funding_rate"] = funding
                    proposal["user_id"] = user_id

                    proposals.append(proposal)

                except Exception as e:
                    log.warning("auto_propose failed for %s: %s", asset, e)
                    continue

            # Sort by atlas_score descending
            proposals.sort(key=lambda p: p.get("atlas_score", 0), reverse=True)

            # Record scan in Observer
            self._record_observer_event(
                user_id=user_id,
                event_type="auto_propose_scan",
                data={
                    "scanned": scanned,
                    "filtered": filtered,
                    "proposals_generated": len(proposals),
                    "top_asset": proposals[0].get("asset") if proposals else None,
                    "top_score": proposals[0].get("atlas_score") if proposals else None,
                },
            )

            return {
                "proposals": proposals,
                "scanned": scanned,
                "filtered": filtered,
                "proposals_generated": len(proposals),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }

        except Exception as e:
            log.error("auto_propose failed: %s", e, exc_info=True)
            return {"error": str(e), "proposals": []}

    # -------------------------------------------------------------------
    # 4. get_live_portfolio
    # -------------------------------------------------------------------

    def get_live_portfolio(self, user_id: str = "default") -> Dict[str, Any]:
        """
        Get full portfolio state with live prices, real P&L,
        exposure breakdown, and performance metrics.
        """
        if not self._pt:
            return {"error": "PaperTrading engine not available"}

        self._ensure_portfolio(user_id)

        try:
            # First update prices
            update_result = self.run_price_update(user_id)

            # Get portfolio
            portfolio = self._pt.get_portfolio(user_id)
            if not portfolio:
                return {"error": "Portfolio not found", "user_id": user_id}

            portfolio_dict = _safe_dict(portfolio)

            # Calculate exposure breakdown
            open_positions = portfolio.open_positions or []
            total_notional = sum(p.notional for p in open_positions)
            long_notional = sum(p.notional for p in open_positions if p.direction == "long")
            short_notional = sum(p.notional for p in open_positions if p.direction == "short")
            unrealized_pnl = sum(p.pnl_usd for p in open_positions)

            exposure = {
                "total_notional": round(total_notional, 2),
                "long_notional": round(long_notional, 2),
                "short_notional": round(short_notional, 2),
                "net_exposure": round(long_notional - short_notional, 2),
                "unrealized_pnl": round(unrealized_pnl, 2),
                "position_count": len(open_positions),
            }

            # Asset concentration
            asset_exposure: Dict[str, float] = {}
            for p in open_positions:
                asset_exposure[p.asset] = asset_exposure.get(p.asset, 0) + p.notional
            concentration = {
                asset: round(notional / total_notional * 100, 1) if total_notional > 0 else 0
                for asset, notional in asset_exposure.items()
            }

            # Performance metrics
            perf = None
            try:
                perf_obj = self._pt.calculate_performance(user_id)
                perf = _safe_dict(perf_obj)
            except Exception as e:
                log.warning("Performance calc failed: %s", e)

            # Equity curve point
            equity = portfolio.equity

            result = {
                "portfolio": portfolio_dict,
                "exposure": exposure,
                "concentration": concentration,
                "equity": round(equity, 2),
                "performance": perf,
                "live_prices": update_result.get("price_map", {}),
                "is_live": update_result.get("is_live", False),
                "auto_closed": update_result.get("auto_closed", []),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }

            return result

        except Exception as e:
            log.error("get_live_portfolio failed for %s: %s", user_id, e, exc_info=True)
            return {"error": str(e), "user_id": user_id}

    # -------------------------------------------------------------------
    # Observer recording helper
    # -------------------------------------------------------------------

    def _record_observer_event(self, user_id: str, event_type: str, data: Dict):
        """Record an event in Observer. Never raises."""
        if not self._observer:
            return
        try:
            self._observer.record_event(
                source="paper_trading_live",
                event_type=event_type,
                category="paper_trading",
                data=data,
            )
        except Exception as e:
            log.debug("Observer record failed: %s", e)


# ---------------------------------------------------------------------------
# Module-level singleton
# ---------------------------------------------------------------------------

_instance: Optional[PaperTradingLive] = None


def get_paper_trading_live(db_path: str = "db/atlas.db") -> PaperTradingLive:
    """Get or create the singleton PaperTradingLive instance."""
    global _instance
    if _instance is None:
        _instance = PaperTradingLive(db_path=db_path)
    return _instance
