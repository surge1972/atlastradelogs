
# ---- KNOWLEDGE GRAPH ENDPOINTS ----

@app.get("/api/atlas/knowledge/entity/{name}", tags=["Knowledge Graph"])
async def kg_get_entity(name: str):
    try:
        from atlas_org.agents.knowledge_graph import KnowledgeGraph
        kg = KnowledgeGraph()
        entity = kg.get_entity(name)
        if not entity:
            return {"error": f"Entity '{name}' not found"}
        return entity
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/knowledge/related/{name}", tags=["Knowledge Graph"])
async def kg_get_related(name: str, rel_type: str = None, depth: int = 1):
    try:
        from atlas_org.agents.knowledge_graph import KnowledgeGraph
        kg = KnowledgeGraph()
        related = kg.get_related(name, rel_type=rel_type, depth=min(depth, 3))
        return {"entity": name, "related": related, "count": len(related)}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/knowledge/path/{entity_a}/{entity_b}", tags=["Knowledge Graph"])
async def kg_find_path(entity_a: str, entity_b: str):
    try:
        from atlas_org.agents.knowledge_graph import KnowledgeGraph
        kg = KnowledgeGraph()
        path = kg.find_entity_path(entity_a, entity_b)
        return {"from": entity_a, "to": entity_b, "path": path, "hops": len(path)}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/knowledge/narrative", tags=["Knowledge Graph"])
async def kg_narrative():
    try:
        from atlas_org.agents.knowledge_graph import KnowledgeGraph
        kg = KnowledgeGraph()
        return kg.get_market_narrative()
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/knowledge/correlations", tags=["Knowledge Graph"])
async def kg_correlations(assets: str = None):
    try:
        from atlas_org.agents.knowledge_graph import KnowledgeGraph
        kg = KnowledgeGraph()
        asset_list = [a.strip() for a in assets.split(",")] if assets else None
        return kg.get_correlation_graph(asset_list)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/knowledge/events", tags=["Knowledge Graph"])
async def kg_events(days: int = 30, event_type: str = None, entity: str = None):
    try:
        from atlas_org.agents.knowledge_graph import KnowledgeGraph
        kg = KnowledgeGraph()
        if entity:
            events = kg.get_entity_events(entity, days=days)
        else:
            events = kg.get_recent_events(days=days, event_type=event_type)
        return {"events": events, "count": len(events)}
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/knowledge/event", tags=["Knowledge Graph"])
async def kg_record_event(request: Request):
    try:
        from atlas_org.agents.knowledge_graph import KnowledgeGraph
        body = await request.json()
        kg = KnowledgeGraph()
        result = kg.record_event(
            event_type=body.get("event_type", "news"),
            entities=body.get("entities", []),
            impact_score=body.get("impact_score", 0),
            description=body.get("description", ""),
            source=body.get("source", ""),
        )
        return result
    except Exception as e:
        return {"error": str(e)}
