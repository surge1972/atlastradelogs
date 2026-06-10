#!/usr/bin/env python3
"""Patch atlas_pipeline_v2.py to include knowledge graph context in research responses."""
import sys

filepath = "/var/www/aitrading/ai-engine/atlas_org/agents/atlas_pipeline_v2.py"

with open(filepath, "r") as f:
    content = f.read()

# Check if already patched
if "Knowledge Graph Context" in content:
    print("Already patched, skipping.")
    sys.exit(0)

old_text = '''    lines.append("  " + ". ".join(s.capitalize() if i == 0 else s for i, s in enumerate(summary_parts)) + ".")

    return "\\n".join(lines)'''

new_text = '''    lines.append("  " + ". ".join(s.capitalize() if i == 0 else s for i, s in enumerate(summary_parts)) + ".")

    # --- Knowledge Graph Context ---
    try:
        from atlas_org.agents.knowledge_graph import KnowledgeGraph
        kg = KnowledgeGraph()
        ctx = kg.get_entity_context(asset)
        if ctx and ctx.get("entity"):
            lines.append("")
            lines.append("Knowledge Graph Context:")
            # Related entities
            rel_groups = ctx.get("relationship_groups", {})
            for rtype, names in rel_groups.items():
                label = rtype.replace("_", " ").title()
                lines.append(f"  {label}: {', '.join(names[:5])}")
            # Recent events
            recent_events = ctx.get("recent_events", [])
            if recent_events:
                lines.append(f"  Recent Events ({len(recent_events)}):")
                for ev in recent_events[:3]:
                    impact = ev.get("impact_score", 0)
                    sign = "+" if impact > 0 else ""
                    lines.append(f"    [{ev['event_type']}] {ev['description']} (impact: {sign}{impact})")
    except Exception as exc:
        log.debug("Knowledge graph enrichment skipped: %s", exc)

    return "\\n".join(lines)'''

if old_text not in content:
    print("ERROR: Could not find target text to patch. Manual intervention needed.")
    sys.exit(1)

content = content.replace(old_text, new_text)

with open(filepath, "w") as f:
    f.write(content)

print("Patched successfully.")
