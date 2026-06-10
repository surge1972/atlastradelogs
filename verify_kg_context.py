#!/usr/bin/env python3
from atlas_org.agents.knowledge_graph import KnowledgeGraph
kg = KnowledgeGraph()

# Verify get_entity_context (used by pipeline enrichment)
ctx = kg.get_entity_context("BTC")
print(f"Entity context for BTC:")
print(f"  Relationship groups: {list(ctx.get('relationship_groups', {}).keys())}")
print(f"  Related entities: {len(ctx.get('related_entities', []))}")
print(f"  Recent events: {len(ctx.get('recent_events', []))}")

# Verify all API methods work
print(f"\nget_entity('ETH'): {kg.get_entity('ETH')['name']}")
print(f"get_related('SOL'): {len(kg.get_related('SOL'))} related")
print(f"find_entity_path('DOGE','ETH'): {len(kg.find_entity_path('DOGE','ETH'))} hops")
print(f"get_market_narrative(): sentiment={kg.get_market_narrative()['overall_sentiment']}")
print(f"get_correlation_graph(): {kg.get_correlation_graph()['edge_count']} edges")
print(f"get_recent_events(): {len(kg.get_recent_events())} events")
print(f"search_entities('A'): {len(kg.search_entities('A'))} results")

# Test record_event
result = kg.record_event("news", ["BTC"], 10, "Test event", "test")
print(f"record_event: id={result['id']}")

print("\nAll KG methods verified OK")
