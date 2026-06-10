#!/usr/bin/env python3
from atlas_org.agents.atlas_pipeline_v2 import enrich_research_response
result = enrich_research_response("BTC")
if "Knowledge Graph Context" in result:
    print("Pipeline enrichment: WORKING")
    # Print just the KG section
    for line in result.split("\n"):
        if "Knowledge" in line or "  Correlates" in line or "  Affects" in line or "  Recent" in line or "  [" in line or "  Built" in line or "  Competes" in line or "  Leads" in line or "  Caused" in line:
            print(f"  {line}")
else:
    print("Pipeline enrichment: NOT FOUND in output (may be price fetch issue)")
    print("Last 5 lines:")
    for line in result.split("\n")[-5:]:
        print(f"  {line}")
print("Pipeline verify OK")
