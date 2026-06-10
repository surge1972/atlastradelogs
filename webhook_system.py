"""
ATLAS WEBHOOK SYSTEM
======================
Manages webhook registrations, HMAC-signed delivery, and delivery logging.

Tables:
  webhook_configs — registered webhook endpoints per user
  webhook_log    — delivery attempt history

Supported event types:
  trade.proposed, trade.executed, trade.closed,
  alert.triggered, scanner.signal, strategy.rebalance,
  portfolio.daily_report, risk.veto
"""

import hashlib
import hmac
import json
import logging
import secrets
import sqlite3
import time
import urllib.request
import urllib.error
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

log = logging.getLogger("atlas.webhook_system")

DB_PATH = "/var/www/aitrading/ai-engine/atlas_org/db/atlas.db"

SUPPORTED_EVENTS = [
    "trade.proposed",
    "trade.executed",
    "trade.closed",
    "alert.triggered",
    "scanner.signal",
    "strategy.rebalance",
    "portfolio.daily_report",
    "risk.veto",
]


class WebhookSystem:
    """Webhook registration, delivery, and logging."""

    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        self._init_tables()

    # ------------------------------------------------------------------
    # helpers
    # ------------------------------------------------------------------

    def _conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _now_iso(self) -> str:
        return datetime.now(timezone.utc).isoformat()

    def _init_tables(self) -> None:
        db = self._conn()
        try:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS webhook_configs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id TEXT NOT NULL DEFAULT 'default',
                    name TEXT NOT NULL,
                    url TEXT NOT NULL,
                    events TEXT NOT NULL DEFAULT '[]',
                    secret TEXT,
                    is_active INTEGER DEFAULT 1,
                    created_at TEXT NOT NULL,
                    last_triggered TEXT
                );

                CREATE INDEX IF NOT EXISTS idx_wh_user
                    ON webhook_configs(user_id);

                CREATE TABLE IF NOT EXISTS webhook_log (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    webhook_id INTEGER NOT NULL,
                    timestamp TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    payload TEXT,
                    response_code INTEGER,
                    response_body TEXT,
                    success INTEGER DEFAULT 0,
                    FOREIGN KEY (webhook_id) REFERENCES webhook_configs(id)
                );

                CREATE INDEX IF NOT EXISTS idx_whlog_wh
                    ON webhook_log(webhook_id);

                CREATE INDEX IF NOT EXISTS idx_whlog_ts
                    ON webhook_log(timestamp DESC);
            """)
            db.commit()
        finally:
            db.close()

    # ------------------------------------------------------------------
    # 1. register_webhook
    # ------------------------------------------------------------------

    def register_webhook(
        self,
        user_id: str,
        name: str,
        url: str,
        events: List[str],
        secret: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Register a new webhook endpoint.

        Args:
            user_id: owner of the webhook
            name: human-readable label
            url: POST target URL
            events: list of event types to subscribe to
            secret: optional HMAC-SHA256 signing secret (auto-generated if None)
        """
        # validate events
        invalid = [e for e in events if e not in SUPPORTED_EVENTS]
        if invalid:
            return {"ok": False, "error": f"unsupported events: {invalid}"}

        if not url.startswith(("http://", "https://")):
            return {"ok": False, "error": "url must start with http:// or https://"}

        if secret is None:
            secret = secrets.token_hex(32)

        db = self._conn()
        try:
            cur = db.execute(
                """INSERT INTO webhook_configs
                   (user_id, name, url, events, secret, is_active, created_at)
                   VALUES (?, ?, ?, ?, ?, 1, ?)""",
                (user_id, name, url, json.dumps(events), secret, self._now_iso()),
            )
            db.commit()
            wh_id = cur.lastrowid
            log.info("Webhook %d registered for %s: %s -> %s", wh_id, user_id, name, url)
            return {
                "ok": True,
                "id": wh_id,
                "name": name,
                "url": url,
                "events": events,
                "secret": secret,
            }
        finally:
            db.close()

    # ------------------------------------------------------------------
    # 2. fire_webhook
    # ------------------------------------------------------------------

    def fire_webhook(
        self,
        event_type: str,
        payload: Dict[str, Any],
        user_id: str = "default",
    ) -> Dict[str, Any]:
        """Find matching webhooks and POST the payload.

        Args:
            event_type: one of SUPPORTED_EVENTS
            payload: data to send
            user_id: whose webhooks to fire

        Returns:
            dict with delivery results per webhook
        """
        if event_type not in SUPPORTED_EVENTS:
            return {"ok": False, "error": f"unsupported event: {event_type}"}

        db = self._conn()
        try:
            rows = db.execute(
                "SELECT * FROM webhook_configs WHERE user_id = ? AND is_active = 1",
                (user_id,),
            ).fetchall()
        finally:
            db.close()

        results = []
        for row in rows:
            events = json.loads(row["events"] or "[]")
            if event_type not in events:
                continue

            result = self._deliver(
                webhook_id=row["id"],
                url=row["url"],
                secret=row["secret"],
                event_type=event_type,
                payload=payload,
            )
            results.append(result)

        return {
            "ok": True,
            "event": event_type,
            "deliveries": len(results),
            "results": results,
        }

    def _deliver(
        self,
        webhook_id: int,
        url: str,
        secret: Optional[str],
        event_type: str,
        payload: Dict[str, Any],
    ) -> Dict[str, Any]:
        """POST payload to a single webhook URL with optional HMAC signing."""
        now = self._now_iso()
        body = json.dumps({
            "event": event_type,
            "timestamp": now,
            "data": payload,
        }).encode("utf-8")

        headers = {"Content-Type": "application/json"}
        if secret:
            sig = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
            headers["X-Atlas-Signature"] = sig

        response_code = 0
        response_body = ""
        success = False

        try:
            req = urllib.request.Request(url, data=body, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=10) as resp:
                response_code = resp.status
                response_body = resp.read().decode("utf-8", errors="replace")[:2000]
                success = 200 <= response_code < 300
        except urllib.error.HTTPError as e:
            response_code = e.code
            try:
                response_body = e.read().decode("utf-8", errors="replace")[:2000]
            except Exception:
                response_body = str(e)
        except Exception as e:
            response_body = str(e)[:2000]

        # Log delivery
        db = self._conn()
        try:
            db.execute(
                """INSERT INTO webhook_log
                   (webhook_id, timestamp, event_type, payload, response_code,
                    response_body, success)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (webhook_id, now, event_type, body.decode("utf-8"),
                 response_code, response_body, 1 if success else 0),
            )
            db.execute(
                "UPDATE webhook_configs SET last_triggered = ? WHERE id = ?",
                (now, webhook_id),
            )
            db.commit()
        finally:
            db.close()

        log.info(
            "Webhook %d delivery: %s -> %s [%d] %s",
            webhook_id, event_type, url, response_code,
            "OK" if success else "FAIL",
        )

        return {
            "webhook_id": webhook_id,
            "url": url,
            "status": response_code,
            "success": success,
        }

    # ------------------------------------------------------------------
    # 3. get_webhooks
    # ------------------------------------------------------------------

    def get_webhooks(self, user_id: str = "default") -> Dict[str, Any]:
        """List all webhooks for a user."""
        db = self._conn()
        try:
            rows = db.execute(
                """SELECT id, name, url, events, is_active, created_at, last_triggered
                   FROM webhook_configs
                   WHERE user_id = ?
                   ORDER BY created_at DESC""",
                (user_id,),
            ).fetchall()

            items = []
            for r in rows:
                items.append({
                    "id": r["id"],
                    "name": r["name"],
                    "url": r["url"],
                    "events": json.loads(r["events"] or "[]"),
                    "is_active": bool(r["is_active"]),
                    "created_at": r["created_at"],
                    "last_triggered": r["last_triggered"],
                })

            return {"ok": True, "count": len(items), "webhooks": items}
        finally:
            db.close()

    # ------------------------------------------------------------------
    # 4. delete_webhook
    # ------------------------------------------------------------------

    def delete_webhook(self, webhook_id: int) -> Dict[str, Any]:
        """Remove a webhook configuration."""
        db = self._conn()
        try:
            affected = db.execute(
                "DELETE FROM webhook_configs WHERE id = ?", (webhook_id,)
            ).rowcount
            db.commit()
            if affected == 0:
                return {"ok": False, "error": "not_found"}
            log.info("Webhook %d deleted", webhook_id)
            return {"ok": True, "deleted": webhook_id}
        finally:
            db.close()

    # ------------------------------------------------------------------
    # 5. get_webhook_log
    # ------------------------------------------------------------------

    def get_webhook_log(
        self, webhook_id: int, limit: int = 50
    ) -> Dict[str, Any]:
        """Return delivery history for a webhook."""
        db = self._conn()
        try:
            rows = db.execute(
                """SELECT id, timestamp, event_type, response_code, success
                   FROM webhook_log
                   WHERE webhook_id = ?
                   ORDER BY timestamp DESC
                   LIMIT ?""",
                (webhook_id, limit),
            ).fetchall()

            items = []
            for r in rows:
                items.append({
                    "id": r["id"],
                    "timestamp": r["timestamp"],
                    "event_type": r["event_type"],
                    "response_code": r["response_code"],
                    "success": bool(r["success"]),
                })

            return {"ok": True, "count": len(items), "log": items}
        finally:
            db.close()

    # ------------------------------------------------------------------
    # 6. retry_failed
    # ------------------------------------------------------------------

    def retry_failed(self, webhook_id: int) -> Dict[str, Any]:
        """Retry the last failed delivery for a webhook."""
        db = self._conn()
        try:
            # get last failed log entry
            failed = db.execute(
                """SELECT wl.*, wc.url, wc.secret
                   FROM webhook_log wl
                   JOIN webhook_configs wc ON wc.id = wl.webhook_id
                   WHERE wl.webhook_id = ? AND wl.success = 0
                   ORDER BY wl.timestamp DESC
                   LIMIT 1""",
                (webhook_id,),
            ).fetchone()

            if not failed:
                return {"ok": False, "error": "no_failed_delivery"}

            payload = json.loads(failed["payload"]) if failed["payload"] else {}
            event_type = failed["event_type"]
            url = failed["url"]
            secret = failed["secret"]
        finally:
            db.close()

        # The stored payload is already the full envelope
        # Re-deliver using the original event data
        data = payload.get("data", payload)
        result = self._deliver(
            webhook_id=webhook_id,
            url=url,
            secret=secret,
            event_type=event_type,
            payload=data,
        )

        return {"ok": True, "retry": result}
