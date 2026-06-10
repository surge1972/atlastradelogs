"""
ATLAS MARKET KNOWLEDGE GRAPH
================================
Maps relationships between market entities, events, and concepts.

A SQLite-based knowledge graph providing Neo4j-style query patterns
without the infrastructure overhead. Supports:
  - Entity types: asset, exchange, protocol, person, event, concept
  - Relationship types: correlates_with, competes_with, built_on, affects,
    caused_by, leads_to, plus all original personal-graph relationships
  - Market events: price moves, news, regulation, hacks, launches, upgrades
  - Graph traversal: BFS pathfinding, multi-hop related lookups, fuzzy search
  - Market narrative synthesis from recent events and relationships

Tables:
  kg_nodes      — Original typed nodes with JSON properties
  kg_edges      — Original typed directed edges with JSON properties
  kg_entities   — Market entity nodes (asset/exchange/protocol/person/event/concept)
  kg_relationships — Weighted edges between entities
  kg_events     — Timestamped market events with impact scores

"The graph IS the intelligence. Every entity, every relationship, every event
connected. Atlas doesn't just remember — it understands the market topology."
"""

import json
import logging
import sqlite3
from collections import defaultdict, deque
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger("atlas.knowledge_graph")

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

VALID_NODE_TYPES = {
    "user", "trade", "asset", "strategy",
    "outcome", "lesson", "department", "prediction",
}

VALID_RELATIONSHIPS = {
    "executed", "resulted_in", "learned", "predicted", "trades", "holds",
    "recommended", "vetoed", "correlated_with", "prefers", "avoids",
    "monitors", "analyzes", "on_asset",
}

VALID_ENTITY_TYPES = {
    "asset", "exchange", "protocol", "person", "event", "concept",
}

VALID_REL_TYPES = {
    "correlates_with", "competes_with", "built_on", "affects",
    "caused_by", "leads_to",
}

VALID_EVENT_TYPES = {
    "price_move", "news", "regulation", "hack", "launch", "upgrade",
}

# Original schema for personal graph
SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS kg_nodes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    node_type   TEXT NOT NULL,
    node_id     TEXT NOT NULL,
    properties  TEXT NOT NULL DEFAULT '{}',
    created_at  TEXT NOT NULL,
    UNIQUE(node_type, node_id)
);

