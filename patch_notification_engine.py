"""Patch script: append send_notification to notification_engine.py"""
import re

FILE = "/var/www/aitrading/ai-engine/atlas_org/agents/notification_engine.py"

ADDITION = '''
    # ------------------------------------------------------------------
    # 9. send_notification (unified dispatch)
    # ------------------------------------------------------------------

    def send_notification(
        self,
        user_id: str,
        title: str,
        body: str,
        channel: str = "webhook",
        priority: str = "normal",
    ) -> Dict[str, Any]:
        """Unified notification dispatch across channels.

        Args:
            user_id: target user
            title: notification title
            body: notification message body
            channel: delivery channel — webhook, websocket, push, email
            priority: low, normal, high, critical

        Returns:
            dict with dispatch results per channel
        """
        results = {}

        # Map priority to urgency for internal notifications
        priority_to_urgency = {
            "low": "info",
            "normal": "info",
            "high": "warning",
            "critical": "critical",
        }
        urgency = priority_to_urgency.get(priority, "info")

        # Map channel to notification type
        notif_type = "trade_proposal"  # default
        for nt in NOTIFICATION_TYPES:
            if nt in title.lower().replace(" ", "_"):
                notif_type = nt
                break

        # Always create an internal notification record
        internal = self.create_notification(
            user_id=user_id,
            type=notif_type,
            title=title,
            message=body,
            urgency=urgency,
            data={"channel": channel, "priority": priority},
        )
        results["internal"] = internal

        # Dispatch to webhook channel
        if channel in ("webhook", "all"):
            try:
                from atlas_org.agents.webhook_system import WebhookSystem
                ws = WebhookSystem(db_path=self.db_path)
                # Determine event type from title/body
                event_type = self._map_to_webhook_event(title)
                wh_result = ws.fire_webhook(
                    event_type=event_type,
                    payload={"title": title, "body": body, "priority": priority},
                    user_id=user_id,
                )
                results["webhook"] = wh_result
            except Exception as e:
                log.warning("Webhook dispatch failed: %s", e)
                results["webhook"] = {"ok": False, "error": str(e)}

        # Dispatch to websocket channel (best-effort)
        if channel in ("websocket", "all"):
            try:
                from atlas_org.agents.websocket_server import broadcast_message
                broadcast_message(json.dumps({
                    "type": "notification",
                    "user_id": user_id,
                    "title": title,
                    "body": body,
                    "priority": priority,
                }))
                results["websocket"] = {"ok": True}
            except Exception as e:
                log.debug("Websocket dispatch skipped: %s", e)
                results["websocket"] = {"ok": False, "error": str(e)}

        # Push and email are future channels — log intent
        if channel in ("push", "email"):
            log.info("Channel '%s' not yet implemented — notification stored internally", channel)
            results[channel] = {"ok": False, "error": "not_implemented"}

        return {"ok": True, "results": results}

    def _map_to_webhook_event(self, title: str) -> str:
        """Map a notification title to a webhook event type."""
        title_lower = title.lower()
        mapping = {
            "propos": "trade.proposed",
            "execut": "trade.executed",
            "closed": "trade.closed",
            "close": "trade.closed",
            "alert": "alert.triggered",
            "scanner": "scanner.signal",
            "signal": "scanner.signal",
            "rebalance": "strategy.rebalance",
            "daily": "portfolio.daily_report",
            "report": "portfolio.daily_report",
            "veto": "risk.veto",
        }
        for keyword, event in mapping.items():
            if keyword in title_lower:
                return event
        return "trade.proposed"  # default
'''

with open(FILE, "r") as f:
    content = f.read()

# Check if already patched
if "send_notification" in content:
    print("Already patched — send_notification exists")
else:
    # Append to the class (before the final newline if any)
    content = content.rstrip() + "\n" + ADDITION + "\n"
    with open(FILE, "w") as f:
        f.write(content)
    print("Patched notification_engine.py with send_notification")
