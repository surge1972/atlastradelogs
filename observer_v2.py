"""
ATLAS OBSERVER V2 — OpenTelemetry-patterned Request Tracing
============================================================
CEO Directive: Observer is a TRUTH problem, not an AI problem.
It records and compares. No AI. No opinions.

Patterns from OpenTelemetry:
  - Traces: one per user request (like a Jaeger trace)
  - Spans: one per operation within a trace (routing, LLM, personality, etc.)
  - Attributes: key-value metadata on spans
  - Events: timestamped log entries within a span

Tables:
  - observer_spans: individual operations within a trace
  - observer_traces: top-level request traces
  - reality_checks: prediction vs actual comparisons
  - confidence_calibration: is Atlas well-calibrated?

Graceful degradation: SQLite always works. PostgreSQL/OTel/Langfuse optional.
"""

import hashlib
import json
import logging
import math
import sqlite3
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

logger = logging.getLogger("atlas.observer_v2")

DB_PATH = "/var/www/aitrading/ai-engine/atlas_org/db/atlas.db"


class ObserverV2:
    """
    OpenTelemetry-patterned observer for Atlas.
    Records traces, spans, reality checks, and confidence calibration.
    No AI. No opinions. Just truth.
    """

    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        self._conn: Optional[sqlite3.Connection] = None
        self._connect()
        self._init_tables()

    # ------------------------------------------------------------------
    # Connection
    # ------------------------------------------------------------------

    def _connect(self) -> sqlite3.Connection:
        import os
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._conn = sqlite3.connect(self.db_path, timeout=30)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA journal_mode=WAL")
        self._conn.execute("PRAGMA foreign_keys=ON")
        return self._conn

    @property
    def db(self) -> sqlite3.Connection:
        if self._conn is None:
            self._connect()
        return self._conn

    def _init_tables(self):
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS observer_spans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                trace_id TEXT NOT NULL,
                span_id TEXT NOT NULL UNIQUE,
                parent_span_id TEXT,
                operation_name TEXT NOT NULL,
                start_time TEXT NOT NULL,
                end_time TEXT,
                duration_ms REAL,
                status TEXT DEFAULT 'ok',
                attributes TEXT DEFAULT '{}',
                events TEXT DEFAULT '[]'
            );
            CREATE INDEX IF NOT EXISTS idx_spans_trace ON observer_spans(trace_id);
            CREATE INDEX IF NOT EXISTS idx_spans_span ON observer_spans(span_id);
            CREATE INDEX IF NOT EXISTS idx_spans_operation ON observer_spans(operation_name);
            CREATE INDEX IF NOT EXISTS idx_spans_start ON observer_spans(start_time);

            CREATE TABLE IF NOT EXISTS observer_traces (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                trace_id TEXT NOT NULL UNIQUE,
                timestamp TEXT NOT NULL,
                user_id TEXT,
                message_preview TEXT,
                total_spans INTEGER DEFAULT 0,
                total_duration_ms REAL DEFAULT 0,
                response_source TEXT,
                atlas_score REAL,
                category TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_traces_trace ON observer_traces(trace_id);
            CREATE INDEX IF NOT EXISTS idx_traces_timestamp ON observer_traces(timestamp);
            CREATE INDEX IF NOT EXISTS idx_traces_user ON observer_traces(user_id);

            CREATE TABLE IF NOT EXISTS reality_checks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                prediction_id TEXT NOT NULL,
                predicted_value REAL,
                actual_value REAL,
                error_pct REAL,
                asset TEXT,
                metric_type TEXT DEFAULT 'price',
                check_time TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_reality_asset ON reality_checks(asset);
            CREATE INDEX IF NOT EXISTS idx_reality_metric ON reality_checks(metric_type);
            CREATE INDEX IF NOT EXISTS idx_reality_timestamp ON reality_checks(timestamp);

            CREATE TABLE IF NOT EXISTS confidence_calibration (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                confidence_bucket TEXT NOT NULL,
                total_predictions INTEGER DEFAULT 0,
                correct_predictions INTEGER DEFAULT 0,
                calibration_error REAL DEFAULT 0
            );
            CREATE INDEX IF NOT EXISTS idx_calibration_bucket ON confidence_calibration(confidence_bucket);

            CREATE TABLE IF NOT EXISTS pending_reality_checks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                prediction_id TEXT NOT NULL,
                asset TEXT NOT NULL,
                metric_type TEXT DEFAULT 'price',
                predicted_value REAL,
                predicted_direction TEXT,
                confidence REAL DEFAULT 0.5,
                created_at TEXT NOT NULL,
                check_after TEXT NOT NULL,
                status TEXT DEFAULT 'pending'
            );
            CREATE INDEX IF NOT EXISTS idx_pending_status ON pending_reality_checks(status);
            CREATE INDEX IF NOT EXISTS idx_pending_check ON pending_reality_checks(check_after);
        """)
        self.db.commit()
        logger.info("ObserverV2 tables initialized")

    # ------------------------------------------------------------------
    # Trace lifecycle (like OpenTelemetry)
    # ------------------------------------------------------------------

    def start_trace(self, user_id: str, message: str) -> str:
        """
        Begin a new trace. Returns trace_id (UUID).
        A trace represents one complete user request through the system.
        """
        trace_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        preview = message[:200] if message else ""

        self.db.execute(
            """INSERT INTO observer_traces
               (trace_id, timestamp, user_id, message_preview)
               VALUES (?, ?, ?, ?)""",
            (trace_id, now, user_id, preview),
        )
        self.db.commit()
        logger.debug("Trace started: %s (user=%s)", trace_id[:8], user_id)
        return trace_id

    def start_span(
        self,
        trace_id: str,
        operation_name: str,
        parent_span_id: Optional[str] = None,
    ) -> str:
        """
        Begin a span within a trace. Returns span_id (UUID).
        A span represents one operation (routing, LLM call, personality, etc.).
        """
        span_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()

        self.db.execute(
            """INSERT INTO observer_spans
               (trace_id, span_id, parent_span_id, operation_name, start_time)
               VALUES (?, ?, ?, ?, ?)""",
            (trace_id, span_id, parent_span_id, operation_name, now),
        )
        self.db.commit()
        logger.debug("Span started: %s/%s (%s)", trace_id[:8], span_id[:8], operation_name)
        return span_id

    def end_span(
        self,
        span_id: str,
        status: str = "ok",
        attributes: Optional[Dict[str, Any]] = None,
    ) -> None:
        """
        End a span. Records duration and final status.
        status: 'ok' or 'error'
        attributes: key-value metadata (e.g., model_name, token_count, etc.)
        """
        now = datetime.now(timezone.utc).isoformat()
        attrs_json = json.dumps(attributes or {}, default=str)

        # Get start_time to compute duration
        row = self.db.execute(
            "SELECT start_time FROM observer_spans WHERE span_id = ?",
            (span_id,),
        ).fetchone()

        duration_ms = 0.0
        if row and row["start_time"]:
            try:
                start_dt = datetime.fromisoformat(row["start_time"])
                end_dt = datetime.fromisoformat(now)
                duration_ms = (end_dt - start_dt).total_seconds() * 1000
            except Exception:
                pass

        self.db.execute(
            """UPDATE observer_spans
               SET end_time = ?, duration_ms = ?, status = ?, attributes = ?
               WHERE span_id = ?""",
            (now, duration_ms, status, attrs_json, span_id),
        )
        self.db.commit()
        logger.debug("Span ended: %s (%s, %.0fms)", span_id[:8], status, duration_ms)

    def add_span_event(self, span_id: str, event_name: str, data: Optional[Dict[str, Any]] = None) -> None:
        """Add a timestamped event to a span (like OpenTelemetry span events)."""
        now = datetime.now(timezone.utc).isoformat()
        event = {"name": event_name, "timestamp": now, "data": data or {}}

        row = self.db.execute(
            "SELECT events FROM observer_spans WHERE span_id = ?",
            (span_id,),
        ).fetchone()

        if row:
            try:
                events = json.loads(row["events"] or "[]")
            except (json.JSONDecodeError, TypeError):
                events = []
            events.append(event)
            self.db.execute(
                "UPDATE observer_spans SET events = ? WHERE span_id = ?",
                (json.dumps(events, default=str), span_id),
            )
            self.db.commit()

    def end_trace(
        self,
        trace_id: str,
        response_source: Optional[str] = None,
        atlas_score: Optional[float] = None,
        category: Optional[str] = None,
    ) -> None:
        """
        Finalize a trace. Computes total spans and duration.
        """
        # Count spans and total duration
        row = self.db.execute(
            """SELECT COUNT(*) as cnt, COALESCE(SUM(duration_ms), 0) as total_ms
               FROM observer_spans WHERE trace_id = ?""",
            (trace_id,),
        ).fetchone()

        total_spans = row["cnt"] if row else 0
        total_duration = row["total_ms"] if row else 0.0

        self.db.execute(
            """UPDATE observer_traces
               SET total_spans = ?, total_duration_ms = ?,
                   response_source = ?, atlas_score = ?, category = ?
               WHERE trace_id = ?""",
            (total_spans, total_duration, response_source, atlas_score, category, trace_id),
        )
        self.db.commit()
        logger.debug(
            "Trace ended: %s (spans=%d, duration=%.0fms, source=%s)",
            trace_id[:8], total_spans, total_duration, response_source,
        )

    # ------------------------------------------------------------------
    # Reality Checks
    # ------------------------------------------------------------------

    def record_reality_check(
        self,
        prediction_id: str,
        predicted: float,
        actual: float,
        asset: str,
        metric_type: str = "price",
    ) -> Dict[str, Any]:
        """
        Compare a prediction to reality. Records the check and returns results.
        metric_type: price, direction, regime, score
        """
        now = datetime.now(timezone.utc).isoformat()

        if actual != 0:
            error_pct = abs((predicted - actual) / actual) * 100.0
        elif predicted != 0:
            error_pct = 100.0
        else:
            error_pct = 0.0

        self.db.execute(
            """INSERT INTO reality_checks
               (timestamp, prediction_id, predicted_value, actual_value,
                error_pct, asset, metric_type, check_time)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (now, prediction_id, predicted, actual, error_pct, asset, metric_type, now),
        )
        self.db.commit()

        result = {
            "prediction_id": prediction_id,
            "predicted": predicted,
            "actual": actual,
            "error_pct": round(error_pct, 4),
            "asset": asset,
            "metric_type": metric_type,
            "timestamp": now,
        }
        logger.info(
            "Reality check: %s %s predicted=%.2f actual=%.2f error=%.2f%%",
            asset, metric_type, predicted, actual, error_pct,
        )
        return result

    def schedule_reality_check(
        self,
        prediction_id: str,
        asset: str,
        metric_type: str,
        predicted_value: float,
        predicted_direction: Optional[str] = None,
        confidence: float = 0.5,
        check_after_hours: int = 24,
    ) -> int:
        """Schedule a reality check for the future (processed by cron)."""
        now = datetime.now(timezone.utc)
        check_after = (now + timedelta(hours=check_after_hours)).isoformat()

        cur = self.db.execute(
            """INSERT INTO pending_reality_checks
               (prediction_id, asset, metric_type, predicted_value,
                predicted_direction, confidence, created_at, check_after, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')""",
            (prediction_id, asset, metric_type, predicted_value,
             predicted_direction, confidence, now.isoformat(), check_after),
        )
        self.db.commit()
        logger.info(
            "Scheduled reality check: %s %s in %dh (id=%d)",
            asset, metric_type, check_after_hours, cur.lastrowid,
        )
        return cur.lastrowid

    # ------------------------------------------------------------------
    # Query: Traces
    # ------------------------------------------------------------------

    def get_trace(self, trace_id: str) -> Optional[Dict[str, Any]]:
        """Full trace with all spans, like Jaeger trace view."""
        trace_row = self.db.execute(
            "SELECT * FROM observer_traces WHERE trace_id = ?",
            (trace_id,),
        ).fetchone()

        if not trace_row:
            return None

        spans = self.db.execute(
            "SELECT * FROM observer_spans WHERE trace_id = ? ORDER BY start_time ASC",
            (trace_id,),
        ).fetchall()

        trace = dict(trace_row)
        trace["spans"] = []
        for s in spans:
            span = dict(s)
            # Parse JSON fields
            try:
                span["attributes"] = json.loads(span.get("attributes") or "{}")
            except (json.JSONDecodeError, TypeError):
                span["attributes"] = {}
            try:
                span["events"] = json.loads(span.get("events") or "[]")
            except (json.JSONDecodeError, TypeError):
                span["events"] = []
            trace["spans"].append(span)

        return trace

    def get_recent_traces(self, n: int = 50) -> List[Dict[str, Any]]:
        """Recent traces for dashboard display."""
        rows = self.db.execute(
            "SELECT * FROM observer_traces ORDER BY timestamp DESC LIMIT ?",
            (n,),
        ).fetchall()
        return [dict(r) for r in rows]

    # ------------------------------------------------------------------
    # Query: Span Analytics
    # ------------------------------------------------------------------

    def get_span_analytics(self, operation_name: str, days: int = 7) -> Dict[str, Any]:
        """
        Analytics for a specific operation: avg duration, error rate, p95 latency.
        Like Datadog APM for a single endpoint.
        """
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()

        rows = self.db.execute(
            """SELECT duration_ms, status
               FROM observer_spans
               WHERE operation_name = ? AND start_time >= ? AND duration_ms IS NOT NULL
               ORDER BY duration_ms ASC""",
            (operation_name, cutoff),
        ).fetchall()

        if not rows:
            return {
                "operation_name": operation_name,
                "days": days,
                "total_calls": 0,
                "avg_duration_ms": 0,
                "p50_ms": 0,
                "p95_ms": 0,
                "p99_ms": 0,
                "error_rate": 0,
                "error_count": 0,
            }

        durations = [r["duration_ms"] for r in rows if r["duration_ms"] is not None]
        errors = sum(1 for r in rows if r["status"] == "error")
        total = len(rows)

        if not durations:
            durations = [0]

        avg_d = sum(durations) / len(durations)
        p50_idx = int(len(durations) * 0.50)
        p95_idx = min(int(len(durations) * 0.95), len(durations) - 1)
        p99_idx = min(int(len(durations) * 0.99), len(durations) - 1)

        return {
            "operation_name": operation_name,
            "days": days,
            "total_calls": total,
            "avg_duration_ms": round(avg_d, 1),
            "p50_ms": round(durations[p50_idx], 1),
            "p95_ms": round(durations[p95_idx], 1),
            "p99_ms": round(durations[p99_idx], 1),
            "error_rate": round(errors / total * 100, 2) if total > 0 else 0,
            "error_count": errors,
        }

    # ------------------------------------------------------------------
    # Query: Reality Accuracy
    # ------------------------------------------------------------------

    def get_reality_accuracy(self, days: int = 30) -> Dict[str, Any]:
        """How accurate are Atlas predictions over the last N days?"""
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()

        rows = self.db.execute(
            """SELECT asset, metric_type, error_pct, predicted_value, actual_value
               FROM reality_checks WHERE timestamp >= ?
               ORDER BY timestamp DESC""",
            (cutoff,),
        ).fetchall()

        if not rows:
            return {
                "days": days,
                "total_checks": 0,
                "avg_error_pct": 0,
                "by_asset": {},
                "by_metric": {},
            }

        total = len(rows)
        avg_error = sum(r["error_pct"] for r in rows) / total

        # Group by asset
        by_asset: Dict[str, List[float]] = {}
        for r in rows:
            asset = r["asset"] or "unknown"
            by_asset.setdefault(asset, []).append(r["error_pct"])

        asset_stats = {}
        for asset, errors in by_asset.items():
            n = len(errors)
            asset_stats[asset] = {
                "checks": n,
                "avg_error_pct": round(sum(errors) / n, 2),
                "max_error_pct": round(max(errors), 2),
                "min_error_pct": round(min(errors), 2),
            }

        # Group by metric_type
        by_metric: Dict[str, List[float]] = {}
        for r in rows:
            mt = r["metric_type"] or "unknown"
            by_metric.setdefault(mt, []).append(r["error_pct"])

        metric_stats = {}
        for mt, errors in by_metric.items():
            n = len(errors)
            # For direction checks, <50% error means correct direction
            correct = sum(1 for e in errors if e < 50) if mt == "direction" else sum(1 for e in errors if e < 5)
            metric_stats[mt] = {
                "checks": n,
                "avg_error_pct": round(sum(errors) / n, 2),
                "accuracy_pct": round(correct / n * 100, 1) if n > 0 else 0,
            }

        return {
            "days": days,
            "total_checks": total,
            "avg_error_pct": round(avg_error, 2),
            "by_asset": asset_stats,
            "by_metric": metric_stats,
        }

    # ------------------------------------------------------------------
    # Query: Confidence Calibration
    # ------------------------------------------------------------------

    def update_confidence_calibration(self) -> None:
        """
        Rebuild confidence calibration from pending_reality_checks that are resolved.
        Bucket by 10% intervals: 0-10, 10-20, ..., 90-100.
        """
        now = datetime.now(timezone.utc).isoformat()
        buckets = [
            "0-10", "10-20", "20-30", "30-40", "40-50",
            "50-60", "60-70", "70-80", "80-90", "90-100",
        ]

        # Get all resolved checks that have confidence
        rows = self.db.execute(
            """SELECT confidence, predicted_direction, predicted_value, asset
               FROM pending_reality_checks
               WHERE status = 'resolved' AND confidence IS NOT NULL"""
        ).fetchall()

        # Get matching reality checks
        bucket_data: Dict[str, Dict[str, int]] = {
            b: {"total": 0, "correct": 0} for b in buckets
        }

        for r in rows:
            conf = r["confidence"]
            if conf is None:
                continue
            conf_pct = conf * 100 if conf <= 1.0 else conf

            # Find bucket
            bucket_idx = min(int(conf_pct // 10), 9)
            bucket = buckets[bucket_idx]
            bucket_data[bucket]["total"] += 1

            # Check if this prediction was correct (using reality_checks)
            reality = self.db.execute(
                """SELECT error_pct FROM reality_checks
                   WHERE prediction_id = ? AND asset = ? LIMIT 1""",
                (str(r["predicted_value"]), r["asset"]),
            ).fetchone()

            if reality and reality["error_pct"] < 5:
                bucket_data[bucket]["correct"] += 1

        # Clear old calibration and insert fresh
        self.db.execute("DELETE FROM confidence_calibration")
        for bucket, data in bucket_data.items():
            total = data["total"]
            correct = data["correct"]
            if total > 0:
                actual_accuracy = correct / total
                # Expected accuracy is the midpoint of the bucket
                parts = bucket.split("-")
                expected = (int(parts[0]) + int(parts[1])) / 200.0
                cal_error = abs(actual_accuracy - expected)
            else:
                cal_error = 0.0

            self.db.execute(
                """INSERT INTO confidence_calibration
                   (timestamp, confidence_bucket, total_predictions,
                    correct_predictions, calibration_error)
                   VALUES (?, ?, ?, ?, ?)""",
                (now, bucket, total, correct, round(cal_error, 4)),
            )
        self.db.commit()
        logger.info("Confidence calibration updated")

    def get_confidence_calibration(self) -> Dict[str, Any]:
        """
        Is Atlas well-calibrated?
        50% confidence should be right 50% of the time.
        Returns per-bucket accuracy and overall calibration error.
        """
        rows = self.db.execute(
            """SELECT confidence_bucket, total_predictions,
                      correct_predictions, calibration_error
               FROM confidence_calibration
               ORDER BY confidence_bucket ASC"""
        ).fetchall()

        if not rows:
            return {
                "calibrated": True,
                "overall_calibration_error": 0,
                "buckets": [],
                "message": "No calibration data yet",
            }

        buckets = []
        total_weighted_error = 0
        total_weight = 0

        for r in rows:
            total = r["total_predictions"]
            correct = r["correct_predictions"]
            actual_pct = round(correct / total * 100, 1) if total > 0 else 0

            parts = r["confidence_bucket"].split("-")
            expected_pct = (int(parts[0]) + int(parts[1])) / 2.0

            buckets.append({
                "bucket": r["confidence_bucket"],
                "total": total,
                "correct": correct,
                "actual_accuracy_pct": actual_pct,
                "expected_accuracy_pct": expected_pct,
                "calibration_error": r["calibration_error"],
            })

            if total > 0:
                total_weighted_error += r["calibration_error"] * total
                total_weight += total

        overall_error = round(total_weighted_error / total_weight, 4) if total_weight > 0 else 0

        return {
            "calibrated": overall_error < 0.15,
            "overall_calibration_error": overall_error,
            "buckets": buckets,
            "total_predictions": sum(r["total_predictions"] for r in rows),
        }

    # ------------------------------------------------------------------
    # Query: System Health
    # ------------------------------------------------------------------

    def get_system_health(self, hours: int = 24) -> Dict[str, Any]:
        """
        Overall system health derived from trace data.
        Error rates, slow operations, bottlenecks.
        Like a Datadog service map health check.
        """
        cutoff = (datetime.now(timezone.utc) - timedelta(hours=hours)).isoformat()

        # Trace stats
        trace_stats = self.db.execute(
            """SELECT COUNT(*) as total,
                      AVG(total_duration_ms) as avg_duration,
                      MAX(total_duration_ms) as max_duration,
                      COUNT(CASE WHEN response_source = 'error' THEN 1 END) as errors
               FROM observer_traces WHERE timestamp >= ?""",
            (cutoff,),
        ).fetchone()

        # Span stats by operation
        span_stats = self.db.execute(
            """SELECT operation_name,
                      COUNT(*) as calls,
                      AVG(duration_ms) as avg_ms,
                      MAX(duration_ms) as max_ms,
                      COUNT(CASE WHEN status = 'error' THEN 1 END) as errors
               FROM observer_spans
               WHERE start_time >= ? AND duration_ms IS NOT NULL
               GROUP BY operation_name
               ORDER BY calls DESC""",
            (cutoff,),
        ).fetchall()

        # Response source distribution
        source_dist = self.db.execute(
            """SELECT response_source, COUNT(*) as cnt
               FROM observer_traces
               WHERE timestamp >= ? AND response_source IS NOT NULL
               GROUP BY response_source
               ORDER BY cnt DESC""",
            (cutoff,),
        ).fetchall()

        # Category distribution
        cat_dist = self.db.execute(
            """SELECT category, COUNT(*) as cnt
               FROM observer_traces
               WHERE timestamp >= ? AND category IS NOT NULL
               GROUP BY category
               ORDER BY cnt DESC""",
            (cutoff,),
        ).fetchall()

        total_traces = trace_stats["total"] if trace_stats else 0
        total_errors = trace_stats["errors"] if trace_stats else 0
        error_rate = round(total_errors / total_traces * 100, 2) if total_traces > 0 else 0

        # Find bottlenecks (slowest operations)
        bottlenecks = []
        for s in span_stats:
            if s["avg_ms"] and s["avg_ms"] > 500:  # > 500ms is a bottleneck
                bottlenecks.append({
                    "operation": s["operation_name"],
                    "avg_ms": round(s["avg_ms"], 1),
                    "max_ms": round(s["max_ms"], 1) if s["max_ms"] else 0,
                    "calls": s["calls"],
                })

        return {
            "hours": hours,
            "status": "healthy" if error_rate < 5 else "degraded" if error_rate < 20 else "unhealthy",
            "traces": {
                "total": total_traces,
                "errors": total_errors,
                "error_rate_pct": error_rate,
                "avg_duration_ms": round(trace_stats["avg_duration"] or 0, 1),
                "max_duration_ms": round(trace_stats["max_duration"] or 0, 1),
            },
            "operations": [
                {
                    "name": s["operation_name"],
                    "calls": s["calls"],
                    "avg_ms": round(s["avg_ms"] or 0, 1),
                    "max_ms": round(s["max_ms"] or 0, 1),
                    "error_rate_pct": round(s["errors"] / s["calls"] * 100, 2) if s["calls"] > 0 else 0,
                }
                for s in span_stats
            ],
            "response_sources": {r["response_source"]: r["cnt"] for r in source_dist},
            "categories": {r["category"]: r["cnt"] for r in cat_dist},
            "bottlenecks": bottlenecks,
        }

    # ------------------------------------------------------------------
    # Pending reality checks (for cron)
    # ------------------------------------------------------------------

    def get_pending_checks(self) -> List[Dict[str, Any]]:
        """Get all pending reality checks that are ready to be resolved."""
        now = datetime.now(timezone.utc).isoformat()
        rows = self.db.execute(
            """SELECT * FROM pending_reality_checks
               WHERE status = 'pending' AND check_after <= ?
               ORDER BY check_after ASC""",
            (now,),
        ).fetchall()
        return [dict(r) for r in rows]

    def resolve_pending_check(self, check_id: int, actual_value: float) -> Dict[str, Any]:
        """Resolve a pending reality check with the actual value."""
        row = self.db.execute(
            "SELECT * FROM pending_reality_checks WHERE id = ?",
            (check_id,),
        ).fetchone()

        if not row:
            return {"error": f"Check {check_id} not found"}

        # Record the reality check
        result = self.record_reality_check(
            prediction_id=row["prediction_id"],
            predicted=row["predicted_value"],
            actual=actual_value,
            asset=row["asset"],
            metric_type=row["metric_type"],
        )

        # Mark as resolved
        self.db.execute(
            "UPDATE pending_reality_checks SET status = 'resolved' WHERE id = ?",
            (check_id,),
        )
        self.db.commit()

        return result

    # ------------------------------------------------------------------
    # Convenience: record_event (backward compat with old ObserverAtlas)
    # ------------------------------------------------------------------

    def record_event(
        self,
        event_type: str,
        source: str = "system",
        data: Optional[Dict[str, Any]] = None,
    ) -> int:
        """
        Backward-compatible event recording.
        Creates a trace with a single span for the event.
        """
        data = data or {}
        user_id = data.get("user_id", "system")
        message = data.get("message", event_type)

        trace_id = self.start_trace(user_id, str(message)[:200])
        span_id = self.start_span(trace_id, f"event.{event_type}")
        self.end_span(span_id, status="ok", attributes={
            "event_type": event_type,
            "source": source,
            **{k: v for k, v in data.items() if isinstance(v, (str, int, float, bool))},
        })
        self.end_trace(trace_id, response_source=source, category=event_type)

        # Return trace row id
        row = self.db.execute(
            "SELECT id FROM observer_traces WHERE trace_id = ?",
            (trace_id,),
        ).fetchone()
        return row["id"] if row else 0

    # ------------------------------------------------------------------
    # Cleanup
    # ------------------------------------------------------------------

    def close(self):
        if self._conn:
            self._conn.close()
            self._conn = None


# ---------------------------------------------------------------------------
# CLI test
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import os
    logging.basicConfig(level=logging.INFO, format="%(name)s | %(message)s")

    print("=" * 60)
    print("ATLAS OBSERVER V2 — OpenTelemetry-patterned Tracing")
    print("=" * 60)

    db = "/tmp/observer_v2_test.db"
    if os.path.exists(db):
        os.remove(db)

    o = ObserverV2(db_path=db)
    print("\n[OK] ObserverV2 initialized")

    # Test trace lifecycle
    trace_id = o.start_trace("user_001", "What is BTC doing?")
    print(f"[1] Trace started: {trace_id[:8]}...")

    s1 = o.start_span(trace_id, "routing")
    o.end_span(s1, attributes={"category": "market_question"})

    s2 = o.start_span(trace_id, "pipeline_v2")
    o.add_span_event(s2, "data_fetched", {"asset": "BTC", "price": 67500})
    o.end_span(s2, attributes={"asset": "BTC"})

    s3 = o.start_span(trace_id, "llm_generation")
    o.end_span(s3, attributes={"model": "surge-atlas-v2", "tokens": 150})

    s4 = o.start_span(trace_id, "personality")
    o.end_span(s4, attributes={"mood": "calm"})

    o.end_trace(trace_id, response_source="pipeline_v2", atlas_score=78.5, category="market_question")
    print("[2] Trace ended with 4 spans")

    # Test get_trace
    trace = o.get_trace(trace_id)
    print(f"[3] Trace detail: {trace['total_spans']} spans, {trace['total_duration_ms']:.0f}ms")
    for sp in trace["spans"]:
        print(f"    {sp['operation_name']}: {sp['duration_ms']:.0f}ms ({sp['status']})")

    # Test reality check
    result = o.record_reality_check("pred_001", 68000, 67500, "BTC", "price")
    print(f"[4] Reality check: error={result['error_pct']:.2f}%")

    # Test analytics
    analytics = o.get_span_analytics("routing", days=1)
    print(f"[5] Routing analytics: {analytics['total_calls']} calls, avg {analytics['avg_duration_ms']}ms")

    # Test system health
    health = o.get_system_health(hours=1)
    print(f"[6] System health: {health['status']} ({health['traces']['total']} traces)")

    # Test recent traces
    recent = o.get_recent_traces(10)
    print(f"[7] Recent traces: {len(recent)}")

    # Test accuracy
    accuracy = o.get_reality_accuracy(days=1)
    print(f"[8] Reality accuracy: {accuracy['total_checks']} checks, avg error {accuracy['avg_error_pct']}%")

    # Test calibration
    o.update_confidence_calibration()
    cal = o.get_confidence_calibration()
    print(f"[9] Calibration: calibrated={cal['calibrated']}")

    # Test backward compat
    eid = o.record_event("user_action", "copilot", {"message": "test", "user_id": "u1"})
    print(f"[10] Backward-compat record_event: id={eid}")

    o.close()
    print("\n" + "=" * 60)
    print("ObserverV2 operational. Truth is recorded.")
    print("=" * 60)