CREATE TABLE IF NOT EXISTS kg_edges (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    from_type   TEXT NOT NULL,
    from_id     TEXT NOT NULL,
    to_type     TEXT NOT NULL,
    to_id       TEXT NOT NULL,
    relationship TEXT NOT NULL,
    properties  TEXT NOT NULL DEFAULT '{}',
    created_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_kg_edges_from
    ON kg_edges(from_type, from_id);
CREATE INDEX IF NOT EXISTS idx_kg_edges_to
    ON kg_edges(to_type, to_id);
CREATE INDEX IF NOT EXISTS idx_kg_edges_rel
    ON kg_edges(relationship);
CREATE INDEX IF NOT EXISTS idx_kg_nodes_type
    ON kg_nodes(node_type);
"""

# Market knowledge graph schema
MARKET_SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS kg_entities (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_type   TEXT NOT NULL,
    name          TEXT NOT NULL UNIQUE,
    properties    TEXT NOT NULL DEFAULT '{}',
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS kg_relationships (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    source_entity_id    INTEGER NOT NULL,
    target_entity_id    INTEGER NOT NULL,
    relationship_type   TEXT NOT NULL,
    weight              REAL NOT NULL DEFAULT 0.5,
    properties          TEXT NOT NULL DEFAULT '{}',
    created_at          TEXT NOT NULL,
    FOREIGN KEY (source_entity_id) REFERENCES kg_entities(id),
    FOREIGN KEY (target_entity_id) REFERENCES kg_entities(id)
);

CREATE TABLE IF NOT EXISTS kg_events (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp         TEXT NOT NULL,
    event_type        TEXT NOT NULL,
    entities_involved TEXT NOT NULL DEFAULT '[]',
    impact_score      INTEGER NOT NULL DEFAULT 0,
    description       TEXT NOT NULL DEFAULT '',
    source            TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_kg_entities_type ON kg_entities(entity_type);
CREATE INDEX IF NOT EXISTS idx_kg_entities_name ON kg_entities(name);
CREATE INDEX IF NOT EXISTS idx_kg_rel_source ON kg_relationships(source_entity_id);
CREATE INDEX IF NOT EXISTS idx_kg_rel_target ON kg_relationships(target_entity_id);
CREATE INDEX IF NOT EXISTS idx_kg_rel_type ON kg_relationships(relationship_type);
CREATE INDEX IF NOT EXISTS idx_kg_events_ts ON kg_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_kg_events_type ON kg_events(event_type);
"""


# ---------------------------------------------------------------------------
# Return dataclasses
# ---------------------------------------------------------------------------

@dataclass
class GraphNode:
    """A node in the knowledge graph."""
    node_type: str
    node_id: str
    properties: Dict[str, Any] = field(default_factory=dict)
    created_at: str = ""
    connections: List["GraphEdge"] = field(default_factory=list)


@dataclass
class GraphEdge:
    """A directed edge in the knowledge graph."""
    from_type: str
    from_id: str
    to_type: str
    to_id: str
    relationship: str
    properties: Dict[str, Any] = field(default_factory=dict)
    created_at: str = ""


@dataclass
class GraphInsight:
    """A derived insight from graph analysis."""
    category: str
    description: str
    confidence: float
    supporting_data: Dict[str, Any] = field(default_factory=dict)


# ---------------------------------------------------------------------------
# KnowledgeGraph
# ---------------------------------------------------------------------------

class KnowledgeGraph:
    """
    Combined Personal + Market Knowledge Graph for Atlas intelligence.

    Lightweight graph DB using SQLite. Maps relationships between
    users, trades, strategies, outcomes, lessons (personal graph)
    AND market entities, events, and correlations (market graph).
    """

    def __init__(self, db_path: str = "db/atlas.db"):
        self.db_path = db_path
        self._ensure_schema()

    # -- DB helpers ---------------------------------------------------------

    def _get_db(self) -> sqlite3.Connection:
        Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.db_path, timeout=30)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA foreign_keys=ON")
        return conn

    def _ensure_schema(self) -> None:
        conn = self._get_db()
        try:
            conn.executescript(SCHEMA_SQL)
            conn.executescript(MARKET_SCHEMA_SQL)
            conn.commit()
        finally:
            conn.close()

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()

    # ======================================================================
    # ORIGINAL PERSONAL GRAPH METHODS (preserved)
    # ======================================================================

    def add_node(
        self,
        node_type: str,
        node_id: str,
        properties: Optional[Dict[str, Any]] = None,
    ) -> GraphNode:
        """Add a node to the knowledge graph."""
        if node_type not in VALID_NODE_TYPES:
            raise ValueError(
                f"Invalid node_type '{node_type}'. Valid: {VALID_NODE_TYPES}"
            )
        props = properties or {}
        now = self._now()
        conn = self._get_db()
        try:
            conn.execute(
                """
                INSERT INTO kg_nodes (node_type, node_id, properties, created_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(node_type, node_id) DO UPDATE SET
                    properties = ?,
                    created_at = ?
                """,
                (node_type, node_id, json.dumps(props), now,
                 json.dumps(props), now),
            )
            conn.commit()
            logger.info("Added node %s/%s", node_type, node_id)
            return GraphNode(node_type, node_id, props, now)
        finally:
            conn.close()

    def add_edge(
        self,
        from_type: str,
        from_id: str,
        to_type: str,
        to_id: str,
        relationship: str,
        properties: Optional[Dict[str, Any]] = None,
    ) -> GraphEdge:
        """Add a directed edge between two nodes."""
        if relationship not in VALID_RELATIONSHIPS:
            raise ValueError(
                f"Invalid relationship '{relationship}'. Valid: {VALID_RELATIONSHIPS}"
            )
        props = properties or {}
        now = self._now()
        conn = self._get_db()
        try:
            conn.execute(
                """
                INSERT INTO kg_edges
                    (from_type, from_id, to_type, to_id, relationship,
                     properties, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (from_type, from_id, to_type, to_id, relationship,
                 json.dumps(props), now),
            )
            conn.commit()
            logger.info(
                "Added edge %s/%s -[%s]-> %s/%s",
                from_type, from_id, relationship, to_type, to_id,
            )
            return GraphEdge(
                from_type, from_id, to_type, to_id, relationship, props, now
            )
        finally:
            conn.close()

    def get_node(self, node_type: str, node_id: str) -> Optional[GraphNode]:
        """Get a node with all its connections."""
        conn = self._get_db()
        try:
            row = conn.execute(
                "SELECT * FROM kg_nodes WHERE node_type = ? AND node_id = ?",
                (node_type, node_id),
            ).fetchone()
            if not row:
                return None
            node = GraphNode(
                node_type=row["node_type"],
                node_id=row["node_id"],
                properties=json.loads(row["properties"]),
                created_at=row["created_at"],
            )
            edges = conn.execute(
                """
                SELECT * FROM kg_edges
                WHERE (from_type = ? AND from_id = ?)
                   OR (to_type = ? AND to_id = ?)
                """,
                (node_type, node_id, node_type, node_id),
            ).fetchall()
            node.connections = [
                GraphEdge(
                    from_type=e["from_type"],
                    from_id=e["from_id"],
                    to_type=e["to_type"],
                    to_id=e["to_id"],
                    relationship=e["relationship"],
                    properties=json.loads(e["properties"]),
                    created_at=e["created_at"],
                )
                for e in edges
            ]
            return node
        finally:
            conn.close()

    def get_connections(
        self,
        node_type: str,
        node_id: str,
        relationship: Optional[str] = None,
    ) -> List[GraphEdge]:
        """Get all edges connected to a node, optionally filtered by relationship."""
        conn = self._get_db()
        try:
            if relationship:
                rows = conn.execute(
                    """
                    SELECT * FROM kg_edges
                    WHERE ((from_type = ? AND from_id = ?)
                       OR (to_type = ? AND to_id = ?))
                      AND relationship = ?
                    """,
                    (node_type, node_id, node_type, node_id, relationship),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT * FROM kg_edges
                    WHERE (from_type = ? AND from_id = ?)
                       OR (to_type = ? AND to_id = ?)
                    """,
                    (node_type, node_id, node_type, node_id),
                ).fetchall()
            return [
                GraphEdge(
                    from_type=r["from_type"],
                    from_id=r["from_id"],
                    to_type=r["to_type"],
                    to_id=r["to_id"],
                    relationship=r["relationship"],
                    properties=json.loads(r["properties"]),
                    created_at=r["created_at"],
                )
                for r in rows
            ]
        finally:
            conn.close()

    def find_path(
        self,
        from_type: str,
        from_id: str,
        to_type: str,
        to_id: str,
        max_depth: int = 5,
    ) -> List[GraphEdge]:
        """Find a path between two nodes using BFS (original personal graph)."""
        conn = self._get_db()
        try:
            visited = set()
            queue: List[Tuple[str, str, List[GraphEdge]]] = [
                (from_type, from_id, [])
            ]
            while queue:
                cur_type, cur_id, path = queue.pop(0)
                if cur_type == to_type and cur_id == to_id:
                    return path
                if len(path) >= max_depth:
                    continue
                key = (cur_type, cur_id)
                if key in visited:
                    continue
                visited.add(key)
                edges = conn.execute(
                    """
                    SELECT * FROM kg_edges
                    WHERE from_type = ? AND from_id = ?
                    """,
                    (cur_type, cur_id),
                ).fetchall()
                for e in edges:
                    edge = GraphEdge(
                        from_type=e["from_type"],
                        from_id=e["from_id"],
                        to_type=e["to_type"],
                        to_id=e["to_id"],
                        relationship=e["relationship"],
                        properties=json.loads(e["properties"]),
                        created_at=e["created_at"],
                    )
                    queue.append((e["to_type"], e["to_id"], path + [edge]))
            return []
        finally:
            conn.close()

    def query_pattern(self, pattern: str) -> List[List[GraphEdge]]:
        """
        Find all instances of a pattern chain.
        Pattern format: "node_type->node_type->node_type"
        """
        parts = [p.strip() for p in pattern.split("->")]
        if len(parts) < 2:
            return []
        conn = self._get_db()
        try:
            first_edges = conn.execute(
                "SELECT * FROM kg_edges WHERE from_type = ? AND to_type = ?",
                (parts[0], parts[1]),
            ).fetchall()

            chains: List[List[GraphEdge]] = []
            for e in first_edges:
                edge = GraphEdge(
                    e["from_type"], e["from_id"], e["to_type"], e["to_id"],
                    e["relationship"], json.loads(e["properties"]),
                    e["created_at"],
                )
                chains.append([edge])

            for i in range(2, len(parts)):
                next_chains = []
                for chain in chains:
                    last = chain[-1]
                    nexts = conn.execute(
                        """
                        SELECT * FROM kg_edges
                        WHERE from_type = ? AND from_id = ? AND to_type = ?
                        """,
                        (last.to_type, last.to_id, parts[i]),
                    ).fetchall()
                    for n in nexts:
                        edge = GraphEdge(
                            n["from_type"], n["from_id"],
                            n["to_type"], n["to_id"],
                            n["relationship"],
                            json.loads(n["properties"]),
                            n["created_at"],
                        )
                        next_chains.append(chain + [edge])
                chains = next_chains

            return chains
        finally:
            conn.close()

    def get_user_graph(self, user_id: str) -> Dict[str, Any]:
        """Get the complete graph for a user."""
        conn = self._get_db()
        try:
            edges = conn.execute(
                """
                SELECT * FROM kg_edges
                WHERE (from_type = 'user' AND from_id = ?)
                   OR (to_type = 'user' AND to_id = ?)
                """,
                (user_id, user_id),
            ).fetchall()

            node_keys = {("user", user_id)}
            edge_list = []
            for e in edges:
                node_keys.add((e["from_type"], e["from_id"]))
                node_keys.add((e["to_type"], e["to_id"]))
                edge_list.append(GraphEdge(
                    e["from_type"], e["from_id"], e["to_type"], e["to_id"],
                    e["relationship"], json.loads(e["properties"]),
                    e["created_at"],
                ))

            second_hop = []
            for ntype, nid in list(node_keys):
                if ntype == "user":
                    continue
                rows = conn.execute(
                    "SELECT * FROM kg_edges WHERE from_type = ? AND from_id = ?",
                    (ntype, nid),
                ).fetchall()
                for r in rows:
                    node_keys.add((r["to_type"], r["to_id"]))
                    second_hop.append(GraphEdge(
                        r["from_type"], r["from_id"],
                        r["to_type"], r["to_id"],
                        r["relationship"],
                        json.loads(r["properties"]),
                        r["created_at"],
                    ))
            edge_list.extend(second_hop)

            nodes = {}
            for ntype, nid in node_keys:
                row = conn.execute(
                    "SELECT * FROM kg_nodes WHERE node_type = ? AND node_id = ?",
                    (ntype, nid),
                ).fetchone()
                if row:
                    nodes[f"{ntype}/{nid}"] = {
                        "type": row["node_type"],
                        "id": row["node_id"],
                        "properties": json.loads(row["properties"]),
                    }

            return {
                "user_id": user_id,
                "nodes": nodes,
                "edges": [
                    {
                        "from": f"{e.from_type}/{e.from_id}",
                        "to": f"{e.to_type}/{e.to_id}",
                        "relationship": e.relationship,
                    }
                    for e in edge_list
                ],
                "node_count": len(nodes),
                "edge_count": len(edge_list),
            }
        finally:
            conn.close()

    def get_asset_graph(self, asset: str) -> Dict[str, Any]:
        """Everything Atlas knows about an asset from the personal graph."""
        conn = self._get_db()
        try:
            edges = conn.execute(
                """
                SELECT * FROM kg_edges
                WHERE (from_type = 'asset' AND from_id = ?)
                   OR (to_type = 'asset' AND to_id = ?)
                """,
                (asset, asset),
            ).fetchall()

            node_keys = {("asset", asset)}
            edge_list = []
            for e in edges:
                node_keys.add((e["from_type"], e["from_id"]))
                node_keys.add((e["to_type"], e["to_id"]))
                edge_list.append({
                    "from": f"{e['from_type']}/{e['from_id']}",
                    "to": f"{e['to_type']}/{e['to_id']}",
                    "relationship": e["relationship"],
                })

            return {
                "asset": asset,
                "connected_nodes": len(node_keys),
                "edges": edge_list,
                "predictions": len([
                    e for e in edges if e["to_type"] == "prediction"
                    or e["from_type"] == "prediction"
                ]),
                "trades": len([
                    e for e in edges if e["to_type"] == "trade"
                    or e["from_type"] == "trade"
                ]),
            }
        finally:
            conn.close()

    def get_insights(self, user_id: str) -> List[GraphInsight]:
        """Derive insights from graph patterns for a user."""
        insights: List[GraphInsight] = []
        conn = self._get_db()
        try:
            # Insight 1: Win/loss ratio per asset
            trade_edges = conn.execute(
                """
                SELECT e.to_id as trade_id, t.properties as trade_props
                FROM kg_edges e
                JOIN kg_nodes t ON t.node_type = 'trade' AND t.node_id = e.to_id
                WHERE e.from_type = 'user' AND e.from_id = ?
                  AND e.to_type = 'trade' AND e.relationship = 'executed'
                """,
                (user_id,),
            ).fetchall()

            asset_results: Dict[str, Dict[str, int]] = defaultdict(
                lambda: {"wins": 0, "losses": 0, "total": 0}
            )
            for t in trade_edges:
                props = json.loads(t["trade_props"])
                asset = props.get("asset", "unknown")
                outcome = conn.execute(
                    """
                    SELECT n.properties FROM kg_edges e
                    JOIN kg_nodes n ON n.node_type = e.to_type
                        AND n.node_id = e.to_id
                    WHERE e.from_type = 'trade' AND e.from_id = ?
                      AND e.relationship = 'resulted_in'
                      AND e.to_type = 'outcome'
                    """,
                    (t["trade_id"],),
                ).fetchone()
                if outcome:
                    oprops = json.loads(outcome["properties"])
                    result = oprops.get("result", "unknown")
                    asset_results[asset]["total"] += 1
                    if result == "win":
                        asset_results[asset]["wins"] += 1
                    elif result == "loss":
                        asset_results[asset]["losses"] += 1

            for asset, stats in asset_results.items():
                if stats["total"] >= 2:
                    win_rate = (
                        stats["wins"] / stats["total"] * 100
                        if stats["total"] > 0 else 0
                    )
                    if win_rate >= 60:
                        insights.append(GraphInsight(
                            category="asset_strength",
                            description=(
                                f"You win {win_rate:.0f}% of trades on {asset} "
                                f"({stats['wins']}/{stats['total']})"
                            ),
                            confidence=min(0.5 + stats["total"] * 0.1, 0.95),
                            supporting_data={"asset": asset, **stats},
                        ))
                    elif win_rate <= 40:
                        insights.append(GraphInsight(
                            category="asset_weakness",
                            description=(
                                f"You lose {100 - win_rate:.0f}% of trades on "
                                f"{asset} ({stats['losses']}/{stats['total']})"
                            ),
                            confidence=min(0.5 + stats["total"] * 0.1, 0.95),
                            supporting_data={"asset": asset, **stats},
                        ))

            # Insight 2: Lessons learned count
            lesson_count = conn.execute(
                """
                SELECT COUNT(*) as cnt FROM kg_edges
                WHERE from_type = 'user' AND from_id = ?
                  AND relationship = 'learned'
                """,
                (user_id,),
            ).fetchone()["cnt"]
            if lesson_count > 0:
                insights.append(GraphInsight(
                    category="learning",
                    description=(
                        f"You have documented {lesson_count} lesson(s). "
                        f"{'Keep building your playbook!' if lesson_count < 5 else 'Strong learning habit.'}"
                    ),
                    confidence=0.9,
                    supporting_data={"lesson_count": lesson_count},
                ))

            # Insight 3: Strategy preferences
            strategy_edges = conn.execute(
                """
                SELECT e.to_id, n.properties FROM kg_edges e
                JOIN kg_nodes n ON n.node_type = 'strategy'
                    AND n.node_id = e.to_id
                WHERE e.from_type = 'user' AND e.from_id = ?
                  AND e.relationship = 'prefers'
                """,
                (user_id,),
            ).fetchall()
            if strategy_edges:
                strats = [
                    json.loads(s["properties"]).get("name", s["to_id"])
                    for s in strategy_edges
                ]
                insights.append(GraphInsight(
                    category="strategy_preference",
                    description=(
                        f"Your preferred strategies: {', '.join(strats)}"
                    ),
                    confidence=0.85,
                    supporting_data={"strategies": strats},
                ))

            # Insight 4: Avoided assets
            avoid_edges = conn.execute(
                """
                SELECT to_id FROM kg_edges
                WHERE from_type = 'user' AND from_id = ?
                  AND relationship = 'avoids'
                """,
                (user_id,),
            ).fetchall()
            if avoid_edges:
                avoided = [a["to_id"] for a in avoid_edges]
                insights.append(GraphInsight(
                    category="risk_awareness",
                    description=f"You wisely avoid: {', '.join(avoided)}",
                    confidence=0.8,
                    supporting_data={"avoided_assets": avoided},
                ))

            return insights
        finally:
            conn.close()

    # ======================================================================
    # MARKET KNOWLEDGE GRAPH METHODS (new)
    # ======================================================================

    # -- Entity operations --------------------------------------------------

    def add_entity(
        self,
        entity_type: str,
        name: str,
        properties: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Add a market entity (asset, exchange, protocol, person, event, concept)."""
        if entity_type not in VALID_ENTITY_TYPES:
            raise ValueError(
                f"Invalid entity_type '{entity_type}'. Valid: {VALID_ENTITY_TYPES}"
            )
        props = properties or {}
        now = self._now()
        conn = self._get_db()
        try:
            conn.execute(
                """
                INSERT INTO kg_entities (entity_type, name, properties, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(name) DO UPDATE SET
                    entity_type = excluded.entity_type,
                    properties = excluded.properties,
                    updated_at = excluded.updated_at
                """,
                (entity_type, name, json.dumps(props), now, now),
            )
            conn.commit()
            eid = conn.execute(
                "SELECT id FROM kg_entities WHERE name = ?", (name,)
            ).fetchone()["id"]
            logger.info("Added entity %s/%s (id=%d)", entity_type, name, eid)
            return {
                "id": eid,
                "entity_type": entity_type,
                "name": name,
                "properties": props,
                "created_at": now,
                "updated_at": now,
            }
        finally:
            conn.close()

    def add_relationship(
        self,
        source: str,
        target: str,
        rel_type: str,
        weight: float = 0.5,
        properties: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Add a weighted edge between two entities by name."""
        if rel_type not in VALID_REL_TYPES:
            raise ValueError(
                f"Invalid rel_type '{rel_type}'. Valid: {VALID_REL_TYPES}"
            )
        weight = max(0.0, min(1.0, weight))
        props = properties or {}
        now = self._now()
        conn = self._get_db()
        try:
            src = conn.execute(
                "SELECT id FROM kg_entities WHERE name = ?", (source,)
            ).fetchone()
            tgt = conn.execute(
                "SELECT id FROM kg_entities WHERE name = ?", (target,)
            ).fetchone()
            if not src:
                raise ValueError(f"Source entity '{source}' not found")
            if not tgt:
                raise ValueError(f"Target entity '{target}' not found")

            # Upsert: update weight if relationship already exists
            existing = conn.execute(
                """
                SELECT id FROM kg_relationships
                WHERE source_entity_id = ? AND target_entity_id = ?
                  AND relationship_type = ?
                """,
                (src["id"], tgt["id"], rel_type),
            ).fetchone()

            if existing:
                conn.execute(
                    """
                    UPDATE kg_relationships
                    SET weight = ?, properties = ?, created_at = ?
                    WHERE id = ?
                    """,
                    (weight, json.dumps(props), now, existing["id"]),
                )
                rid = existing["id"]
            else:
                cur = conn.execute(
                    """
                    INSERT INTO kg_relationships
                        (source_entity_id, target_entity_id, relationship_type,
                         weight, properties, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (src["id"], tgt["id"], rel_type, weight,
                     json.dumps(props), now),
                )
                rid = cur.lastrowid

            conn.commit()
            logger.info(
                "Added relationship %s -[%s (%.2f)]-> %s",
                source, rel_type, weight, target,
            )
            return {
                "id": rid,
                "source": source,
                "target": target,
                "relationship_type": rel_type,
                "weight": weight,
                "properties": props,
            }
        finally:
            conn.close()

    def record_event(
        self,
        event_type: str,
        entities: List[str],
        impact_score: int,
        description: str,
        source: str = "",
    ) -> Dict[str, Any]:
        """Record a market event involving one or more entities."""
        if event_type not in VALID_EVENT_TYPES:
            raise ValueError(
                f"Invalid event_type '{event_type}'. Valid: {VALID_EVENT_TYPES}"
            )
        impact_score = max(-100, min(100, impact_score))
        now = self._now()
        conn = self._get_db()
        try:
            cur = conn.execute(
                """
                INSERT INTO kg_events
                    (timestamp, event_type, entities_involved, impact_score,
                     description, source)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (now, event_type, json.dumps(entities), impact_score,
                 description, source),
            )
            conn.commit()
            eid = cur.lastrowid
            logger.info("Recorded event %s (id=%d, impact=%d)", event_type, eid, impact_score)
            return {
                "id": eid,
                "timestamp": now,
                "event_type": event_type,
                "entities_involved": entities,
                "impact_score": impact_score,
                "description": description,
                "source": source,
            }
        finally:
            conn.close()

    def get_entity(self, name: str) -> Optional[Dict[str, Any]]:
        """Get entity with all its relationships."""
        conn = self._get_db()
        try:
            row = conn.execute(
                "SELECT * FROM kg_entities WHERE name = ?", (name,)
            ).fetchone()
            if not row:
                # Try case-insensitive
                row = conn.execute(
                    "SELECT * FROM kg_entities WHERE UPPER(name) = UPPER(?)",
                    (name,),
                ).fetchone()
            if not row:
                return None

            eid = row["id"]
            # Get outgoing relationships
            outgoing = conn.execute(
                """
                SELECT r.*, e.name as target_name, e.entity_type as target_type
                FROM kg_relationships r
                JOIN kg_entities e ON e.id = r.target_entity_id
                WHERE r.source_entity_id = ?
                """,
                (eid,),
            ).fetchall()

            # Get incoming relationships
            incoming = conn.execute(
                """
                SELECT r.*, e.name as source_name, e.entity_type as source_type
                FROM kg_relationships r
                JOIN kg_entities e ON e.id = r.source_entity_id
                WHERE r.target_entity_id = ?
                """,
                (eid,),
            ).fetchall()

            relationships = []
            for r in outgoing:
                relationships.append({
                    "direction": "outgoing",
                    "target": r["target_name"],
                    "target_type": r["target_type"],
                    "relationship_type": r["relationship_type"],
                    "weight": r["weight"],
                    "properties": json.loads(r["properties"]),
                })
            for r in incoming:
                relationships.append({
                    "direction": "incoming",
                    "source": r["source_name"],
                    "source_type": r["source_type"],
                    "relationship_type": r["relationship_type"],
                    "weight": r["weight"],
                    "properties": json.loads(r["properties"]),
                })

            return {
                "id": row["id"],
                "entity_type": row["entity_type"],
                "name": row["name"],
                "properties": json.loads(row["properties"]),
                "created_at": row["created_at"],
                "updated_at": row["updated_at"],
                "relationships": relationships,
                "relationship_count": len(relationships),
            }
        finally:
            conn.close()

    def get_related(
        self,
        entity_name: str,
        rel_type: Optional[str] = None,
        depth: int = 1,
    ) -> List[Dict[str, Any]]:
        """Traverse graph from an entity. Returns related entities up to depth."""
        conn = self._get_db()
        try:
            start = conn.execute(
                "SELECT id, name, entity_type FROM kg_entities WHERE UPPER(name) = UPPER(?)",
                (entity_name,),
            ).fetchone()
            if not start:
                return []

            visited = {start["id"]}
            current_ids = {start["id"]}
            results = []

            for d in range(depth):
                next_ids = set()
                for eid in current_ids:
                    # Outgoing
                    q = """
                        SELECT r.*, e.name, e.entity_type
                        FROM kg_relationships r
                        JOIN kg_entities e ON e.id = r.target_entity_id
                        WHERE r.source_entity_id = ?
                    """
                    params: list = [eid]
                    if rel_type:
                        q += " AND r.relationship_type = ?"
                        params.append(rel_type)
                    for row in conn.execute(q, params).fetchall():
                        tid = row["target_entity_id"]
                        if tid not in visited:
                            visited.add(tid)
                            next_ids.add(tid)
                            results.append({
                                "name": row["name"],
                                "entity_type": row["entity_type"],
                                "relationship_type": row["relationship_type"],
                                "weight": row["weight"],
                                "depth": d + 1,
                                "direction": "outgoing",
                            })

                    # Incoming
                    q2 = """
                        SELECT r.*, e.name, e.entity_type
                        FROM kg_relationships r
                        JOIN kg_entities e ON e.id = r.source_entity_id
                        WHERE r.target_entity_id = ?
                    """
                    params2: list = [eid]
                    if rel_type:
                        q2 += " AND r.relationship_type = ?"
                        params2.append(rel_type)
                    for row in conn.execute(q2, params2).fetchall():
                        sid = row["source_entity_id"]
                        if sid not in visited:
                            visited.add(sid)
                            next_ids.add(sid)
                            results.append({
                                "name": row["name"],
                                "entity_type": row["entity_type"],
                                "relationship_type": row["relationship_type"],
                                "weight": row["weight"],
                                "depth": d + 1,
                                "direction": "incoming",
                            })

                current_ids = next_ids
                if not current_ids:
                    break

            # Sort by weight descending
            results.sort(key=lambda x: x["weight"], reverse=True)
            return results
        finally:
            conn.close()

    def get_entity_events(
        self, entity_name: str, days: int = 30,
    ) -> List[Dict[str, Any]]:
        """Get events involving an entity within the last N days."""
        cutoff = (
            datetime.now(timezone.utc) - timedelta(days=days)
        ).isoformat()
        conn = self._get_db()
        try:
            # Search for entity name in the JSON array of entities_involved
            rows = conn.execute(
                """
                SELECT * FROM kg_events
                WHERE timestamp >= ?
                  AND entities_involved LIKE ?
                ORDER BY timestamp DESC
                """,
                (cutoff, f"%{entity_name}%"),
            ).fetchall()

            return [
                {
                    "id": r["id"],
                    "timestamp": r["timestamp"],
                    "event_type": r["event_type"],
                    "entities_involved": json.loads(r["entities_involved"]),
                    "impact_score": r["impact_score"],
                    "description": r["description"],
                    "source": r["source"],
                }
                for r in rows
            ]
        finally:
            conn.close()

    def find_entity_path(
        self, entity_a: str, entity_b: str, max_depth: int = 5,
    ) -> List[Dict[str, Any]]:
        """Shortest path between two entities using BFS on kg_relationships."""
        conn = self._get_db()
        try:
            a = conn.execute(
                "SELECT id, name FROM kg_entities WHERE UPPER(name) = UPPER(?)",
                (entity_a,),
            ).fetchone()
            b = conn.execute(
                "SELECT id, name FROM kg_entities WHERE UPPER(name) = UPPER(?)",
                (entity_b,),
            ).fetchone()
            if not a or not b:
                return []

            start_id = a["id"]
            end_id = b["id"]

            # BFS
            visited = {start_id}
            # queue items: (current_id, path_so_far)
            queue: deque = deque()
            queue.append((start_id, []))

            while queue:
                cur_id, path = queue.popleft()
                if len(path) >= max_depth:
                    continue

                # Get all neighbors (both directions)
                neighbors = conn.execute(
                    """
                    SELECT r.target_entity_id as neighbor_id,
                           r.relationship_type, r.weight,
                           e.name as neighbor_name
                    FROM kg_relationships r
                    JOIN kg_entities e ON e.id = r.target_entity_id
                    WHERE r.source_entity_id = ?
                    UNION ALL
                    SELECT r.source_entity_id as neighbor_id,
                           r.relationship_type, r.weight,
                           e.name as neighbor_name
                    FROM kg_relationships r
                    JOIN kg_entities e ON e.id = r.source_entity_id
                    WHERE r.target_entity_id = ?
                    """,
                    (cur_id, cur_id),
                ).fetchall()

                for n in neighbors:
                    nid = n["neighbor_id"]
                    step = {
                        "from": path[-1]["to"] if path else entity_a,
                        "to": n["neighbor_name"],
                        "relationship": n["relationship_type"],
                        "weight": n["weight"],
                    }
                    new_path = path + [step]

                    if nid == end_id:
                        return new_path

                    if nid not in visited:
                        visited.add(nid)
                        queue.append((nid, new_path))

            return []
        finally:
            conn.close()

    def get_correlation_graph(
        self, assets: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """
        Build correlation-based graph from kg_relationships.
        Returns all correlates_with edges, optionally filtered to specific assets.
        """
        conn = self._get_db()
        try:
            if assets:
                placeholders = ",".join("?" for _ in assets)
                upper_assets = [a.upper() for a in assets]
                rows = conn.execute(
                    f"""
                    SELECT r.weight, s.name as source, t.name as target,
                           r.properties
                    FROM kg_relationships r
                    JOIN kg_entities s ON s.id = r.source_entity_id
                    JOIN kg_entities t ON t.id = r.target_entity_id
                    WHERE r.relationship_type = 'correlates_with'
                      AND UPPER(s.name) IN ({placeholders})
                      AND UPPER(t.name) IN ({placeholders})
                    ORDER BY r.weight DESC
                    """,
                    upper_assets + upper_assets,
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT r.weight, s.name as source, t.name as target,
                           r.properties
                    FROM kg_relationships r
                    JOIN kg_entities s ON s.id = r.source_entity_id
                    JOIN kg_entities t ON t.id = r.target_entity_id
                    WHERE r.relationship_type = 'correlates_with'
                    ORDER BY r.weight DESC
                    """,
                ).fetchall()

            edges = []
            nodes = set()
            for r in rows:
                nodes.add(r["source"])
                nodes.add(r["target"])
                edges.append({
                    "source": r["source"],
                    "target": r["target"],
                    "weight": r["weight"],
                    "properties": json.loads(r["properties"]),
                })

            return {
                "nodes": sorted(nodes),
                "edges": edges,
                "node_count": len(nodes),
                "edge_count": len(edges),
            }
        finally:
            conn.close()

    def get_market_narrative(self) -> Dict[str, Any]:
        """Synthesize current market story from recent events and relationships."""
        conn = self._get_db()
        try:
            # Get events from last 30 days
            cutoff = (
                datetime.now(timezone.utc) - timedelta(days=30)
            ).isoformat()
            events = conn.execute(
                """
                SELECT * FROM kg_events
                WHERE timestamp >= ?
                ORDER BY impact_score DESC
                LIMIT 20
                """,
                (cutoff,),
            ).fetchall()

            # Get high-weight relationships
            top_rels = conn.execute(
                """
                SELECT r.*, s.name as source_name, t.name as target_name
                FROM kg_relationships r
                JOIN kg_entities s ON s.id = r.source_entity_id
                JOIN kg_entities t ON t.id = r.target_entity_id
                WHERE r.weight >= 0.7
                ORDER BY r.weight DESC
                LIMIT 20
                """,
            ).fetchall()

            # Tally entity mentions and sentiment
            entity_sentiment: Dict[str, List[int]] = defaultdict(list)
            for e in events:
                involved = json.loads(e["entities_involved"])
                for ent in involved:
                    entity_sentiment[ent].append(e["impact_score"])

            # Build narrative sections
            event_summaries = []
            for e in events[:10]:
                event_summaries.append({
                    "event_type": e["event_type"],
                    "description": e["description"],
                    "impact_score": e["impact_score"],
                    "entities": json.loads(e["entities_involved"]),
                    "timestamp": e["timestamp"],
                })

            key_relationships = []
            for r in top_rels[:10]:
                key_relationships.append({
                    "source": r["source_name"],
                    "target": r["target_name"],
                    "type": r["relationship_type"],
                    "weight": r["weight"],
                })

            # Compute overall sentiment
            all_scores = []
            for scores in entity_sentiment.values():
                all_scores.extend(scores)
            avg_sentiment = (
                sum(all_scores) / len(all_scores) if all_scores else 0
            )

            # Most impacted entities
            entity_avg = {}
            for ent, scores in entity_sentiment.items():
                entity_avg[ent] = sum(scores) / len(scores)
            sorted_entities = sorted(
                entity_avg.items(), key=lambda x: abs(x[1]), reverse=True
            )

            # Build narrative text
            narrative_parts = []
            if avg_sentiment > 20:
                narrative_parts.append(
                    "The market narrative is strongly bullish."
                )
            elif avg_sentiment > 0:
                narrative_parts.append(
                    "The market narrative leans cautiously bullish."
                )
            elif avg_sentiment > -20:
                narrative_parts.append(
                    "The market narrative is mixed with bearish undertones."
                )
            else:
                narrative_parts.append(
                    "The market narrative is decidedly bearish."
                )

            if sorted_entities:
                top_ent = sorted_entities[:3]
                movers = ", ".join(
                    f"{e[0]} ({'positive' if e[1] > 0 else 'negative'}: {e[1]:+.0f})"
                    for e in top_ent
                )
                narrative_parts.append(f"Most impacted entities: {movers}.")

            if event_summaries:
                narrative_parts.append(
                    f"{len(event_summaries)} significant events in the last 30 days."
                )

            return {
                "narrative": " ".join(narrative_parts),
                "overall_sentiment": round(avg_sentiment, 1),
                "recent_events": event_summaries,
                "key_relationships": key_relationships,
                "most_impacted": [
                    {"entity": e[0], "avg_impact": round(e[1], 1)}
                    for e in sorted_entities[:10]
                ],
                "event_count": len(events),
                "generated_at": self._now(),
            }
        finally:
            conn.close()

    def search_entities(self, query: str) -> List[Dict[str, Any]]:
        """Fuzzy search entities by name (LIKE-based)."""
        conn = self._get_db()
        try:
            rows = conn.execute(
                """
                SELECT * FROM kg_entities
                WHERE name LIKE ?
                ORDER BY name
                LIMIT 100
                """,
                (f"%{query}%",),
            ).fetchall()

            return [
                {
                    "id": r["id"],
                    "entity_type": r["entity_type"],
                    "name": r["name"],
                    "properties": json.loads(r["properties"]),
                    "created_at": r["created_at"],
                    "updated_at": r["updated_at"],
                }
                for r in rows
            ]
        finally:
            conn.close()

    def get_recent_events(
        self, days: int = 30, event_type: Optional[str] = None, limit: int = 50,
    ) -> List[Dict[str, Any]]:
        """Get recent events, optionally filtered by type."""
        cutoff = (
            datetime.now(timezone.utc) - timedelta(days=days)
        ).isoformat()
        conn = self._get_db()
        try:
            if event_type:
                rows = conn.execute(
                    """
                    SELECT * FROM kg_events
                    WHERE timestamp >= ? AND event_type = ?
                    ORDER BY timestamp DESC LIMIT ?
                    """,
                    (cutoff, event_type, limit),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT * FROM kg_events
                    WHERE timestamp >= ?
                    ORDER BY timestamp DESC LIMIT ?
                    """,
                    (cutoff, limit),
                ).fetchall()

            return [
                {
                    "id": r["id"],
                    "timestamp": r["timestamp"],
                    "event_type": r["event_type"],
                    "entities_involved": json.loads(r["entities_involved"]),
                    "impact_score": r["impact_score"],
                    "description": r["description"],
                    "source": r["source"],
                }
                for r in rows
            ]
        finally:
            conn.close()

    def get_entity_context(self, entity_name: str) -> Dict[str, Any]:
        """
        Get full context for an entity: details, relationships, recent events.
        Used by the research pipeline to enrich responses.
        """
        entity = self.get_entity(entity_name)
        if not entity:
            return {}

        related = self.get_related(entity_name, depth=1)
        events = self.get_entity_events(entity_name, days=30)

        # Group related by relationship type
        rel_groups: Dict[str, List[str]] = defaultdict(list)
        for r in related:
            rel_groups[r["relationship_type"]].append(r["name"])

        return {
            "entity": entity,
            "related_entities": related[:15],
            "relationship_groups": dict(rel_groups),
            "recent_events": events[:10],
            "event_count": len(events),
        }


# ---------------------------------------------------------------------------
# Seed data
# ---------------------------------------------------------------------------

def seed_knowledge_graph(kg: KnowledgeGraph) -> None:
    """Pre-populate the knowledge graph with crypto market entities and relationships."""
    logger.info("Seeding knowledge graph...")

    # --- 26 Assets ---
    assets = [
        ("BTC", {"type": "crypto", "chain": "Bitcoin", "category": "store_of_value", "description": "Digital gold, market leader"}),
        ("ETH", {"type": "crypto", "chain": "Ethereum", "category": "smart_contract_platform", "description": "Leading smart contract platform"}),
        ("SOL", {"type": "crypto", "chain": "Solana", "category": "smart_contract_platform", "description": "High-performance L1"}),
        ("BNB", {"type": "crypto", "chain": "BNB Chain", "category": "exchange_token", "description": "Binance ecosystem token"}),
        ("XRP", {"type": "crypto", "chain": "XRP Ledger", "category": "payments", "description": "Cross-border payments"}),
        ("DOGE", {"type": "crypto", "chain": "Dogecoin", "category": "meme", "description": "Original meme coin"}),
        ("ADA", {"type": "crypto", "chain": "Cardano", "category": "smart_contract_platform", "description": "Research-driven L1"}),
        ("AVAX", {"type": "crypto", "chain": "Avalanche", "category": "smart_contract_platform", "description": "Subnet-based L1"}),
        ("DOT", {"type": "crypto", "chain": "Polkadot", "category": "interoperability", "description": "Multi-chain protocol"}),
        ("MATIC", {"type": "crypto", "chain": "Polygon", "category": "scaling", "description": "Ethereum L2 scaling"}),
        ("LINK", {"type": "crypto", "chain": "Ethereum", "category": "oracle", "description": "Decentralized oracle network"}),
        ("UNI", {"type": "crypto", "chain": "Ethereum", "category": "defi", "description": "Leading DEX protocol"}),
        ("ATOM", {"type": "crypto", "chain": "Cosmos", "category": "interoperability", "description": "Internet of blockchains"}),
        ("LTC", {"type": "crypto", "chain": "Litecoin", "category": "payments", "description": "Digital silver"}),
        ("FIL", {"type": "crypto", "chain": "Filecoin", "category": "storage", "description": "Decentralized storage"}),
        ("NEAR", {"type": "crypto", "chain": "NEAR", "category": "smart_contract_platform", "description": "Sharded L1"}),
        ("APT", {"type": "crypto", "chain": "Aptos", "category": "smart_contract_platform", "description": "Move-based L1"}),
        ("ARB", {"type": "crypto", "chain": "Arbitrum", "category": "scaling", "description": "Ethereum L2 rollup"}),
        ("OP", {"type": "crypto", "chain": "Optimism", "category": "scaling", "description": "Optimistic rollup L2"}),
        ("SUI", {"type": "crypto", "chain": "Sui", "category": "smart_contract_platform", "description": "Move-based L1"}),
        ("PEPE", {"type": "crypto", "chain": "Ethereum", "category": "meme", "description": "Meme coin"}),
        ("FET", {"type": "crypto", "chain": "Fetch.ai", "category": "ai", "description": "AI agent network"}),
        ("TAO", {"type": "crypto", "chain": "Bittensor", "category": "ai", "description": "Decentralized AI network"}),
        ("RENDER", {"type": "crypto", "chain": "Solana", "category": "ai", "description": "Distributed GPU rendering"}),
        ("INJ", {"type": "crypto", "chain": "Injective", "category": "defi", "description": "DeFi-focused L1"}),
        ("TIA", {"type": "crypto", "chain": "Celestia", "category": "modular", "description": "Modular data availability"}),
    ]

    for name, props in assets:
        kg.add_entity("asset", name, props)

    # --- Key exchanges and protocols ---
    kg.add_entity("exchange", "Binance", {"type": "cex", "description": "Largest crypto exchange by volume"})
    kg.add_entity("exchange", "Coinbase", {"type": "cex", "description": "US-regulated exchange"})
    kg.add_entity("protocol", "Uniswap", {"chain": "Ethereum", "category": "dex"})
    kg.add_entity("protocol", "Aave", {"chain": "Ethereum", "category": "lending"})
    kg.add_entity("protocol", "Lido", {"chain": "Ethereum", "category": "liquid_staking"})
    kg.add_entity("concept", "DeFi", {"description": "Decentralized Finance"})
    kg.add_entity("concept", "Layer2", {"description": "Ethereum scaling solutions"})
    kg.add_entity("concept", "AI_Crypto", {"description": "AI + blockchain convergence"})
    kg.add_entity("concept", "Memecoins", {"description": "Community-driven speculative tokens"})

    # --- Relationships (20+ meaningful edges) ---
    relationships = [
        # Market leader dynamics
        ("BTC", "ETH", "affects", 0.85, {"note": "BTC leads market direction, ETH follows"}),
        ("BTC", "SOL", "affects", 0.75, {"note": "BTC sentiment drives alt performance"}),
        ("BTC", "DOGE", "affects", 0.60, {"note": "BTC risk-on/off impacts memes"}),

        # L1 competition
        ("ETH", "SOL", "competes_with", 0.80, {"note": "Competing L1 smart contract platforms"}),
        ("ETH", "AVAX", "competes_with", 0.65, {"note": "Competing L1 platforms"}),
        ("ETH", "ADA", "competes_with", 0.55, {"note": "Competing L1 platforms"}),
        ("SOL", "SUI", "competes_with", 0.70, {"note": "Next-gen high-perf L1 competition"}),
        ("SOL", "APT", "competes_with", 0.65, {"note": "Move vs Rust L1 competition"}),
        ("NEAR", "SOL", "competes_with", 0.55, {"note": "Sharded vs monolithic L1"}),

        # Correlations (L1 basket)
        ("ETH", "SOL", "correlates_with", 0.82, {"note": "L1 basket trades together"}),
        ("SOL", "AVAX", "correlates_with", 0.75, {"note": "Alt L1 correlation"}),
        ("ARB", "OP", "correlates_with", 0.88, {"note": "L2 tokens move together"}),
        ("FET", "TAO", "correlates_with", 0.85, {"note": "AI narrative basket"}),
        ("FET", "RENDER", "correlates_with", 0.80, {"note": "AI token correlation"}),
        ("TAO", "RENDER", "correlates_with", 0.78, {"note": "AI narrative correlation"}),
        ("DOGE", "PEPE", "correlates_with", 0.72, {"note": "Meme token correlation"}),
        ("BTC", "LTC", "correlates_with", 0.70, {"note": "OG crypto correlation"}),

        # Built-on relationships
        ("LINK", "ETH", "built_on", 0.95, {"note": "Chainlink is an Ethereum-based oracle"}),
        ("UNI", "ETH", "built_on", 0.95, {"note": "Uniswap is Ethereum-native DEX"}),
        ("ARB", "ETH", "built_on", 0.95, {"note": "Arbitrum is Ethereum L2"}),
        ("OP", "ETH", "built_on", 0.95, {"note": "Optimism is Ethereum L2"}),
        ("MATIC", "ETH", "built_on", 0.90, {"note": "Polygon scales Ethereum"}),
        ("PEPE", "ETH", "built_on", 0.90, {"note": "ERC-20 meme token"}),
        ("RENDER", "SOL", "built_on", 0.80, {"note": "Migrated to Solana"}),

        # Ecosystem / affects
        ("ETH", "DeFi", "affects", 0.90, {"note": "ETH is the DeFi foundation"}),
        ("ETH", "Layer2", "affects", 0.95, {"note": "L2s depend on ETH"}),
        ("BNB", "Binance", "affects", 0.90, {"note": "Exchange token correlation"}),
        ("DOT", "ATOM", "competes_with", 0.60, {"note": "Interoperability competition"}),

        # Concept linkages
        ("FET", "AI_Crypto", "built_on", 0.85, {"note": "AI narrative token"}),
        ("TAO", "AI_Crypto", "built_on", 0.85, {"note": "AI narrative token"}),
        ("RENDER", "AI_Crypto", "built_on", 0.80, {"note": "AI/GPU narrative"}),
        ("DOGE", "Memecoins", "built_on", 0.90, {"note": "Original meme coin"}),
        ("PEPE", "Memecoins", "built_on", 0.90, {"note": "Leading ETH meme"}),
    ]

    for src, tgt, rtype, weight, props in relationships:
        try:
            kg.add_relationship(src, tgt, rtype, weight, props)
        except ValueError as e:
            logger.warning("Skipping relationship %s->%s: %s", src, tgt, e)

    # --- Seed market events ---
    events = [
        ("news", ["BTC"], 60, "Bitcoin ETF inflows surpass $50B cumulative", "Bloomberg"),
        ("price_move", ["BTC"], 40, "BTC breaks above $100K for first time", "Market"),
        ("upgrade", ["ETH"], 50, "Ethereum Pectra upgrade activated on mainnet", "ethereum.org"),
        ("news", ["SOL"], 45, "Solana Firedancer validator client enters mainnet testing", "Solana Foundation"),
        ("price_move", ["SOL"], 30, "SOL reaches new ATH above $250", "Market"),
        ("regulation", ["XRP"], 35, "SEC vs Ripple case reaches final settlement", "SEC"),
        ("launch", ["ARB", "OP"], 25, "L2 token incentive programs drive TVL growth", "DeFi Llama"),
        ("news", ["FET", "TAO", "RENDER"], 55, "AI crypto narrative accelerates with GPU demand surge", "CoinDesk"),
        ("hack", ["DeFi"], -40, "DeFi protocol exploit drains $50M from lending pool", "Rekt News"),
        ("regulation", ["BTC", "ETH"], 30, "US Treasury clarifies crypto tax reporting rules", "Treasury.gov"),
        ("upgrade", ["SOL"], 35, "Solana introduces token extensions for institutional use", "Solana Labs"),
        ("price_move", ["DOGE", "PEPE"], 20, "Meme coins rally on social media momentum", "Market"),
        ("news", ["LINK"], 40, "Chainlink CCIP adoption grows across major banks", "Chainlink Blog"),
        ("launch", ["TIA"], 30, "Celestia data availability layer sees rapid adoption", "Celestia"),
        ("news", ["BNB"], 15, "Binance reaches settlement with DOJ, new compliance era", "Reuters"),
    ]

    for etype, entities, impact, desc, source in events:
        kg.record_event(etype, entities, impact, desc, source)

    logger.info("Knowledge graph seeded with %d assets, %d relationships, %d events",
                len(assets), len(relationships), len(events))


# ---------------------------------------------------------------------------
# Demo
# ---------------------------------------------------------------------------

def _demo() -> None:
    import os
    import tempfile

    print("=" * 66)
    print("  ATLAS MARKET KNOWLEDGE GRAPH — Demo")
    print("=" * 66)

    tmp_dir = tempfile.mkdtemp(prefix="atlas_kg_")
    db_path = os.path.join(tmp_dir, "db", "atlas.db")
    kg = KnowledgeGraph(db_path=db_path)

    # Seed the graph
    seed_knowledge_graph(kg)

    # Test entity retrieval
    print("\n  ENTITY: BTC")
    btc = kg.get_entity("BTC")
    if btc:
        print(f"    Type: {btc['entity_type']}")
        print(f"    Properties: {btc['properties']}")
        print(f"    Relationships: {btc['relationship_count']}")
        for r in btc["relationships"][:5]:
            direction = r.get("target", r.get("source", "?"))
            print(f"      {r['relationship_type']} -> {direction} (w={r['weight']:.2f})")

    # Test related entities
    print("\n  RELATED TO ETH (depth=1):")
    related = kg.get_related("ETH", depth=1)
    for r in related[:8]:
        print(f"    {r['name']} ({r['relationship_type']}, w={r['weight']:.2f})")

    # Test path finding
    print("\n  PATH: LINK -> SOL")
    path = kg.find_entity_path("LINK", "SOL")
    if path:
        chain = "LINK"
        for step in path:
            chain += f" -[{step['relationship']}]-> {step['to']}"
        print(f"    {chain}")
    else:
        print("    No path found")

    # Test events
    print("\n  EVENTS FOR BTC:")
    events = kg.get_entity_events("BTC", days=365)
    for e in events[:5]:
        print(f"    [{e['event_type']}] {e['description']} (impact={e['impact_score']})")

    # Test correlation graph
    print("\n  CORRELATION GRAPH:")
    corr = kg.get_correlation_graph(["BTC", "ETH", "SOL", "AVAX", "ARB", "OP"])
    print(f"    Nodes: {corr['node_count']}, Edges: {corr['edge_count']}")
    for e in corr["edges"][:5]:
        print(f"    {e['source']} <-> {e['target']} (w={e['weight']:.2f})")

    # Test narrative
    print("\n  MARKET NARRATIVE:")
    narrative = kg.get_market_narrative()
    print(f"    {narrative['narrative']}")
    print(f"    Sentiment: {narrative['overall_sentiment']}")
    print(f"    Events: {narrative['event_count']}")

    # Test search
    print("\n  SEARCH 'AI':")
    results = kg.search_entities("AI")
    for r in results:
        print(f"    {r['name']} ({r['entity_type']})")

    print("\n" + "=" * 66)
    print(f"  Demo DB: {db_path}")
    print("=" * 66)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    _demo()
