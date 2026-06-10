"""
Atlas Weekly Report Generator — cron job.
Regenerates all strategy tearsheets for key assets.

Cron: 0 5 * * 0 cd /var/www/aitrading/ai-engine && source venv/bin/activate && python3 atlas_reports.py >> /tmp/atlas_reports.log 2>&1
"""
import logging
import sys
from datetime import datetime

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    stream=sys.stdout,
)
logger = logging.getLogger("atlas.reports.cron")


def run_weekly_reports():
    """Generate all strategy tearsheets for key assets."""
    from atlas_org.agents.quantstats_report import QuantStatsReport

    qs = QuantStatsReport()
    assets = qs.list_assets()
    strategies = ["sma_cross", "rsi_reversal", "breakout"]
    key_assets = ["BTC", "ETH", "SOL", "BNB", "AVAX", "ADA"]

    # Filter to assets we have data for
    target_assets = [a for a in key_assets if a in assets]

    logger.info(f"=== Atlas Weekly Report Run: {datetime.now().isoformat()} ===")
    logger.info(f"Target assets: {target_assets}")

    generated = []
    errors = []

    for asset in target_assets:
        for strategy in strategies:
            try:
                filename = qs.generate_strategy_report(strategy, asset)
                generated.append(f"{strategy}/{asset}: {filename}")
                logger.info(f"OK: {strategy} / {asset} -> {filename}")
            except Exception as e:
                errors.append(f"{strategy}/{asset}: {e}")
                logger.error(f"FAIL: {strategy} / {asset}: {e}")

        # Comparison report
        try:
            filename = qs.generate_comparison_report(asset)
            generated.append(f"comparison/{asset}: {filename}")
            logger.info(f"OK: comparison / {asset} -> {filename}")
        except Exception as e:
            errors.append(f"comparison/{asset}: {e}")
            logger.error(f"FAIL: comparison / {asset}: {e}")

    logger.info(f"=== Summary: {len(generated)} generated, {len(errors)} errors ===")
    for g in generated:
        logger.info(f"  + {g}")
    for e in errors:
        logger.error(f"  ! {e}")

    return {"generated": len(generated), "errors": len(errors)}


if __name__ == "__main__":
    run_weekly_reports()
