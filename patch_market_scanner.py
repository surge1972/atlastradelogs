"""Patch market_scanner.py: fire scanner.signal webhook for high-strength signals."""

FILE = "/var/www/aitrading/ai-engine/atlas_org/agents/market_scanner.py"

# Insert after signals are stored, before the return
OLD = '''        log.info("Scan complete: %d signals detected across %d assets",
                 len(signals), len(_TICKER_CSV))
        return signals'''

NEW = '''        log.info("Scan complete: %d signals detected across %d assets",
                 len(signals), len(_TICKER_CSV))

        # Fire webhooks for high-strength signals (strength > 80)
        try:
            strong_signals = [s for s in signals if s.get("signal_strength", 0) > 80]
            if strong_signals:
                from atlas_org.agents.webhook_system import WebhookSystem
                _wh = WebhookSystem()
                for sig in strong_signals:
                    _wh.fire_webhook("scanner.signal", {
                        "asset": sig.get("asset"),
                        "signal_type": sig.get("signal_type"),
                        "signal_strength": sig.get("signal_strength"),
                        "direction": sig.get("direction"),
                        "regime": sig.get("regime"),
                    })
        except Exception as _whe:
            log.debug("Webhook fire for scanner signals failed: %s", _whe)

        return signals'''

with open(FILE, "r") as f:
    content = f.read()

if "fire_webhook" in content:
    print("Already patched — webhook firing exists in market_scanner.py")
elif OLD in content:
    content = content.replace(OLD, NEW, 1)
    with open(FILE, "w") as f:
        f.write(content)
    print("Patched market_scanner.py with scanner.signal webhook")
else:
    print("ERROR: Could not find insertion point in market_scanner.py")
