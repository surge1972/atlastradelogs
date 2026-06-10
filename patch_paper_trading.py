#!/usr/bin/env python3
"""Patch paper_trading_live.py to add learning loop hook on trade close."""

path = "/var/www/aitrading/ai-engine/atlas_org/agents/paper_trading_live.py"

with open(path, "r") as f:
    content = f.read()

if "learning_loop" in content:
    print("SKIP: paper_trading_live.py already has learning loop hook")
    exit(0)

# 1. Add import block after the observer import block
import_block = '''
try:
    from atlas_org.agents.learning_loop import LearningLoop
    _HAS_LEARNING = True
except ImportError:
    try:
        from learning_loop import LearningLoop
        _HAS_LEARNING = True
    except ImportError:
        _HAS_LEARNING = False
        log.warning("LearningLoop not available — learning disabled")
'''

# Find the end of the observer import block
marker = '_HAS_OBSERVER = False\n        log.warning("Observer not available'
if marker in content:
    idx = content.index(marker)
    # Find end of that line
    end = content.index("\n", idx + len(marker))
    content = content[:end + 1] + import_block + content[end + 1:]
else:
    # Fallback: insert before Constants section
    const_marker = "# ---------------------------------------------------------------------------\n# Constants"
    if const_marker in content:
        idx = content.index(const_marker)
        content = content[:idx] + import_block + "\n" + content[idx:]

# 2. Add _record_learning_outcome method before _record_observer_event
hook_method = '''
    def _record_learning_outcome(self, position_data, pnl_pct):
        """Record trade outcome in the learning loop. Never raises."""
        if not _HAS_LEARNING:
            return
        try:
            ll = LearningLoop()
            asset = position_data.get("asset", "UNKNOWN")
            direction = position_data.get("direction", "long")
            confidence = position_data.get("atlas_score", 50)
            regime = position_data.get("regime", "")

            pid = ll.record_prediction(
                asset=asset,
                direction=direction,
                confidence=float(confidence) if confidence else 50.0,
                strategy="paper_trade",
                regime=regime or "",
            )
            result = ll.record_outcome(pid, pnl_pct)

            severity = result.get("severity", "minor")
            if severity == "critical":
                log.warning("CRITICAL LESSON from %s %s: %s",
                           direction, asset,
                           result.get("lesson", {}).get("lesson_text", ""))

            ll.close()
            log.info("Learning loop recorded outcome for %s %s: pnl=%.2f%%, severity=%s",
                    asset, direction, pnl_pct, severity)
        except Exception as e:
            log.debug("Learning loop record failed (non-fatal): %s", e)

'''

obs_method = "    def _record_observer_event"
if obs_method in content:
    idx = content.index(obs_method)
    content = content[:idx] + hook_method + content[idx:]

# 3. Add learning hook call after auto_close observer recording
# Find the for loop that iterates auto_closed results
auto_close_block = "for result in auto_closed:"
if auto_close_block in content:
    idx = content.index(auto_close_block)
    # Find the _record_observer_event call within this block
    obs_call_start = content.index("self._record_observer_event(", idx)
    # Find the closing of that call — look for matching paren
    depth = 0
    i = obs_call_start
    while i < len(content):
        if content[i] == "(":
            depth += 1
        elif content[i] == ")":
            depth -= 1
            if depth == 0:
                break
        i += 1
    # Find end of that statement line
    end_of_call = content.index("\n", i) + 1

    learning_call = '''
                # Record in Learning Loop
                self._record_learning_outcome(
                    position_data={
                        "asset": result.position.asset,
                        "direction": result.position.direction,
                        "atlas_score": result.position.atlas_score,
                    },
                    pnl_pct=result.pnl_pct,
                )
'''
    content = content[:end_of_call] + learning_call + content[end_of_call:]

with open(path, "w") as f:
    f.write(content)

print("OK: paper_trading_live.py patched with learning loop hook")
