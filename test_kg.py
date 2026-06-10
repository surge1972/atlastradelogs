#!/usr/bin/env python3
from atlas_org.agents.knowledge_graph import KnowledgeGraph
kg = KnowledgeGraph()
entities = kg.search_entities("%")
print(f"Entities: {len(entities)}")
btc = kg.get_entity("BTC")
if btc:
    print(f"BTC relationships: {btc['relationship_count']}")
related = kg.get_related("ETH", depth=1)
print(f"ETH related: {len(related)}")
path = kg.find_entity_path("LINK", "SOL")
print(f"LINK->SOL path: {len(path)} hops")
narrative = kg.get_market_narrative()
print(f"Narrative events: {narrative['event_count']}")
corr = kg.get_correlation_graph()
print(f"Correlations: {corr['edge_count']} edges")
events = kg.get_entity_events("BTC", days=365)
print(f"BTC events: {len(events)}")
print("KnowledgeGraph OK")
