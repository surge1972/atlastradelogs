"""
Atlas Market Scanner — cron entry point.
Runs every 30 minutes via cron. Scans all assets, stores results,
and creates trade proposals for high-strength signals (>80).

Cron:
  */30 * * * * cd /var/www/aitrading/ai-engine && source venv/bin/activate && python3 atlas_market_scanner.py >> /tmp/atlas_market_scanner.log 2>&1
"""

import json
import logging
import sys
from datetime import datetime, timezone

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(name)s %(levelname)s %(message)s",
)
log = logging.getLogger("atlas.scanner.cron")


def main():
    log.info("=== Market Scanner cron run starting ===")

    try:
        from atlas_org.agents.market_scanner import MarketScanner
        ms = MarketScanner()
    except Exception as e:
        log.error("Failed to initialize MarketScanner: %s", e)
        sys.exit(1)

    # Run full scan
    signals = ms.scan_all_assets()
    log.info("Scan found %d signals", len(signals))

    if not signals:
        log.info("No signals detected. Done.")
        return

    # Report top 5
    top = signals[:5]
    for s in top:
        log.info("  [%d] %s %s %s — %s",
                 s["signal_strength"], s["asset"],
                 s["signal_type"], s["direction"],
                 s.get("regime", "?"))

    # High-strength signals -> trade proposals
    strong = [s for s in signals if s["signal_strength"] > 80]
    if strong:
        log.info("Creating trade proposals for %d strong signals (>80)", len(strong))
        try:
            from atlas_org.agents.assisted_trader import AssistedTrader
            at = AssistedTrader()
            for s in strong:
                try:
                    details = json.loads(s["details"]) if isinstance(s["details"], str) else s["details"]
                    price = details.get("current_price", 0)
                    proposal = {
                        "asset": s["asset"],
                        "direction": s["direction"],
                        "entry_price": price,
                        "reason": f"Scanner: {s['signal_type']} (strength {s['signal_strength']})",
                        "signal_type": s["signal_type"],
                        "signal_strength": s["signal_strength"],
                        "regime": s.get("regime", "unknown"),
                        "source": "market_scanner",
                    }
                    at.propose_trade("default", proposal)
                    log.info("  Proposed: %s %s %s @ %s",
                             s["direction"], s["asset"], s["signal_type"], price)
                except Exception as e:
                    log.error("  Failed to propose %s %s: %s", s["asset"], s["signal_type"], e)
        except ImportError:
            log.warning("AssistedTrader not available — skipping trade proposals")
        except Exception as e:
            log.error("Failed to create trade proposals: %s", e)

    log.info("=== Market Scanner cron run complete ===")


if __name__ == "__main__":
    main()
