"""
ATLAS REAL-TIME LEARNING LOOP
==============================
Atlas learns from every interaction — predictions, outcomes, and the
gap between confidence and reality.

Every prediction is logged, every outcome is compared, and the delta
drives self-improvement signals back into the departments.

Enhanced: trade-level prediction tracking with targets/stops,
structured lessons, and proposed adaptations.
"""

import sqlite3
import logging
import json
import time
from dataclasses import dataclass, field, asdict
from datetime import datetime, timedelta, timezone
from typing import Optional, List

log = logging.getLogger("atlas.learning_loop")

# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class LearningPrediction:
    id: int
    department: str
    asset: str
    direction: str          # 'long' | 'short' | 'neutral'
    confidence: float       # 0-100
    timeframe_hours: int
    predicted_at: str
    status: str             # pending | resolved
    predicted_target: float = 0.0
    predicted_stop: float = 0.0
    strategy_type: str = ""
    regime_at_prediction: str = ""
    actual_outcome_pct: Optional[float] = None
    was_correct: Optional[bool] = None

@dataclass
class LearningOutcome:
    id: int
    prediction_id: int
    actual_result: str
    was_correct: bool
    resolved_at: str

@dataclass
class LearningFeedback:
    prediction_id: int
    department: str
    asset: str
    direction: str
    confidence: float
    was_correct: bool
    actual_result: str
    divergence_pct: float
    confidence_error: float
    lesson_learned: str

@dataclass
class Lesson:
    id: int
    department: str
    asset: str
    lesson: str
    source: str             # 'feedback' | 'manual' | 'pattern'
    created_at: str

@dataclass
class StructuredLesson:
    id: int
    prediction_id: Optional[int]
    lesson_text: str
    lesson_type: str        # entry_timing | exit_timing | sizing | asset_selection | regime_mismatch
    severity: str           # minor | major | critical
    applied: bool
    timestamp: str

@dataclass
class Adaptation:
    id: int
    lesson_id: int
    adaptation_type: str    # weight_change | parameter_tune | strategy_disable
    old_value: str
    new_value: str
    reason: str
    timestamp: str

@dataclass
class CalibrationBucket:
    confidence_range: str
    prediction_count: int
    correct_count: int
    expected_accuracy: float
    actual_accuracy: float
    delta: float

@dataclass
class ImprovementSignal:
    department: str
    accuracy_7d: float
    accuracy_30d: float
    trend: str              # 'improving' | 'declining' | 'stable'
    overconfident: bool
    underconfident: bool
    worst_asset: str
    suggestion: str


# ---------------------------------------------------------------------------
# Learning Loop
# ---------------------------------------------------------------------------

