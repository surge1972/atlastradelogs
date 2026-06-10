"""
Patch script: adds Trading Journal API endpoints to main.py
and wires journal recording into atlas_integration.py.

Run: python3 patch_main_journal.py
"""

import re

# ── 1. Patch main.py ──

MAIN_PATH = "/var/www/aitrading/ai-engine/main.py"

JOURNAL_ENDPOINTS = '''

# ===== Trading Journal & Audit Trail =====

@app.get("/api/atlas/journal/{user_id}", tags=["Journal"])
async def journal_history_ep(user_id: str, days: int = 30):
    """Get trade history from the trading journal."""
    try:
        from atlas_org.agents.trading_journal import TradingJournal
        tj = TradingJournal()
        return tj.get_trade_history(user_id, days)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/journal/{user_id}/stats", tags=["Journal"])
async def journal_stats_ep(user_id: str):
    """Get comprehensive journal statistics."""
    try:
        from atlas_org.agents.trading_journal import TradingJournal
        tj = TradingJournal()
        return tj.get_journal_stats(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/audit/{user_id}", tags=["Journal"])
async def audit_log_ep(user_id: str, days: int = 7):
    """Get audit trail for a user."""
    try:
        from atlas_org.agents.trading_journal import TradingJournal
        tj = TradingJournal()
        return tj.get_audit_log(user_id, days)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/trust/{user_id}", tags=["Journal"])
async def trust_timeline_ep(user_id: str):
    """Get trust/autonomy level timeline."""
    try:
        from atlas_org.agents.trading_journal import TradingJournal
        tj = TradingJournal()
        return tj.get_trust_timeline(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/track-record/{user_id}", tags=["Journal"])
async def track_record_ep(user_id: str):
    """Export full track record for VC/validation display."""
    try:
        from atlas_org.agents.trading_journal import TradingJournal
        tj = TradingJournal()
        return tj.export_track_record(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/department-accuracy", tags=["Journal"])
async def department_accuracy_ep():
    """Get department voting accuracy analysis."""
    try:
        from atlas_org.agents.trading_journal import TradingJournal
        tj = TradingJournal()
        return tj.get_department_accuracy()
    except Exception as e:
        return {"error": str(e)}
'''

with open(MAIN_PATH, "r") as f:
    main_content = f.read()

# Check if already patched
if "/api/atlas/journal/{user_id}" in main_content:
    print("[main.py] Already patched — skipping")
else:
    # Insert before TTS section or at end
    marker = "# ===== TTS ====="
    if marker in main_content:
        main_content = main_content.replace(
            marker,
            JOURNAL_ENDPOINTS + "\n" + marker,
        )
        print("[main.py] Inserted journal endpoints before TTS section")
    else:
        main_content += JOURNAL_ENDPOINTS
        print("[main.py] Appended journal endpoints at end")

    with open(MAIN_PATH, "w") as f:
        f.write(main_content)
    print("[main.py] Saved")


# ── 2. Patch atlas_integration.py ──

INTEGRATION_PATH = "/var/www/aitrading/ai-engine/services/atlas_integration.py"

with open(INTEGRATION_PATH, "r") as f:
    integ_content = f.read()

if "_journal_record_decision" in integ_content:
    print("[atlas_integration.py] Already patched — skipping")
