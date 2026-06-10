#!/usr/bin/env python3
"""Test all ObserverV2 methods."""
import sys
sys.path.insert(0, "/var/www/aitrading/ai-engine")

from atlas_org.agents.observer_v2 import ObserverV2
o = ObserverV2()

# Test trace lifecycle
tid = o.start_trace("test_user", "test message")
s1 = o.start_span(tid, "routing")
o.end_span(s1, attributes={"category": "test"})
s2 = o.start_span(tid, "llm")
o.end_span(s2, attributes={"model": "test"})
o.end_trace(tid, response_source="test", atlas_score=80, category="test")
print("Trace lifecycle OK")

trace = o.get_trace(tid)
print(f"get_trace: {trace['total_spans']} spans")

recent = o.get_recent_traces(5)
print(f"get_recent_traces: {len(recent)} traces")

rc = o.record_reality_check("p1", 100, 95, "BTC", "price")
print(f"record_reality_check: error={rc['error_pct']:.2f}%")

analytics = o.get_span_analytics("routing", days=1)
print(f"get_span_analytics: {analytics['total_calls']} calls")

accuracy = o.get_reality_accuracy(days=1)
print(f"get_reality_accuracy: {accuracy['total_checks']} checks")

cal = o.get_confidence_calibration()
print(f"get_confidence_calibration: calibrated={cal['calibrated']}")

health = o.get_system_health(hours=1)
print(f"get_system_health: status={health['status']}")

sid = o.schedule_reality_check("pred_test", "ETH", "price", 2500, check_after_hours=1)
print(f"schedule_reality_check: id={sid}")

pending = o.get_pending_checks()
print(f"get_pending_checks: {len(pending)} pending")

eid = o.record_event("user_action", "copilot", {"message": "test", "user_id": "u1"})
print(f"record_event (compat): id={eid}")

o.close()
print("All ObserverV2 methods OK")
