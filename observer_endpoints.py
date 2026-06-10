

# ===== Observer V2 Endpoints =====

@app.get("/api/atlas/observer/traces", tags=["Observer"])
async def observer_traces(n: int = 50):
    """Recent traces — like Jaeger trace list."""
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        obs = ObserverV2()
        traces = obs.get_recent_traces(n=n)
        obs.close()
        return {"traces": traces, "count": len(traces)}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/observer/trace/{trace_id}", tags=["Observer"])
async def observer_trace_detail(trace_id: str):
    """Full trace with all spans — like Jaeger trace detail."""
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        obs = ObserverV2()
        trace = obs.get_trace(trace_id)
        obs.close()
        if not trace:
            return {"error": f"Trace {trace_id} not found"}
        return trace
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/observer/health", tags=["Observer"])
async def observer_health(hours: int = 24):
    """System health from trace data — error rates, slow operations, bottlenecks."""
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        obs = ObserverV2()
        health = obs.get_system_health(hours=hours)
        obs.close()
        return health
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/observer/accuracy", tags=["Observer"])
async def observer_accuracy(days: int = 30):
    """Prediction accuracy — how good are Atlas predictions?"""
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        obs = ObserverV2()
        accuracy = obs.get_reality_accuracy(days=days)
        obs.close()
        return accuracy
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/observer/calibration", tags=["Observer"])
async def observer_calibration():
    """Confidence calibration — is Atlas well-calibrated?"""
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        obs = ObserverV2()
        cal = obs.get_confidence_calibration()
        obs.close()
        return cal
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/observer/analytics/{operation}", tags=["Observer"])
async def observer_analytics(operation: str, days: int = 7):
    """Span analytics for a specific operation — avg duration, error rate, p95."""
    try:
        from atlas_org.agents.observer_v2 import ObserverV2
        obs = ObserverV2()
        analytics = obs.get_span_analytics(operation, days=days)
        obs.close()
        return analytics
    except Exception as e:
        return {"error": str(e)}