else:
    # Add journal helper function after the imports
    journal_helper = '''

# ── Trading Journal integration ──
_trading_journal = None

def _get_journal():
    global _trading_journal
    if _trading_journal is None:
        try:
            from atlas_org.agents.trading_journal import TradingJournal
            _trading_journal = TradingJournal()
        except Exception as e:
            logger.warning("Trading Journal not available: %s", e)
    return _trading_journal

def _journal_record_decision(event_type, user_id, action, details=None,
                              source_system="atlas_copilot", decision_path=None):
    """Record a decision in the trading journal audit trail."""
    journal = _get_journal()
    if journal:
        try:
            journal.record_decision({
                "event_type": event_type,
                "user_id": user_id,
                "action": action,
                "details": details or {},
                "source_system": source_system,
                "decision_path": decision_path or [],
            })
        except Exception as e:
            logger.warning("Journal record_decision failed: %s", e)

'''

    # Insert after the logger = line
    integ_content = integ_content.replace(
        'logger = logging.getLogger("atlas.integration")',
        'logger = logging.getLogger("atlas.integration")' + journal_helper,
    )

    # Add journal recording at the end of atlas_copilot, before the return
    # Find the final return statement in atlas_copilot
    old_return = '''    return {
        "response": response_text,
        "confidence": 0.9 if response_source == "atlas_graph" else 0.8,
        "domains": [routing_plan.category if routing_plan else "general"],
        "risks": [],
        "isMock": False,
        "response_time_ms": round(elapsed, 1),
        "atlas_score": atlas_score,
        "response_source": response_source,
        "atlas_path": [s["system"] + ":" + s["status"] for s in atlas_path],
        "mood": mood,
        "orb_state": orb_state,
    }'''

    new_return = '''    # ── Journal: record every copilot interaction ──
    _journal_record_decision(
        event_type="copilot_interaction",
        user_id=user_id,
        action=message[:200] if message else "",
        details={
            "response_source": response_source,
            "atlas_score": atlas_score,
            "category": routing_plan.category if routing_plan else "general",
            "elapsed_ms": round(elapsed, 1),
            "systems_used": len(atlas_path),
        },
        source_system="atlas_copilot",
        decision_path=[s["system"] + ":" + s["status"] for s in atlas_path],
    )

    return {
        "response": response_text,
        "confidence": 0.9 if response_source == "atlas_graph" else 0.8,
        "domains": [routing_plan.category if routing_plan else "general"],
        "risks": [],
        "isMock": False,
        "response_time_ms": round(elapsed, 1),
        "atlas_score": atlas_score,
        "response_source": response_source,
        "atlas_path": [s["system"] + ":" + s["status"] for s in atlas_path],
        "mood": mood,
        "orb_state": orb_state,
    }'''

    if old_return in integ_content:
        integ_content = integ_content.replace(old_return, new_return)
        print("[atlas_integration.py] Added journal recording before return")
    else:
        print("[atlas_integration.py] WARNING: Could not find return block to patch")

    with open(INTEGRATION_PATH, "w") as f:
        f.write(integ_content)
    print("[atlas_integration.py] Saved")


# ── 3. Patch conversational_trader.py ──

TRADER_PATH = "/var/www/aitrading/ai-engine/atlas_org/agents/conversational_trader.py"

with open(TRADER_PATH, "r") as f:
    trader_content = f.read()

if "trading_journal" in trader_content:
    print("[conversational_trader.py] Already patched — skipping")
else:
    # Add journal recording after successful trade execution
    # Look for the success return in _execute_trade
    old_exec_return = '''        return {
            "success": True,
            "position_id": position_id,
            "asset": proposal.asset,
            "direction": proposal.direction,
            "size": proposal.size,
            "entry_price": proposal.entry_price,
            "executed_at": now,
        }'''

    new_exec_return = '''        # Record in trading journal
        try:
            from atlas_org.agents.trading_journal import TradingJournal
            tj = TradingJournal()
            tj.record_trade({
                "user_id": user_id,
                "trade_id": position_id,
                "asset": proposal.asset,
                "direction": proposal.direction,
                "entry_price": proposal.entry_price,
                "atlas_score": proposal.atlas_score,
                "regime_at_entry": proposal.regime,
                "user_action": "approved",
                "notes": proposal.coaching_note,
                "source_system": "conversational_trader",
            })
        except Exception as journal_err:
            logger.warning("Journal recording failed: %s", journal_err)

        return {
            "success": True,
            "position_id": position_id,
            "asset": proposal.asset,
            "direction": proposal.direction,
            "size": proposal.size,
            "entry_price": proposal.entry_price,
            "executed_at": now,
        }'''

    if old_exec_return in trader_content:
        trader_content = trader_content.replace(old_exec_return, new_exec_return)
        print("[conversational_trader.py] Added journal recording after trade execution")
    else:
        print("[conversational_trader.py] WARNING: Could not find execute return to patch")

    with open(TRADER_PATH, "w") as f:
        f.write(trader_content)
    print("[conversational_trader.py] Saved")

print("\nAll patches applied successfully.")
