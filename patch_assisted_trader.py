"""Patch assisted_trader.py: fire trade.proposed webhook after proposal creation."""

FILE = "/var/www/aitrading/ai-engine/atlas_org/agents/assisted_trader.py"

# Insert webhook firing right after the logger.info call for the proposal
OLD = '''        logger.info(
            "Trade proposed: %s %s %s | score=%d | size=$%.0f | id=%s",
            direction, asset, proposal.get("regime", "?"),
            proposal.get("atlas_score", 0),
            proposal.get("size_usd", 0),
            proposal_id,
        )

        return {'''

NEW = '''        logger.info(
            "Trade proposed: %s %s %s | score=%d | size=$%.0f | id=%s",
            direction, asset, proposal.get("regime", "?"),
            proposal.get("atlas_score", 0),
            proposal.get("size_usd", 0),
            proposal_id,
        )

        # Fire webhook for trade proposal
        try:
            from atlas_org.agents.webhook_system import WebhookSystem
            _wh = WebhookSystem()
            _wh.fire_webhook("trade.proposed", {
                "proposal_id": proposal_id,
                "asset": proposal.get("asset", asset),
                "direction": proposal.get("direction", direction),
                "entry_price": proposal.get("entry_price", 0),
                "atlas_score": proposal.get("atlas_score", 0),
                "regime": proposal.get("regime", "unknown"),
                "size_usd": proposal.get("size_usd", 0),
            }, user_id=self.user_id)
        except Exception as _whe:
            logger.debug("Webhook fire failed: %s", _whe)

        return {'''

with open(FILE, "r") as f:
    content = f.read()

if "fire_webhook" in content:
    print("Already patched — webhook firing exists in assisted_trader.py")
elif OLD in content:
    content = content.replace(OLD, NEW, 1)
    with open(FILE, "w") as f:
        f.write(content)
    print("Patched assisted_trader.py with trade.proposed webhook")
else:
    print("ERROR: Could not find insertion point in assisted_trader.py")
