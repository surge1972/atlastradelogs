#!/usr/bin/env python3
"""
ATLAS MULTI-STRATEGY CRON
===========================
Runs every 4 hours.  Each strategy evaluates its universe, generates
proposals, and logs scores.  On Sundays at 4am UTC: Darwinian rebalance.

Usage:
  python3 atlas_multi_strategy.py           # normal 4-hour run
  python3 atlas_multi_strategy.py --rebalance  # force Darwinian rebalance
"""

import json
import logging
import os
import sys
from datetime import datetime, timezone

# Ensure project root is on the path
PROJECT_ROOT = "/var/www/aitrading/ai-engine"
sys.path.insert(0, PROJECT_ROOT)
os.chdir(PROJECT_ROOT)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
log = logging.getLogger("atlas.multi_strategy_cron")


def run_strategy_cycle():
    """Standard 4-hour cycle: evaluate all strategies, generate proposals, record performance."""
    from atlas_org.agents.multi_strategy import MultiStrategy

    ms = MultiStrategy()
    user_id = "default"
    now = datetime.now(timezone.utc)
    log.info("=== Multi-Strategy Cycle START  %s ===", now.isoformat())

    # 1. Detect current regime
    regime = "ranging"
    try:
        from atlas_org.agents.regime_intel import RegimeIntel
        ri = RegimeIntel()
        result = ri.detect_regime("BTC")
        regime = result.regime if hasattr(result, "regime") else "ranging"
        ri.close()
        log.info("Current regime: %s", regime)
    except Exception as e:
        log.warning("Regime detection failed: %s", e)

    # 2. Adjust allocation for regime
    try:
        adj = ms.adjust_for_regime(user_id, regime)
        log.info("Regime adjustment: %s", adj.get("adjusted", False))
    except Exception as e:
        log.warning("Regime adjustment failed: %s", e)

    # 3. Evaluate strategy performance
    try:
        ev = ms.evaluate_strategies(user_id, days=30)
        for stype, perf in ev.get("strategies", {}).items():
            log.info(
                "  %-20s trades=%d  WR=%.1f%%  ret=%+.1f%%  sharpe=%+.2f",
                stype,
                perf.get("trade_count", 0),
                perf.get("win_rate", 0),
                perf.get("total_return_pct", 0),
                perf.get("sharpe", 0),
            )
            # Record to DB
            ms.record_strategy_performance(
                strategy_type=stype,
                asset="PORTFOLIO",
                trade_count=perf.get("trade_count", 0),
                win_rate=perf.get("win_rate", 0),
                total_return_pct=perf.get("total_return_pct", 0),
                sharpe=perf.get("sharpe", 0),
                max_drawdown=perf.get("max_drawdown", 0),
                regime=regime,
            )
    except Exception as e:
        log.warning("Strategy evaluation failed: %s", e)

    # 4. Generate trade proposals
    try:
        props = ms.propose_trades(user_id)
        log.info("Generated %d proposals", props.get("total_proposals", 0))
        for p in props.get("top_proposals", [])[:5]:
            log.info(
                "  %s %s via %-20s conf=%.2f w_conf=%.4f",
                p.get("asset", "?"),
                p.get("signal", "?"),
                p.get("strategy", "?"),
                p.get("confidence", 0),
                p.get("weighted_confidence", 0),
            )
    except Exception as e:
        log.warning("Proposal generation failed: %s", e)

    # 5. Current allocation summary
    try:
        alloc = ms.get_current_allocation(user_id)
        log.info("Current allocation:")
        for stype, v in alloc.get("allocations", {}).items():
            log.info("  %-20s %5.1f%%", stype, v.get("allocated_pct", 0))
    except Exception as e:
        log.warning("Allocation fetch failed: %s", e)

    log.info("=== Multi-Strategy Cycle END ===")


def run_darwinian_rebalance():
    """Weekly Darwinian rebalance — promote winners, demote losers."""
    from atlas_org.agents.multi_strategy import MultiStrategy

    ms = MultiStrategy()
    user_id = "default"
    log.info("=== Darwinian Rebalance START ===")

    try:
        result = ms.darwinian_rebalance(user_id)
        log.info("Promoted: %s", result.get("promoted", "none"))
        log.info("Demoted:  %s", result.get("demoted", "none"))
        log.info("Reason:   %s", result.get("reason", ""))
        if result.get("ranking"):
            log.info("Ranking:")
            for name, score in result["ranking"]:
                log.info("  %-20s score=%.4f", name, score)
        if result.get("new_allocation"):
            log.info("New allocation:")
            for stype, pct in result["new_allocation"].items():
                old = result.get("old_allocation", {}).get(stype, 0)
                log.info("  %-20s %5.1f%% -> %5.1f%%", stype, old, pct)
    except Exception as e:
        log.error("Darwinian rebalance failed: %s", e)

    log.info("=== Darwinian Rebalance END ===")


def main():
    force_rebalance = "--rebalance" in sys.argv

    now = datetime.now(timezone.utc)
    is_sunday_4am = now.weekday() == 6 and now.hour == 4

    # Always run the strategy cycle
    run_strategy_cycle()

    # Darwinian rebalance: every Sunday 4am or if forced
    if is_sunday_4am or force_rebalance:
        run_darwinian_rebalance()


if __name__ == "__main__":
    main()
