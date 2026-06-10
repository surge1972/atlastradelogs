"""Patch trading_journal.py: fire portfolio.daily_report webhook at end of sync."""

FILE = "/var/www/aitrading/ai-engine/atlas_org/agents/trading_journal.py"

OLD = '''        return {"synced": synced, "errors": errors}'''

NEW = '''        # Fire webhook for daily portfolio sync report
        try:
            from atlas_org.agents.webhook_system import WebhookSystem
            _wh = WebhookSystem()
            _wh.fire_webhook("portfolio.daily_report", {
                "synced": synced,
                "errors": errors,
                "user_id": user_id,
            }, user_id=user_id)
        except Exception as _whe:
            logger.debug("Webhook fire for daily report failed: %s", _whe)

        return {"synced": synced, "errors": errors}'''

with open(FILE, "r") as f:
    content = f.read()

if "fire_webhook" in content:
    print("Already patched — webhook firing exists in trading_journal.py")
elif OLD in content:
    content = content.replace(OLD, NEW, 1)
    with open(FILE, "w") as f:
        f.write(content)
    print("Patched trading_journal.py with portfolio.daily_report webhook")
else:
    print("ERROR: Could not find insertion point in trading_journal.py")
