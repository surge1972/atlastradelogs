#!/usr/bin/env python3
"""Patch atlas_integration.py to add ObserverV2 tracing (traces + spans)."""

path = "/var/www/aitrading/ai-engine/services/atlas_integration.py"

with open(path, "r") as f:
    content = f.read()

if "_observer_v2" in content:
    print("Already patched")
    import sys; sys.exit(0)

# 1. Add _observer_v2 to the globals section
old_globals = """_personality = None
_llm = None
_pipeline_v2 = False
_initialized = False
_init_errors = []"""

new_globals = """_personality = None
_llm = None
_pipeline_v2 = False
_initialized = False
_init_errors = []
_observer_v2 = None"""

content = content.replace(old_globals, new_globals)

# 2. Add _observer_v2 initialization in _init_systems
old_init_observer = """    # Observer V2
    try:
        from atlas_org.agents.observer_v2 import ObserverAtlas
        _observer = ObserverAtlas()
        logger.info("\u2713 Observer V2 loaded")
    except Exception as e:
        _init_errors.append(f"Observer V2: {e}")
        logger.warning(f"\u2717 Observer V2 failed: {e}")"""

new_init_observer = """    # Observer V2 (legacy ObserverAtlas)
    try:
        from atlas_org.agents.observer_v2 import ObserverAtlas
        _observer = ObserverAtlas()
        logger.info("\u2713 Observer V2 (legacy) loaded")
    except Exception as e:
        _init_errors.append(f"Observer V2 legacy: {e}")
        logger.warning(f"\u2717 Observer V2 legacy failed: {e}")

    # Observer V2 Tracing (new OpenTelemetry-patterned)
    global _observer_v2
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        _observer_v2 = ObserverV2()
        logger.info("\u2713 Observer V2 Tracing loaded")
    except Exception as e:
        _init_errors.append(f"Observer V2 Tracing: {e}")
        logger.warning(f"\u2717 Observer V2 Tracing failed: {e}")"""

content = content.replace(old_init_observer, new_init_observer)

# 3. Add tracing to atlas_copilot function
# Insert trace start right after atlas_path.append
old_start = '''    atlas_path = []  # Track which systems were called (for proof)
    atlas_path.append({"system": "atlas_integration", "time": _now(), "status": "started"})'''

new_start = '''    atlas_path = []  # Track which systems were called (for proof)
    atlas_path.append({"system": "atlas_integration", "time": _now(), "status": "started"})

    # ── Observer V2 Tracing: Start trace ──
    _trace_id = None
    _span_ids = {}
    if _observer_v2:
        try:
            _trace_id = _observer_v2.start_trace(user_id, message)
        except Exception as _te:
            logger.warning("[OBSERVER V2] start_trace failed: %s", _te)'''

content = content.replace(old_start, new_start)

# 4. Add span around routing (Step 3)
old_routing = '''    # ── Step 3: Executive Router classifies and routes ──
    routing_plan = None
    if _executive_router:
        try:'''

new_routing = '''    # ── Step 3: Executive Router classifies and routes ──
    routing_plan = None
    if _observer_v2 and _trace_id:
        try:
            _span_ids["routing"] = _observer_v2.start_span(_trace_id, "routing")
        except Exception:
            pass
    if _executive_router:
        try:'''

content = content.replace(old_routing, new_routing)

# 5. End routing span after routing completes
old_routing_end = '''            logger.info(f"[ROUTER] Category: {routing_plan.category} | Flow: {routing_plan.flow_type} | Departments: {routing_plan.primary_departments}")
        except Exception as e:
            atlas_path.append({"system": "executive_router", "time": _now(), "status": f"error: {e}"})
            logger.warning(f"[ROUTER] Failed: {e}")'''

new_routing_end = '''            logger.info(f"[ROUTER] Category: {routing_plan.category} | Flow: {routing_plan.flow_type} | Departments: {routing_plan.primary_departments}")
            if _observer_v2 and "routing" in _span_ids:
                try:
                    _observer_v2.end_span(_span_ids["routing"], status="ok",
                        attributes={"category": routing_plan.category, "flow_type": routing_plan.flow_type})
                except Exception:
                    pass
        except Exception as e:
            atlas_path.append({"system": "executive_router", "time": _now(), "status": f"error: {e}"})
            logger.warning(f"[ROUTER] Failed: {e}")
            if _observer_v2 and "routing" in _span_ids:
                try:
                    _observer_v2.end_span(_span_ids["routing"], status="error", attributes={"error": str(e)})
                except Exception:
                    pass'''

content = content.replace(old_routing_end, new_routing_end)

# 6. Add span around personality layer (Step 7)
old_personality = '''    # ── Step 7: Personality Layer — rewrite into Atlas voice ──
    orb_state = None
    mood = None
    if _personality and response_text:
        try:'''

new_personality = '''    # ── Step 7: Personality Layer — rewrite into Atlas voice ──
    orb_state = None
    mood = None
    if _observer_v2 and _trace_id:
        try:
            _span_ids["personality"] = _observer_v2.start_span(_trace_id, "personality")
        except Exception:
            pass
    if _personality and response_text:
        try:'''

content = content.replace(old_personality, new_personality)

# 7. End personality span
old_personality_end = '''            logger.info(f"[PERSONALITY] Mood: {mood} | Orb: {orb_state.get('animation') if orb_state else 'none'}")
        except Exception as e:
            atlas_path.append({"system": "personality", "time": _now(), "status": f"error: {e}"})
            logger.warning(f"[PERSONALITY] Rewrite failed: {e}")'''

new_personality_end = '''            logger.info(f"[PERSONALITY] Mood: {mood} | Orb: {orb_state.get('animation') if orb_state else 'none'}")
            if _observer_v2 and "personality" in _span_ids:
                try:
                    _observer_v2.end_span(_span_ids["personality"], status="ok",
                        attributes={"mood": mood or "unknown"})
                except Exception:
                    pass
        except Exception as e:
            atlas_path.append({"system": "personality", "time": _now(), "status": f"error: {e}"})
            logger.warning(f"[PERSONALITY] Rewrite failed: {e}")
            if _observer_v2 and "personality" in _span_ids:
                try:
                    _observer_v2.end_span(_span_ids["personality"], status="error", attributes={"error": str(e)})
                except Exception:
                    pass'''

content = content.replace(old_personality_end, new_personality_end)

# 8. End trace before building response
old_build = '''    # ── Build response ──
    elapsed = (time.time() - start) * 1000'''

new_build = '''    # ── Observer V2 Tracing: End trace ──
    if _observer_v2 and _trace_id:
        try:
            _observer_v2.end_trace(
                _trace_id,
                response_source=response_source,
                atlas_score=atlas_score,
                category=routing_plan.category if routing_plan else "general",
            )
        except Exception as _te:
            logger.warning("[OBSERVER V2] end_trace failed: %s", _te)

    # ── Build response ──
    elapsed = (time.time() - start) * 1000'''

content = content.replace(old_build, new_build)

# 9. Add observer_v2 to get_atlas_status
old_status = '''        "personality": _personality is not None,
        "llm_router": _llm is not None,
        "pipeline_v2": _pipeline_v2,'''

new_status = '''        "personality": _personality is not None,
        "llm_router": _llm is not None,
        "pipeline_v2": _pipeline_v2,
        "observer_v2_tracing": _observer_v2 is not None,'''

content = content.replace(old_status, new_status)

with open(path, "w") as f:
    f.write(content)

print("atlas_integration.py patched with ObserverV2 tracing")
