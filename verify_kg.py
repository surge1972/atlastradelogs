#!/usr/bin/env python3
from atlas_org.agents.knowledge_graph import KnowledgeGraph
kg = KnowledgeGraph()
print(f"Entities: {len(kg.search_entities('%'))}")
print("KnowledgeGraph OK")