class LearningLoop:
    """Records predictions, outcomes, and drives self-improvement."""

    DB_PATH = "/var/www/aitrading/ai-engine/atlas_org/db/atlas.db"

    def __init__(self, db_path: str = None):
        self.db_path = db_path or self.DB_PATH
        self._conn: Optional[sqlite3.Connection] = None

    # ------------------------------------------------------------------
    # Connection helpers
    # ------------------------------------------------------------------

    def _connect(self) -> sqlite3.Connection:
        if self._conn is None:
            self._conn = sqlite3.connect(self.db_path)
            self._conn.execute("PRAGMA journal_mode=WAL")
            self._conn.execute("PRAGMA foreign_keys=ON")
            self._conn.row_factory = sqlite3.Row
            self._create_tables()
        return self._conn

    def _create_tables(self):
        c = self._connect()
        c.executescript("""
            CREATE TABLE IF NOT EXISTS learning_predictions (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                department      TEXT NOT NULL,
                asset           TEXT NOT NULL,
                direction       TEXT NOT NULL,
                confidence      REAL NOT NULL,
                timeframe_hours INTEGER NOT NULL,
                predicted_at    TEXT NOT NULL,
                status          TEXT NOT NULL DEFAULT 'pending',
                predicted_target REAL DEFAULT 0,
                predicted_stop   REAL DEFAULT 0,
                strategy_type    TEXT DEFAULT '',
                regime_at_prediction TEXT DEFAULT '',
                actual_outcome_pct REAL,
                was_correct      INTEGER
            );

            CREATE TABLE IF NOT EXISTS learning_outcomes (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                prediction_id   INTEGER NOT NULL UNIQUE,
                actual_result   TEXT NOT NULL,
                was_correct     INTEGER NOT NULL,
                resolved_at     TEXT NOT NULL,
                FOREIGN KEY (prediction_id) REFERENCES learning_predictions(id)
            );

            CREATE TABLE IF NOT EXISTS learning_lessons (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                department      TEXT NOT NULL,
                asset           TEXT,
                lesson          TEXT NOT NULL,
                source          TEXT NOT NULL DEFAULT 'feedback',
                created_at      TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS learning_structured_lessons (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp       TEXT NOT NULL,
                prediction_id   INTEGER,
                lesson_text     TEXT NOT NULL,
                lesson_type     TEXT NOT NULL DEFAULT 'entry_timing',
                severity        TEXT NOT NULL DEFAULT 'minor',
                applied         INTEGER NOT NULL DEFAULT 0,
                FOREIGN KEY (prediction_id) REFERENCES learning_predictions(id)
            );

            CREATE TABLE IF NOT EXISTS learning_adaptations (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp       TEXT NOT NULL,
                lesson_id       INTEGER NOT NULL,
                adaptation_type TEXT NOT NULL,
                old_value       TEXT NOT NULL DEFAULT '',
                new_value       TEXT NOT NULL DEFAULT '',
                reason          TEXT NOT NULL DEFAULT '',
                FOREIGN KEY (lesson_id) REFERENCES learning_structured_lessons(id)
            );

            CREATE TABLE IF NOT EXISTS learning_calibration (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                department      TEXT NOT NULL,
                bucket_low      REAL NOT NULL,
                bucket_high     REAL NOT NULL,
                prediction_count INTEGER DEFAULT 0,
                correct_count   INTEGER DEFAULT 0,
                expected_accuracy REAL DEFAULT 0,
                actual_accuracy REAL DEFAULT 0,
                delta           REAL DEFAULT 0,
                updated_at      TEXT NOT NULL
            );
        """)
        c.commit()
        log.info("Learning loop tables ready (enhanced)")

    def close(self):
        if self._conn:
            self._conn.close()
            self._conn = None

    # ------------------------------------------------------------------
    # Core methods (new API)
    # ------------------------------------------------------------------

    def record_prediction(
        self,
        asset: str,
        direction: str,
        target: float = 0.0,
        stop: float = 0.0,
        confidence: float = 50.0,
        strategy: str = "",
        regime: str = "",
        department: str = "atlas",
        timeframe_hours: int = 24,
    ) -> int:
        """Log what Atlas predicted, including target/stop/strategy/regime."""
        c = self._connect()
        now = datetime.now(timezone.utc).isoformat()
        cur = c.execute(
            """INSERT INTO learning_predictions
               (department, asset, direction, confidence, timeframe_hours,
                predicted_at, status, predicted_target, predicted_stop,
                strategy_type, regime_at_prediction)
               VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)""",
            (department, asset, direction, confidence, timeframe_hours,
             now, target, stop, strategy, regime),
        )
        c.commit()
        pid = cur.lastrowid
        log.info("Prediction #%d: %s %s %s @ %.1f%% conf (target=%.2f, stop=%.2f, strategy=%s, regime=%s)",
                 pid, department, direction, asset, confidence, target, stop, strategy, regime)
        return pid

    def record_outcome(
        self,
        prediction_id: int,
        actual_pct: float,
    ) -> dict:
        """Log what actually happened. Returns feedback dict with severity."""
        c = self._connect()
        now = datetime.now(timezone.utc).isoformat()

        row = c.execute(
            "SELECT * FROM learning_predictions WHERE id = ?",
            (prediction_id,),
        ).fetchone()
        if not row:
            log.warning("Prediction #%d not found", prediction_id)
            return {"error": "Prediction %d not found" % prediction_id}

        direction = row["direction"]
        was_correct = (actual_pct > 0 and direction == "long") or \
                      (actual_pct < 0 and direction == "short") or \
                      (abs(actual_pct) < 0.5 and direction == "neutral")

        # Update prediction with outcome
        c.execute(
            """UPDATE learning_predictions
               SET status = 'resolved', actual_outcome_pct = ?, was_correct = ?
               WHERE id = ?""",
            (actual_pct, int(was_correct), prediction_id),
        )

        # Insert outcome record
        actual_result = "pnl=%+.2f%%" % actual_pct
        c.execute(
            """INSERT OR IGNORE INTO learning_outcomes
               (prediction_id, actual_result, was_correct, resolved_at)
               VALUES (?, ?, ?, ?)""",
            (prediction_id, actual_result, int(was_correct), now),
        )
        c.commit()

        # Auto-generate feedback and structured lesson
        fb = self.calculate_feedback(prediction_id)
        lesson = self._generate_structured_lesson(prediction_id, actual_pct, was_correct, row)

        result = {
            "prediction_id": prediction_id,
            "actual_pct": actual_pct,
            "was_correct": was_correct,
            "feedback": asdict(fb) if fb else None,
        }
        if lesson:
            result["lesson"] = asdict(lesson)
            result["severity"] = lesson.severity

        log.info("Outcome for prediction #%d: actual=%.2f%%, correct=%s",
                 prediction_id, actual_pct, was_correct)
        return result

    def _generate_structured_lesson(
        self,
        prediction_id: int,
        actual_pct: float,
        was_correct: bool,
        pred_row,
    ) -> Optional[StructuredLesson]:
        """Generate a structured lesson from a completed trade."""
        c = self._connect()
        now = datetime.now(timezone.utc).isoformat()

        confidence = pred_row["confidence"]
        asset = pred_row["asset"]
        direction = pred_row["direction"]
        regime = pred_row["regime_at_prediction"] or "unknown"
        strategy = pred_row["strategy_type"] or "unknown"

        # Classify lesson type and severity
        lesson_type = "entry_timing"
        severity = "minor"
        lesson_text = ""

        if was_correct:
            if confidence < 60:
                lesson_type = "sizing"
                severity = "minor"
                lesson_text = (
                    "Correct on %s %s but low confidence (%.0f%%). "
                    "Strategy '%s' in '%s' regime works better than expected. "
                    "Consider trusting this signal more."
                    % (asset, direction, confidence, strategy, regime)
                )
            else:
                lesson_type = "entry_timing"
                severity = "minor"
                lesson_text = (
                    "Good call: %s %s +%.1f%% with %.0f%% confidence in '%s' regime. "
                    "Strategy '%s' validated."
                    % (asset, direction, actual_pct, confidence, regime, strategy)
                )
        else:
            loss = abs(actual_pct)
            if loss > 5:
                severity = "critical"
                lesson_type = "entry_timing" if confidence >= 70 else "sizing"
                lesson_text = (
                    "CRITICAL: Large loss on %s %s (%+.1f%%) "
                    "despite %.0f%% confidence. Strategy '%s' "
                    "failed in '%s' regime. Review entry criteria."
                    % (asset, direction, actual_pct, confidence, strategy, regime)
                )
            elif loss > 2:
                severity = "major"
                if confidence >= 80:
                    lesson_type = "regime_mismatch"
                    lesson_text = (
                        "Overconfident on %s: %.0f%% confidence "
                        "but lost %.1f%%. Regime was '%s'. "
                        "Strategy '%s' may not suit this regime."
                        % (asset, confidence, loss, regime, strategy)
                    )
                else:
                    lesson_type = "exit_timing"
                    lesson_text = (
                        "Loss on %s %s (%+.1f%%). "
                        "Check if exit timing or stop placement was optimal."
                        % (asset, direction, actual_pct)
                    )
            else:
                severity = "minor"
                lesson_type = "sizing"
                lesson_text = (
                    "Small loss on %s (%+.1f%%). "
                    "Calibration is reasonable at %.0f%% confidence."
                    % (asset, actual_pct, confidence)
                )

        # Check for regime mismatch pattern
        if not was_correct and regime:
            recent_losses_in_regime = c.execute(
                """SELECT COUNT(*) as cnt FROM learning_predictions
                   WHERE regime_at_prediction = ? AND was_correct = 0
                   AND status = 'resolved'
                   AND predicted_at >= ?""",
                (regime, (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()),
            ).fetchone()["cnt"]

            if recent_losses_in_regime >= 3:
                lesson_type = "regime_mismatch"
                if severity != "critical":
                    severity = "major"
                lesson_text += (
                    " PATTERN: %d losses in '%s' regime in the last 7 days."
                    % (recent_losses_in_regime, regime)
                )

        if not lesson_text:
            return None

        cur = c.execute(
            """INSERT INTO learning_structured_lessons
               (timestamp, prediction_id, lesson_text, lesson_type, severity, applied)
               VALUES (?, ?, ?, ?, ?, 0)""",
            (now, prediction_id, lesson_text, lesson_type, severity),
        )
        c.commit()

        return StructuredLesson(
            id=cur.lastrowid,
            prediction_id=prediction_id,
            lesson_text=lesson_text,
            lesson_type=lesson_type,
            severity=severity,
            applied=False,
            timestamp=now,
        )

    def reflect_on_trade(self, prediction_id: int) -> dict:
        """Analyze why a trade won/lost. Returns structured analysis."""
        c = self._connect()
        row = c.execute(
            """SELECT p.*, o.actual_result, o.was_correct as outcome_correct
               FROM learning_predictions p
               LEFT JOIN learning_outcomes o ON o.prediction_id = p.id
               WHERE p.id = ?""",
            (prediction_id,),
        ).fetchone()

        if not row:
            return {"error": "Prediction %d not found" % prediction_id}

        if row["status"] != "resolved":
            return {"error": "Prediction %d not yet resolved" % prediction_id}

        was_correct = bool(row["was_correct"])
        actual_pct = row["actual_outcome_pct"] or 0
        confidence = row["confidence"]
        asset = row["asset"]
        direction = row["direction"]
        regime = row["regime_at_prediction"] or "unknown"
        strategy = row["strategy_type"] or "unknown"
        target = row["predicted_target"]
        stop = row["predicted_stop"]

        analysis = {
            "prediction_id": prediction_id,
            "asset": asset,
            "direction": direction,
            "confidence": confidence,
            "actual_pct": actual_pct,
            "was_correct": was_correct,
            "regime": regime,
            "strategy": strategy,
            "target": target,
            "stop": stop,
            "what_went_right": [],
            "what_went_wrong": [],
            "do_differently": [],
        }

        if was_correct:
            analysis["what_went_right"].append("Direction call correct: %s %s" % (direction, asset))
            if confidence >= 70:
                analysis["what_went_right"].append("High confidence was justified")
            if actual_pct > 0 and target > 0:
                if abs(actual_pct) >= abs(target):
                    analysis["what_went_right"].append("Hit or exceeded target")
                else:
                    analysis["do_differently"].append(
                        "Profitable but didn't reach target (%+.1f%% vs %.1f%%)" % (actual_pct, target)
                    )
        else:
            analysis["what_went_wrong"].append("Wrong on %s %s: %+.1f%%" % (asset, direction, actual_pct))
            if confidence >= 80:
                analysis["what_went_wrong"].append(
                    "Overconfident at %.0f%% — reduce confidence for similar setups" % confidence
                )
                analysis["do_differently"].append("Lower confidence threshold for this setup")
            if abs(actual_pct) > 3:
                analysis["what_went_wrong"].append("Significant loss — check stop placement")
                analysis["do_differently"].append("Tighten stop-loss for this regime")

        # Get related lessons
        lessons = c.execute(
            """SELECT * FROM learning_structured_lessons
               WHERE prediction_id = ?""",
            (prediction_id,),
        ).fetchall()
        analysis["lessons"] = [
            {"lesson_text": l["lesson_text"], "lesson_type": l["lesson_type"],
             "severity": l["severity"]}
            for l in lessons
        ]

        return analysis

    def extract_lessons(self, days: int = 30) -> List[dict]:
        """Analyze all recent trades for patterns. Returns aggregated lessons."""
        c = self._connect()
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()

        rows = c.execute(
            """SELECT * FROM learning_predictions
               WHERE status = 'resolved' AND predicted_at >= ?
               ORDER BY predicted_at""",
            (cutoff,),
        ).fetchall()

        if not rows:
            return [{"pattern": "No resolved predictions in the last %d days" % days}]

        total = len(rows)
        correct = sum(1 for r in rows if r["was_correct"])
        accuracy = correct / total * 100 if total else 0

        # Group by regime
        regime_stats = {}
        for r in rows:
            regime = r["regime_at_prediction"] or "unknown"
            if regime not in regime_stats:
                regime_stats[regime] = {"total": 0, "correct": 0, "losses": []}
            regime_stats[regime]["total"] += 1
            if r["was_correct"]:
                regime_stats[regime]["correct"] += 1
            else:
                regime_stats[regime]["losses"].append({
                    "asset": r["asset"],
                    "direction": r["direction"],
                    "pnl": r["actual_outcome_pct"],
                })

        # Group by strategy
        strategy_stats = {}
        for r in rows:
            strategy = r["strategy_type"] or "unknown"
            if strategy not in strategy_stats:
                strategy_stats[strategy] = {"total": 0, "correct": 0}
            strategy_stats[strategy]["total"] += 1
            if r["was_correct"]:
                strategy_stats[strategy]["correct"] += 1

        # Group by asset
        asset_stats = {}
        for r in rows:
            asset = r["asset"]
            if asset not in asset_stats:
                asset_stats[asset] = {"total": 0, "correct": 0, "avg_conf": 0}
            asset_stats[asset]["total"] += 1
            if r["was_correct"]:
                asset_stats[asset]["correct"] += 1
            asset_stats[asset]["avg_conf"] += r["confidence"]

        for asset, stats in asset_stats.items():
            stats["avg_conf"] = round(stats["avg_conf"] / stats["total"], 1)
            stats["accuracy"] = round(stats["correct"] / stats["total"] * 100, 1)

        patterns = []

        # Overall accuracy pattern
        patterns.append({
            "pattern": "overall_accuracy",
            "description": "Overall accuracy: %.1f%% (%d/%d) over %d days" % (accuracy, correct, total, days),
            "accuracy": round(accuracy, 1),
            "total": total,
        })

        # Regime patterns
        for regime, stats in regime_stats.items():
            regime_acc = stats["correct"] / stats["total"] * 100 if stats["total"] else 0
            if stats["total"] >= 3 and regime_acc < 40:
                patterns.append({
                    "pattern": "regime_weakness",
                    "regime": regime,
                    "description": "Poor performance in '%s' regime: %.0f%% accuracy (%d trades)" % (regime, regime_acc, stats["total"]),
                    "severity": "critical" if regime_acc < 25 else "major",
                    "accuracy": round(regime_acc, 1),
                    "total": stats["total"],
                })
            elif stats["total"] >= 3 and regime_acc > 75:
                patterns.append({
                    "pattern": "regime_strength",
                    "regime": regime,
                    "description": "Strong in '%s' regime: %.0f%% accuracy (%d trades)" % (regime, regime_acc, stats["total"]),
                    "accuracy": round(regime_acc, 1),
                    "total": stats["total"],
                })

        # Strategy patterns
        for strategy, stats in strategy_stats.items():
            strat_acc = stats["correct"] / stats["total"] * 100 if stats["total"] else 0
            if stats["total"] >= 3 and strat_acc < 40:
                patterns.append({
                    "pattern": "strategy_weakness",
                    "strategy": strategy,
                    "description": "Strategy '%s' underperforming: %.0f%% (%d trades)" % (strategy, strat_acc, stats["total"]),
                    "severity": "major",
                    "accuracy": round(strat_acc, 1),
                })

        # Asset-specific patterns
        for asset, stats in asset_stats.items():
            if stats["total"] >= 3:
                if stats["accuracy"] > 70:
                    patterns.append({
                        "pattern": "asset_strength",
                        "asset": asset,
                        "description": "%s accuracy: %.1f%% across %d trades" % (asset, stats["accuracy"], stats["total"]),
                    })
                elif stats["accuracy"] < 40:
                    patterns.append({
                        "pattern": "asset_weakness",
                        "asset": asset,
                        "description": "%s only %.1f%% across %d trades — consider reducing exposure" % (asset, stats["accuracy"], stats["total"]),
                        "severity": "major",
                    })

        # Consecutive losses
        streak = 0
        max_loss_streak = 0
        for r in rows:
            if not r["was_correct"]:
                streak += 1
                max_loss_streak = max(max_loss_streak, streak)
            else:
                streak = 0
        if max_loss_streak >= 3:
            patterns.append({
                "pattern": "loss_streak",
                "description": "Max consecutive losses: %d in a row" % max_loss_streak,
                "severity": "major" if max_loss_streak >= 5 else "minor",
                "max_streak": max_loss_streak,
            })

        log.info("Extracted %d patterns from %d trades over %d days", len(patterns), total, days)
        return patterns

    def propose_adaptations(self) -> List[dict]:
        """Based on unapplied lessons, propose parameter changes."""
        c = self._connect()

        lessons = c.execute(
            """SELECT * FROM learning_structured_lessons
               WHERE applied = 0 AND severity IN ('major', 'critical')
               ORDER BY timestamp DESC
               LIMIT 20""",
        ).fetchall()

        proposals = []
        now = datetime.now(timezone.utc).isoformat()

        for lesson in lessons:
            lesson_type = lesson["lesson_type"]
            severity = lesson["severity"]
            lesson_id = lesson["id"]

            existing = c.execute(
                "SELECT COUNT(*) as cnt FROM learning_adaptations WHERE lesson_id = ?",
                (lesson_id,),
            ).fetchone()["cnt"]
            if existing > 0:
                continue

            adaptation_type = ""
            old_value = ""
            new_value = ""
            reason = lesson["lesson_text"]

            if lesson_type == "regime_mismatch":
                adaptation_type = "weight_change"
                old_value = "1.0"
                new_value = "0.7" if severity == "major" else "0.5"
                reason = "Reduce weight for regime-mismatched strategy. " + reason
            elif lesson_type == "entry_timing" and severity == "critical":
                adaptation_type = "parameter_tune"
                old_value = "confidence_threshold=70"
                new_value = "confidence_threshold=80"
                reason = "Raise confidence threshold after critical entry failure. " + reason
            elif lesson_type == "sizing":
                adaptation_type = "parameter_tune"
                old_value = "size_pct=100"
                new_value = "size_pct=75"
                reason = "Reduce position sizing. " + reason
            elif lesson_type == "exit_timing":
                adaptation_type = "parameter_tune"
                old_value = "stop_multiplier=1.0"
                new_value = "stop_multiplier=0.8"
                reason = "Tighten stops. " + reason
            elif lesson_type == "asset_selection":
                adaptation_type = "strategy_disable"
                old_value = "enabled=true"
                new_value = "enabled=false"
                reason = "Disable strategy for weak asset. " + reason
            else:
                adaptation_type = "parameter_tune"
                old_value = "default"
                new_value = "adjusted"
                reason = "General tune based on lesson. " + reason

            cur = c.execute(
                """INSERT INTO learning_adaptations
                   (timestamp, lesson_id, adaptation_type, old_value, new_value, reason)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (now, lesson_id, adaptation_type, old_value, new_value, reason),
            )
            c.commit()

            proposals.append({
                "adaptation_id": cur.lastrowid,
                "lesson_id": lesson_id,
                "adaptation_type": adaptation_type,
                "old_value": old_value,
                "new_value": new_value,
                "reason": reason[:200],
                "severity": severity,
            })

        log.info("Proposed %d adaptations from unapplied lessons", len(proposals))
        return proposals

    def apply_adaptation(self, adaptation_id: int) -> dict:
        """Mark an adaptation as applied and its lesson as applied."""
        c = self._connect()
        row = c.execute(
            "SELECT * FROM learning_adaptations WHERE id = ?",
            (adaptation_id,),
        ).fetchone()
        if not row:
            return {"error": "Adaptation %d not found" % adaptation_id}

        c.execute(
            "UPDATE learning_structured_lessons SET applied = 1 WHERE id = ?",
            (row["lesson_id"],),
        )
        c.commit()

        log.info("Applied adaptation #%d (lesson #%d): %s -> %s",
                 adaptation_id, row["lesson_id"], row["old_value"], row["new_value"])

        return {
            "adaptation_id": adaptation_id,
            "lesson_id": row["lesson_id"],
            "status": "applied",
            "adaptation_type": row["adaptation_type"],
            "old_value": row["old_value"],
            "new_value": row["new_value"],
        }

    def get_learning_summary(self, days: int = 30) -> dict:
        """Stats: lessons learned, adaptations applied, accuracy improvement."""
        c = self._connect()
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()

        total_preds = c.execute(
            "SELECT COUNT(*) as cnt FROM learning_predictions WHERE predicted_at >= ?",
            (cutoff,),
        ).fetchone()["cnt"]

        resolved = c.execute(
            "SELECT COUNT(*) as cnt FROM learning_predictions WHERE status = 'resolved' AND predicted_at >= ?",
            (cutoff,),
        ).fetchone()["cnt"]

        correct = c.execute(
            "SELECT COUNT(*) as cnt FROM learning_predictions WHERE was_correct = 1 AND predicted_at >= ?",
            (cutoff,),
        ).fetchone()["cnt"]

        accuracy = round(correct / resolved * 100, 1) if resolved else 0

        total_lessons = c.execute(
            "SELECT COUNT(*) as cnt FROM learning_structured_lessons WHERE timestamp >= ?",
            (cutoff,),
        ).fetchone()["cnt"]

        critical_lessons = c.execute(
            "SELECT COUNT(*) as cnt FROM learning_structured_lessons WHERE severity = 'critical' AND timestamp >= ?",
            (cutoff,),
        ).fetchone()["cnt"]

        applied_lessons = c.execute(
            "SELECT COUNT(*) as cnt FROM learning_structured_lessons WHERE applied = 1 AND timestamp >= ?",
            (cutoff,),
        ).fetchone()["cnt"]

        total_adaptations = c.execute(
            "SELECT COUNT(*) as cnt FROM learning_adaptations WHERE timestamp >= ?",
            (cutoff,),
        ).fetchone()["cnt"]

        type_rows = c.execute(
            """SELECT lesson_type, COUNT(*) as cnt
               FROM learning_structured_lessons
               WHERE timestamp >= ?
               GROUP BY lesson_type""",
            (cutoff,),
        ).fetchall()
        lesson_breakdown = {r["lesson_type"]: r["cnt"] for r in type_rows}

        # Accuracy trend (first half vs second half)
        mid = (datetime.now(timezone.utc) - timedelta(days=days // 2)).isoformat()
        first_half = c.execute(
            """SELECT COUNT(*) as total, SUM(was_correct) as correct
               FROM learning_predictions
               WHERE status = 'resolved' AND predicted_at >= ? AND predicted_at < ?""",
            (cutoff, mid),
        ).fetchone()
        second_half = c.execute(
            """SELECT COUNT(*) as total, SUM(was_correct) as correct
               FROM learning_predictions
               WHERE status = 'resolved' AND predicted_at >= ?""",
            (mid,),
        ).fetchone()

        first_acc = round((first_half["correct"] or 0) / max(first_half["total"], 1) * 100, 1)
        second_acc = round((second_half["correct"] or 0) / max(second_half["total"], 1) * 100, 1)
        improvement = round(second_acc - first_acc, 1)

        return {
            "period_days": days,
            "total_predictions": total_preds,
            "resolved_predictions": resolved,
            "correct_predictions": correct,
            "accuracy_pct": accuracy,
            "total_lessons": total_lessons,
            "critical_lessons": critical_lessons,
            "applied_lessons": applied_lessons,
            "total_adaptations": total_adaptations,
            "lesson_breakdown": lesson_breakdown,
            "accuracy_first_half": first_acc,
            "accuracy_second_half": second_acc,
            "accuracy_improvement": improvement,
            "trend": "improving" if improvement > 3 else ("declining" if improvement < -3 else "stable"),
        }

    # ------------------------------------------------------------------
    # Original methods (kept for backward compatibility)
    # ------------------------------------------------------------------

    def calculate_feedback(self, prediction_id: int) -> Optional[LearningFeedback]:
        """Compare prediction vs reality, compute feedback metrics."""
        c = self._connect()
        row = c.execute(
            """SELECT p.*, o.actual_result, o.was_correct
               FROM learning_predictions p
               JOIN learning_outcomes o ON o.prediction_id = p.id
               WHERE p.id = ?""",
            (prediction_id,),
        ).fetchone()
        if not row:
            return None

        confidence = row["confidence"]
        was_correct = bool(row["was_correct"])

        actual_pct = 100.0 if was_correct else 0.0
        divergence_pct = abs(confidence - actual_pct)
        confidence_error = confidence - actual_pct

        if was_correct and confidence >= 80:
            lesson = "Good call on %s %s. High confidence justified." % (row["asset"], row["direction"])
        elif was_correct and confidence < 80:
            lesson = "Correct on %s but under-confident (%.0f%%). Trust this signal more." % (row["asset"], confidence)
        elif not was_correct and confidence >= 80:
            lesson = "Wrong on %s %s despite %.0f%% confidence. Overconfidence detected." % (row["asset"], row["direction"], confidence)
        else:
            lesson = "Wrong on %s but low confidence (%.0f%%). Calibration is reasonable." % (row["asset"], confidence)

        now = datetime.now(timezone.utc).isoformat()
        c.execute(
            """INSERT INTO learning_lessons (department, asset, lesson, source, created_at)
               VALUES (?, ?, ?, 'feedback', ?)""",
            (row["department"], row["asset"], lesson, now),
        )
        c.commit()

        fb = LearningFeedback(
            prediction_id=prediction_id,
            department=row["department"],
            asset=row["asset"],
            direction=row["direction"],
            confidence=confidence,
            was_correct=was_correct,
            actual_result=row["actual_result"],
            divergence_pct=divergence_pct,
            confidence_error=confidence_error,
            lesson_learned=lesson,
        )
        log.info("Feedback for #%d: divergence=%.1f%%, lesson=%s", prediction_id, divergence_pct, lesson)
        return fb

    def get_lessons(
        self,
        department: Optional[str] = None,
        asset: Optional[str] = None,
        limit: int = 20,
    ) -> list:
        """Retrieve structured lessons with optional filters."""
        c = self._connect()

        sql = """SELECT sl.*, p.asset, p.direction, p.department
                 FROM learning_structured_lessons sl
                 LEFT JOIN learning_predictions p ON p.id = sl.prediction_id
                 WHERE 1=1"""
        params = []

        if department:
            sql += " AND p.department = ?"
            params.append(department)
        if asset:
            sql += " AND p.asset = ?"
            params.append(asset)

        sql += " ORDER BY sl.timestamp DESC LIMIT ?"
        params.append(limit)

        rows = c.execute(sql, params).fetchall()

        if rows:
            return [
                {
                    "id": r["id"],
                    "prediction_id": r["prediction_id"],
                    "lesson_text": r["lesson_text"],
                    "lesson_type": r["lesson_type"],
                    "severity": r["severity"],
                    "applied": bool(r["applied"]),
                    "timestamp": r["timestamp"],
                    "asset": r["asset"],
                    "direction": r["direction"],
                    "department": r["department"],
                }
                for r in rows
            ]

        # Fallback to old lessons table
        sql2 = "SELECT * FROM learning_lessons WHERE 1=1"
        params2 = []
        if department:
            sql2 += " AND department = ?"
            params2.append(department)
        if asset:
            sql2 += " AND asset = ?"
            params2.append(asset)
        sql2 += " ORDER BY created_at DESC LIMIT ?"
        params2.append(limit)
        rows2 = c.execute(sql2, params2).fetchall()
        return [
            {
                "id": r["id"],
                "department": r["department"],
                "asset": r["asset"],
                "lesson_text": r["lesson"],
                "lesson_type": "general",
                "severity": "minor",
                "applied": False,
                "timestamp": r["created_at"],
            }
            for r in rows2
        ]

    def get_adaptations(self, limit: int = 20) -> list:
        """Get proposed and applied adaptations."""
        c = self._connect()
        rows = c.execute(
            """SELECT a.*, sl.lesson_text, sl.severity, sl.applied
               FROM learning_adaptations a
               JOIN learning_structured_lessons sl ON sl.id = a.lesson_id
               ORDER BY a.timestamp DESC
               LIMIT ?""",
            (limit,),
        ).fetchall()
        return [
            {
                "id": r["id"],
                "lesson_id": r["lesson_id"],
                "adaptation_type": r["adaptation_type"],
                "old_value": r["old_value"],
                "new_value": r["new_value"],
                "reason": r["reason"][:200] if r["reason"] else "",
                "severity": r["severity"],
                "applied": bool(r["applied"]),
                "timestamp": r["timestamp"],
            }
            for r in rows
        ]

    def get_accuracy_trend(self, department: str, days: int = 30) -> list:
        """Accuracy over time for a department."""
        c = self._connect()
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        rows = c.execute(
            """SELECT date(p.predicted_at) as day,
                      COUNT(*) as total,
                      SUM(CASE WHEN p.was_correct = 1 THEN 1 ELSE 0 END) as correct
               FROM learning_predictions p
               WHERE p.department = ? AND p.predicted_at >= ?
               AND p.status = 'resolved'
               GROUP BY day ORDER BY day""",
            (department, cutoff),
        ).fetchall()
        trend = []
        for r in rows:
            total = r["total"]
            correct = r["correct"] or 0
            trend.append({
                "date": r["day"],
                "total": total,
                "correct": correct,
                "accuracy_pct": round(correct / total * 100, 1) if total else 0,
            })
        return trend

    def get_confidence_calibration(self, department: str) -> list:
        """Are 90% confidence predictions actually right 90% of the time?"""
        c = self._connect()
        buckets = []
        for low, high, label in [
            (0, 30, "0-30%"),
            (30, 50, "30-50%"),
            (50, 70, "50-70%"),
            (70, 85, "70-85%"),
            (85, 100.01, "85-100%"),
        ]:
            row = c.execute(
                """SELECT COUNT(*) as total,
                          SUM(CASE WHEN was_correct = 1 THEN 1 ELSE 0 END) as correct
                   FROM learning_predictions
                   WHERE department = ? AND status = 'resolved'
                     AND confidence >= ? AND confidence < ?""",
                (department, low, high),
            ).fetchone()
            total = row["total"] or 0
            correct = row["correct"] or 0
            expected = (low + min(high, 100)) / 2
            actual = round(correct / total * 100, 1) if total else 0
            buckets.append(CalibrationBucket(
                confidence_range=label,
                prediction_count=total,
                correct_count=correct,
                expected_accuracy=round(expected, 1),
                actual_accuracy=actual,
                delta=round(actual - expected, 1),
            ))

            now = datetime.now(timezone.utc).isoformat()
            c.execute(
                """INSERT OR REPLACE INTO learning_calibration
                   (department, bucket_low, bucket_high, prediction_count,
                    correct_count, expected_accuracy, actual_accuracy, delta, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (department, low, high, total, correct, expected, actual,
                 round(actual - expected, 1), now),
            )
        c.commit()
        return buckets

    def generate_improvement_signal(self, department: str) -> ImprovementSignal:
        """What should this department do differently?"""
        c = self._connect()

        def _accuracy_for_days(d: int) -> float:
            cutoff = (datetime.now(timezone.utc) - timedelta(days=d)).isoformat()
            row = c.execute(
                """SELECT COUNT(*) as total, SUM(CASE WHEN was_correct=1 THEN 1 ELSE 0 END) as correct
                   FROM learning_predictions
                   WHERE department = ? AND predicted_at >= ? AND status = 'resolved'""",
                (department, cutoff),
            ).fetchone()
            total = row["total"] or 0
            correct = row["correct"] or 0
            return round(correct / total * 100, 1) if total else 0

        acc_7d = _accuracy_for_days(7)
        acc_30d = _accuracy_for_days(30)

        if acc_7d > acc_30d + 5:
            trend = "improving"
        elif acc_7d < acc_30d - 5:
            trend = "declining"
        else:
            trend = "stable"

        calibration = self.get_confidence_calibration(department)
        high_conf = [b for b in calibration if b.confidence_range == "85-100%"]
        overconfident = bool(high_conf and high_conf[0].delta < -15)
        low_conf = [b for b in calibration if b.confidence_range == "0-30%"]
        underconfident = bool(low_conf and low_conf[0].delta > 15)

        rows = c.execute(
            """SELECT asset, COUNT(*) as total, SUM(CASE WHEN was_correct=1 THEN 1 ELSE 0 END) as correct
               FROM learning_predictions
               WHERE department = ? AND status = 'resolved'
               GROUP BY asset
               HAVING total >= 3
               ORDER BY (CAST(correct AS REAL) / total) ASC
               LIMIT 1""",
            (department,),
        ).fetchall()
        worst_asset = rows[0]["asset"] if rows else "N/A"

        suggestions = []
        if trend == "declining":
            suggestions.append("Accuracy is declining — review recent misses.")
        if overconfident:
            suggestions.append("High-confidence predictions are wrong too often — lower confidence thresholds.")
        if underconfident:
            suggestions.append("Low-confidence predictions are right more than expected — trust your signals more.")
        if worst_asset != "N/A":
            suggestions.append("Weakest asset is %s — consider reducing exposure or studying it more." % worst_asset)
        if not suggestions:
            suggestions.append("Performance is healthy. Maintain current approach.")

        signal = ImprovementSignal(
            department=department,
            accuracy_7d=acc_7d,
            accuracy_30d=acc_30d,
            trend=trend,
            overconfident=overconfident,
            underconfident=underconfident,
            worst_asset=worst_asset,
            suggestion=" ".join(suggestions),
        )
        log.info("Improvement signal for %s: trend=%s, suggestion=%s", department, trend, signal.suggestion)
        return signal

    def apply_learning(self, department: str, lesson: str):
        """Store a lesson that modifies future behavior."""
        c = self._connect()
        now = datetime.now(timezone.utc).isoformat()
        c.execute(
            """INSERT INTO learning_lessons (department, asset, lesson, source, created_at)
               VALUES (?, ?, ?, 'manual', ?)""",
            (department, None, lesson, now),
        )
        c.commit()
        log.info("Applied learning to %s: %s", department, lesson)
