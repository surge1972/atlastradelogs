#!/usr/bin/env python3
"""
Atlas Learning Loop — Cron Job
================================
Runs every 6 hours. Extracts lessons from recent trades,
proposes adaptations, and logs everything.

Cron: 0 */6 * * * cd /var/www/aitrading/ai-engine && source venv/bin/activate && python3 atlas_learning_loop.py >> /tmp/atlas_learning.log 2>&1
"""

import sys
import os
import logging
import json
from datetime import datetime, timezone

# Ensure project root on path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(name)s] %(levelname)s  %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
log = logging.getLogger("atlas.learning_cron")


def run():
    now = datetime.now(timezone.utc).isoformat()
    log.info("=" * 60)
    log.info("ATLAS LEARNING LOOP CRON — %s", now)
    log.info("=" * 60)

    # --- 1. Initialize Learning Loop ---
    try:
        from atlas_org.agents.learning_loop import LearningLoop
        ll = LearningLoop()
        log.info("LearningLoop initialized OK")
    except Exception as e:
        log.error("Failed to initialize LearningLoop: %s", e)
        return

    # --- 2. Extract lessons from last 30 days ---
    try:
        patterns = ll.extract_lessons(days=30)
        log.info("Extracted %d patterns", len(patterns))
        for p in patterns:
            severity = p.get("severity", "info")
            desc = p.get("description", p.get("pattern", ""))
            log.info("  [%s] %s", severity.upper() if severity else "INFO", desc)
    except Exception as e:
        log.error("extract_lessons failed: %s", e)
        patterns = []

    # --- 3. Propose adaptations ---
    try:
        adaptations = ll.propose_adaptations()
        log.info("Proposed %d adaptations", len(adaptations))
        for a in adaptations:
            log.info("  Adaptation #%d [%s] %s: %s -> %s",
                     a["adaptation_id"], a["severity"],
                     a["adaptation_type"], a["old_value"], a["new_value"])
    except Exception as e:
        log.error("propose_adaptations failed: %s", e)
        adaptations = []

    # --- 4. Get learning summary ---
    try:
        summary = ll.get_learning_summary(days=30)
        log.info("Learning Summary (30d):")
        log.info("  Predictions: %d total, %d resolved, %d correct",
                 summary["total_predictions"],
                 summary["resolved_predictions"],
                 summary["correct_predictions"])
        log.info("  Accuracy: %.1f%% (trend: %s, improvement: %+.1f%%)",
                 summary["accuracy_pct"],
                 summary["trend"],
                 summary["accuracy_improvement"])
        log.info("  Lessons: %d total, %d critical, %d applied",
                 summary["total_lessons"],
                 summary["critical_lessons"],
                 summary["applied_lessons"])
        log.info("  Adaptations proposed: %d", summary["total_adaptations"])
        if summary["lesson_breakdown"]:
            log.info("  Lesson types: %s", json.dumps(summary["lesson_breakdown"]))
    except Exception as e:
        log.error("get_learning_summary failed: %s", e)

    # --- 5. Run self-reflection on recent trades ---
    try:
        from atlas_org.agents.self_reflection import SelfReflection
        sr = SelfReflection()
        result = sr.reflect_on_recent(n=10)
        if isinstance(result, dict):
            patterns_found = result.get("patterns", [])
            if patterns_found:
                log.info("Self-reflection patterns:")
                for p in patterns_found:
                    log.info("  - %s", p)
            log.info("Analyzed %d recent trades, max loss streak: %d",
                     result.get("total_analyzed", 0),
                     result.get("max_loss_streak", 0))
        sr.close()
    except Exception as e:
        log.warning("Self-reflection step failed (non-fatal): %s", e)

    ll.close()
    log.info("Learning loop cron complete.")
    log.info("=" * 60)


if __name__ == "__main__":
    run()
