#!/usr/bin/env python3
"""
ATLAS OBSERVER CRON — Hourly Reality Check Processor
=====================================================
Runs every hour via cron:
  0 * * * * cd /var/www/aitrading/ai-engine && source venv/bin/activate && python3 atlas_observer_check.py >> /tmp/atlas_observer.log 2>&1

Tasks:
  1. Process pending reality checks (predictions that have matured)
  2. Update confidence calibration
  3. Log system health
"""

import sys
import os
import logging
from datetime import datetime, timezone

# Ensure project root is on path
sys.path.insert(0, "/var/www/aitrading/ai-engine")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(name)s] %(levelname)s %(message)s",
)
log = logging.getLogger("atlas.observer_check")


def main():
    now = datetime.now(timezone.utc).isoformat()
    log.info("=" * 60)
    log.info("ATLAS OBSERVER CHECK — %s", now)
    log.info("=" * 60)

    # 1. Process pending reality checks
    log.info("[1] Processing pending reality checks...")
    try:
        from atlas_org.agents.reality_verification import RealityVerification
        rv = RealityVerification(db_path="/var/www/aitrading/ai-engine/atlas_org/db/atlas.db")
        result = rv.run_reality_checks()
        log.info(
            "Reality checks: processed=%d price=%d direction=%d errors=%d",
            result["processed"], result["price_checks"],
            result["direction_checks"], len(result["errors"]),
        )
        if result["errors"]:
            for err in result["errors"][:5]:
                log.warning("  Error: %s", err)
        rv.close()
    except Exception as e:
        log.error("Reality check processing failed: %s", e)

    # 2. Update confidence calibration
    log.info("[2] Updating confidence calibration...")
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        obs = ObserverV2()
        obs.update_confidence_calibration()
        cal = obs.get_confidence_calibration()
        log.info(
            "Calibration: calibrated=%s error=%.4f total=%d",
            cal["calibrated"], cal["overall_calibration_error"],
            cal.get("total_predictions", 0),
        )
        obs.close()
    except Exception as e:
        log.error("Calibration update failed: %s", e)

    # 3. Log system health
    log.info("[3] Checking system health...")
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        obs = ObserverV2()
        health = obs.get_system_health(hours=24)
        log.info(
            "Health: status=%s traces=%d errors=%d error_rate=%.1f%% avg_duration=%.0fms",
            health["status"],
            health["traces"]["total"],
            health["traces"]["errors"],
            health["traces"]["error_rate_pct"],
            health["traces"]["avg_duration_ms"],
        )
        if health["bottlenecks"]:
            log.warning("Bottlenecks detected:")
            for b in health["bottlenecks"]:
                log.warning(
                    "  %s: avg=%.0fms max=%.0fms calls=%d",
                    b["operation"], b["avg_ms"], b["max_ms"], b["calls"],
                )
        obs.close()
    except Exception as e:
        log.error("Health check failed: %s", e)

    log.info("Observer check complete.")
    log.info("=" * 60)


if __name__ == "__main__":
    main()
