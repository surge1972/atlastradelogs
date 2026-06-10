#!/usr/bin/env python3
"""
Atlas Journal Sync — Daily cron job
====================================
Runs at midnight to:
1. Sync any unrecorded paper trades into the journal
2. Update trust levels based on last 30 days performance
3. Calculate department accuracy from recorded outcomes
"""

import logging
import sys
from datetime import datetime, timezone

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("atlas.journal_sync")


def main():
    logger.info("=== Atlas Journal Sync started at %s ===", datetime.now(timezone.utc).isoformat())

    try:
        from atlas_org.agents.trading_journal import TradingJournal
        tj = TradingJournal()
    except Exception as e:
        logger.error("Failed to initialize TradingJournal: %s", e)
        sys.exit(1)

    # 1. Sync paper trades for known users
    logger.info("--- Step 1: Syncing paper trades ---")
    users_to_sync = ["default", "Trader"]

    # Try to discover additional users from paper_positions
    try:
        import sqlite3
        conn = sqlite3.connect(tj.db_path, timeout=10)
        conn.row_factory = sqlite3.Row
        try:
            tables = conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name='paper_positions'"
            ).fetchone()
            if tables:
                rows = conn.execute(
                    "SELECT DISTINCT user_id FROM paper_positions"
                ).fetchall()
                for r in rows:
                    uid = r["user_id"]
                    if uid and uid not in users_to_sync:
                        users_to_sync.append(uid)
        finally:
            conn.close()
    except Exception as e:
        logger.warning("Could not discover users: %s", e)

    total_synced = 0
    for user_id in users_to_sync:
        try:
            result = tj.sync_paper_trades(user_id)
            synced = result.get("synced", 0)
            total_synced += synced
            if synced > 0:
                logger.info(
                    "  Synced %d trades for user %s", synced, user_id,
                )
        except Exception as e:
            logger.warning("  Sync failed for user %s: %s", user_id, e)

    logger.info("  Total synced: %d trades", total_synced)

    # 2. Update trust levels
    logger.info("--- Step 2: Updating trust levels ---")
    for user_id in users_to_sync:
        try:
            result = tj.update_trust_level(user_id)
            logger.info(
                "  User %s: level=%d, WR=%.1f%%, trades=%d, reason=%s",
                user_id,
                result["autonomy_level"],
                result["win_rate"],
                result["trades_completed"],
                result["reason"],
            )
        except Exception as e:
            logger.warning(
                "  Trust update failed for user %s: %s", user_id, e,
            )

    # 3. Department accuracy
    logger.info("--- Step 3: Department accuracy ---")
    try:
        accuracy = tj.get_department_accuracy()
        for dept in accuracy.get("departments", []):
            logger.info(
                "  %s: %.1f%% accuracy (%d/%d correct)",
                dept["department"],
                dept["accuracy_pct"],
                dept["correct"],
                dept["total_votes"],
            )
        logger.info(
            "  Total trades analyzed: %d",
            accuracy.get("total_trades_analyzed", 0),
        )
    except Exception as e:
        logger.warning("  Department accuracy failed: %s", e)

    logger.info("=== Atlas Journal Sync completed ===")


if __name__ == "__main__":
    main()
