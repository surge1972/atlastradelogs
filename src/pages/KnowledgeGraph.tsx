import { useState, useEffect, useRef, useCallback } from 'react'

const API = import.meta.env.VITE_API_URL || 'https://surgetradeai.com'
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840'

const CATEGORY_COLORS: Record<string, string> = {
  store_of_value: '#f7931a',
  smart_contract: '#627eea',
  defi: G,
  meme: A,
  oracle: B,
  payments: '#9ca3af',
  layer1: '#627eea',
  layer2: '#8b5cf6',
  exchange: '#ec4899',
}

interface EntityProps {
  name: string
  type: string
  properties: Record<string, unknown>
}

interface Relationship {
  target: string
  type: string
  weight: number
}

interface EntityData {
  entity: EntityProps
  relationships: Relationship[]
}

interface NarrativeEvent {
  event_type: string
  description: string
  impact_score: number
  entities: string[]
}

interface NarrativeData {
  narrative: string
  overall_sentiment: number
  recent_events: NarrativeEvent[]
}

interface TimelineEvent {
  event_type: string
  description: string
  impact_score: number
  entities: string[]
  timestamp: string
}

interface GraphNode {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  type: string
  category: string
  market_cap_rank: number
  properties: Record<string, unknown>
}

interface GraphEdge {
  source: string
  target: string
  type: string
  weight: number
}

// --- Mock data for demo / fallback ---
const MOCK_ENTITIES: EntityData[] = [
  { entity: { name: 'BTC', type: 'cryptocurrency', properties: { category: 'store_of_value', market_cap_rank: 1, price: 104250, change_24h: 2.1 } }, relationships: [{ target: 'ETH', type: 'correlates_with', weight: 0.85 }, { target: 'LTC', type: 'correlates_with', weight: 0.72 }, { target: 'SOL', type: 'correlates_with', weight: 0.68 }] },
  { entity: { name: 'ETH', type: 'cryptocurrency', properties: { category: 'smart_contract', market_cap_rank: 2, price: 3420, change_24h: 1.8 } }, relationships: [{ target: 'SOL', type: 'competes_with', weight: 0.7 }, { target: 'AVAX', type: 'competes_with', weight: 0.6 }, { target: 'LINK', type: 'built_on', weight: 0.9 }, { target: 'UNI', type: 'built_on', weight: 0.95 }, { target: 'AAVE', type: 'built_on', weight: 0.92 }] },
  { entity: { name: 'SOL', type: 'cryptocurrency', properties: { category: 'smart_contract', market_cap_rank: 5, price: 178, change_24h: 3.2 } }, relationships: [{ target: 'ETH', type: 'competes_with', weight: 0.7 }, { target: 'BONK', type: 'built_on', weight: 0.8 }] },
  { entity: { name: 'LINK', type: 'cryptocurrency', properties: { category: 'oracle', market_cap_rank: 12, price: 18.4, change_24h: -0.5 } }, relationships: [{ target: 'ETH', type: 'built_on', weight: 0.9 }] },
  { entity: { name: 'AVAX', type: 'cryptocurrency', properties: { category: 'smart_contract', market_cap_rank: 9, price: 42, change_24h: 1.1 } }, relationships: [{ target: 'ETH', type: 'competes_with', weight: 0.6 }] },
  { entity: { name: 'UNI', type: 'cryptocurrency', properties: { category: 'defi', market_cap_rank: 18, price: 11.2, change_24h: 0.8 } }, relationships: [{ target: 'ETH', type: 'built_on', weight: 0.95 }, { target: 'AAVE', type: 'correlates_with', weight: 0.65 }] },
  { entity: { name: 'AAVE', type: 'cryptocurrency', properties: { category: 'defi', market_cap_rank: 25, price: 118, change_24h: -1.2 } }, relationships: [{ target: 'ETH', type: 'built_on', weight: 0.92 }, { target: 'UNI', type: 'correlates_with', weight: 0.65 }] },
  { entity: { name: 'LTC', type: 'cryptocurrency', properties: { category: 'payments', market_cap_rank: 15, price: 95, change_24h: 0.4 } }, relationships: [{ target: 'BTC', type: 'correlates_with', weight: 0.72 }] },
  { entity: { name: 'DOGE', type: 'cryptocurrency', properties: { category: 'meme', market_cap_rank: 8, price: 0.17, change_24h: 5.1 } }, relationships: [{ target: 'BONK', type: 'correlates_with', weight: 0.55 }] },
  { entity: { name: 'BONK', type: 'cryptocurrency', properties: { category: 'meme', market_cap_rank: 45, price: 0.000032, change_24h: 8.7 } }, relationships: [{ target: 'SOL', type: 'built_on', weight: 0.8 }, { target: 'DOGE', type: 'correlates_with', weight: 0.55 }] },
  { entity: { name: 'XRP', type: 'cryptocurrency', properties: { category: 'payments', market_cap_rank: 6, price: 0.62, change_24h: -0.3 } }, relationships: [{ target: 'XLM', type: 'competes_with', weight: 0.6 }] },
  { entity: { name: 'XLM', type: 'cryptocurrency', properties: { category: 'payments', market_cap_rank: 22, price: 0.13, change_24h: 0.1 } }, relationships: [{ target: 'XRP', type: 'competes_with', weight: 0.6 }] },
]

const MOCK_NARRATIVE: NarrativeData = {
  narrative: 'The crypto market is experiencing a broad rally led by smart contract platforms and meme coins. ETH ecosystem tokens are showing strength as DeFi TVL reaches new highs. The BTC-ETH correlation remains elevated at 0.85, suggesting macro-driven moves. Meme coin activity on Solana (BONK) is driving renewed interest in the SOL ecosystem.',
  overall_sentiment: 0.72,
  recent_events: [
    { event_type: 'rally', description: 'BTC breaks $104K as institutional inflows surge', impact_score: 0.85, entities: ['BTC'] },
    { event_type: 'ecosystem', description: 'ETH DeFi TVL crosses $120B milestone', impact_score: 0.72, entities: ['ETH', 'UNI', 'AAVE'] },
    { event_type: 'volatility', description: 'BONK surges 45% on Solana meme season', impact_score: 0.6, entities: ['BONK', 'SOL'] },
    { event_type: 'regulation', description: 'SEC approves spot ETH ETF applications', impact_score: 0.9, entities: ['ETH'] },
    { event_type: 'correction', description: 'AAVE drops 3% on whale liquidation', impact_score: -0.35, entities: ['AAVE'] },
    { event_type: 'partnership', description: 'Chainlink integrates with 5 new L2 chains', impact_score: 0.55, entities: ['LINK'] },
  ],
}

const MOCK_EVENTS: TimelineEvent[] = [
  { event_type: 'rally', description: 'BTC breaks $104K as institutional inflows surge', impact_score: 0.85, entities: ['BTC'], timestamp: '2026-06-10T08:00:00Z' },
  { event_type: 'ecosystem', description: 'ETH DeFi TVL crosses $120B milestone', impact_score: 0.72, entities: ['ETH', 'UNI', 'AAVE'], timestamp: '2026-06-09T14:00:00Z' },
  { event_type: 'volatility', description: 'BONK surges 45% on Solana meme season', impact_score: 0.6, entities: ['BONK', 'SOL'], timestamp: '2026-06-08T20:00:00Z' },
  { event_type: 'regulation', description: 'SEC approves spot ETH ETF applications', impact_score: 0.9, entities: ['ETH'], timestamp: '2026-06-07T16:00:00Z' },
  { event_type: 'correction', description: 'AAVE drops 3% on whale liquidation', impact_score: -0.35, entities: ['AAVE'], timestamp: '2026-06-06T10:00:00Z' },
  { event_type: 'partnership', description: 'Chainlink integrates with 5 new L2 chains', impact_score: 0.55, entities: ['LINK'], timestamp: '2026-06-05T12:00:00Z' },
  { event_type: 'launch', description: 'Solana Firedancer client goes live on mainnet', impact_score: 0.78, entities: ['SOL'], timestamp: '2026-06-04T09:00:00Z' },
  { event_type: 'whale', description: 'Large BTC transfer to exchange — 2,400 BTC', impact_score: -0.42, entities: ['BTC'], timestamp: '2026-06-03T22:00:00Z' },
  { event_type: 'defi', description: 'Uniswap v4 launches with hook system', impact_score: 0.68, entities: ['UNI', 'ETH'], timestamp: '2026-06-02T15:00:00Z' },
  { event_type: 'macro', description: 'Fed signals rate pause — risk assets rally', impact_score: 0.8, entities: ['BTC', 'ETH', 'SOL'], timestamp: '2026-06-01T18:00:00Z' },
]

function buildGraph(entities: EntityData[]): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodeMap = new Map<string, GraphNode>()
  const edges: GraphEdge[] = []
  const edgeSet = new Set<string>()

  for (const ed of entities) {
    const e = ed.entity
    const props = e.properties as Record<string, unknown>
    const cat = (props.category as string) || e.type || 'layer1'
    const rank = (props.market_cap_rank as number) || 50
    if (!nodeMap.has(e.name)) {
      nodeMap.set(e.name, {
        id: e.name,
        x: 400 + (Math.random() - 0.5) * 300,
        y: 250 + (Math.random() - 0.5) * 200,
        vx: 0, vy: 0,
        type: e.type,
        category: cat,
        market_cap_rank: rank,
        properties: props,
      })
    }
    for (const rel of ed.relationships) {
      const key = [e.name, rel.target].sort().join('-') + '-' + rel.type
      if (!edgeSet.has(key)) {
        edgeSet.add(key)
        edges.push({ source: e.name, target: rel.target, type: rel.type, weight: rel.weight })
      }
      if (!nodeMap.has(rel.target)) {
        nodeMap.set(rel.target, {
          id: rel.target,
          x: 400 + (Math.random() - 0.5) * 300,
          y: 250 + (Math.random() - 0.5) * 200,
          vx: 0, vy: 0,
          type: 'cryptocurrency',
          category: 'layer1',
          market_cap_rank: 50,
          properties: {},
        })
      }
    }
  }
  return { nodes: Array.from(nodeMap.values()), edges }
}

function runSimulation(nodes: GraphNode[], edges: GraphEdge[], width: number, height: number) {
  const nodeById = new Map<string, GraphNode>()
  for (const n of nodes) nodeById.set(n.id, n)
  const cx = width / 2
  const cy = height / 2

  for (let tick = 0; tick < 120; tick++) {
    // Repulsion between all node pairs
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j]
        let dx = b.x - a.x
        let dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        const force = 1200 / (dist * dist)
        dx = (dx / dist) * force
        dy = (dy / dist) * force
        a.vx -= dx; a.vy -= dy
        b.vx += dx; b.vy += dy
      }
    }
    // Attraction along edges
    for (const e of edges) {
      const a = nodeById.get(e.source)
      const b = nodeById.get(e.target)
      if (!a || !b) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.sqrt(dx * dx + dy * dy) || 1
      const force = (dist - 100) * 0.005 * e.weight
      const fx = (dx / dist) * force
      const fy = (dy / dist) * force
      a.vx += fx; a.vy += fy
      b.vx -= fx; b.vy -= fy
    }
    // Centering force
    for (const n of nodes) {
      n.vx += (cx - n.x) * 0.005
      n.vy += (cy - n.y) * 0.005
    }
    // Apply velocity with damping
    const damping = 0.85
    for (const n of nodes) {
      n.vx *= damping; n.vy *= damping
      n.x += n.vx; n.y += n.vy
      // Keep within bounds
      n.x = Math.max(30, Math.min(width - 30, n.x))
      n.y = Math.max(30, Math.min(height - 30, n.y))
    }
  }
}

function nodeRadius(rank: number): number {
  if (rank <= 1) return 28
  if (rank <= 3) return 22
  if (rank <= 10) return 17
  if (rank <= 20) return 13
  return 10
}

export default function KnowledgeGraph() {
  const [entities, setEntities] = useState<EntityData[]>([])
  const [narrative, setNarrative] = useState<NarrativeData | null>(null)
  const [events, setEvents] = useState<TimelineEvent[]>([])
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [hoveredEvent, setHoveredEvent] = useState<number | null>(null)
  const [mounted, setMounted] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const [graphData, setGraphData] = useState<{ nodes: GraphNode[]; edges: GraphEdge[] }>({ nodes: [], edges: [] })

  const SVG_W = 800, SVG_H = 500

  // Fetch data
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 100)

    async function fetchData() {
      try {
        const [entRes, narrRes, evtRes] = await Promise.allSettled([
          fetch(`${API}/api/atlas/knowledge/correlations`),
          fetch(`${API}/api/atlas/knowledge/narrative`),
          fetch(`${API}/api/atlas/knowledge/events?days=30`),
        ])

        let entData = MOCK_ENTITIES
        let narrData = MOCK_NARRATIVE
        let evtData = MOCK_EVENTS

        if (entRes.status === 'fulfilled' && entRes.value.ok) {
          const json = await entRes.value.json()
          if (Array.isArray(json) && json.length > 0) entData = json
        }
        if (narrRes.status === 'fulfilled' && narrRes.value.ok) {
          const json = await narrRes.value.json()
          if (json.narrative) narrData = json
        }
        if (evtRes.status === 'fulfilled' && evtRes.value.ok) {
          const json = await evtRes.value.json()
          if (Array.isArray(json) && json.length > 0) evtData = json
        }

        setEntities(entData)
        setNarrative(narrData)
        setEvents(evtData)

        const graph = buildGraph(entData)
        runSimulation(graph.nodes, graph.edges, SVG_W, SVG_H)
        setGraphData(graph)
      } catch {
        setEntities(MOCK_ENTITIES)
        setNarrative(MOCK_NARRATIVE)
        setEvents(MOCK_EVENTS)
        const graph = buildGraph(MOCK_ENTITIES)
        runSimulation(graph.nodes, graph.edges, SVG_W, SVG_H)
        setGraphData(graph)
      }
    }

    fetchData()
    return () => clearTimeout(t)
  }, [])

  const nodeById = new Map<string, GraphNode>()
  for (const n of graphData.nodes) nodeById.set(n.id, n)

  const selectedEntity = entities.find(e => e.entity.name === selectedNode) || null
  const selectedGraphNode = selectedNode ? nodeById.get(selectedNode) : null

  const connectedNodes = new Set<string>()
  const connectedEdges = new Set<number>()
  if (selectedNode) {
    for (let i = 0; i < graphData.edges.length; i++) {
      const e = graphData.edges[i]
      if (e.source === selectedNode || e.target === selectedNode) {
        connectedNodes.add(e.source)
        connectedNodes.add(e.target)
        connectedEdges.add(i)
      }
    }
    connectedNodes.add(selectedNode)
  }

  const handleNodeClick = useCallback((id: string) => {
    setSelectedNode(prev => prev === id ? null : id)
  }, [])

  const sentimentColor = (s: number) => s >= 0.5 ? G : s >= 0 ? A : R
  const impactColor = (s: number) => s >= 0 ? G : R

  const relatedEvents = selectedNode
    ? (narrative?.recent_events || []).filter(ev => ev.entities.includes(selectedNode))
    : []

  return (
    <div style={{
      minHeight: '100vh', background: BG, color: '#e2e8f0',
      fontFamily: "'Inter', -apple-system, sans-serif",
      opacity: mounted ? 1 : 0, transition: 'opacity 0.5s ease',
    }}>
      {/* Header */}
      <div style={{
        padding: '20px 24px', borderBottom: `1px solid ${BD}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 10, height: 10, borderRadius: '50%', background: G,
            boxShadow: `0 0 8px ${G}80`,
          }} />
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: 2, color: '#fff' }}>
            ATLAS KNOWLEDGE GRAPH
          </span>
          <span style={{
            background: `${B}22`, color: B, fontSize: 12, fontWeight: 600,
            padding: '3px 10px', borderRadius: 20, border: `1px solid ${B}44`,
          }}>
            {graphData.nodes.length} ENTITIES
          </span>
        </div>
        <a href="/portal" style={{
          color: '#64748b', fontSize: 13, textDecoration: 'none',
        }}>Back to Portal</a>
      </div>

      {/* Main area */}
      <div style={{ display: 'flex', padding: 16, gap: 16 }}>
        {/* Left — Graph */}
        <div style={{
          flex: '2 1 0%', background: CD, border: `1px solid ${BD}`,
          borderRadius: 10, padding: 16, minHeight: 520,
        }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <defs>
              <radialGradient id="glow-g" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={G} stopOpacity="0.3" />
                <stop offset="100%" stopColor={G} stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Edges */}
            {graphData.edges.map((e, i) => {
              const s = nodeById.get(e.source)
              const t = nodeById.get(e.target)
              if (!s || !t) return null
              const isHighlighted = selectedNode ? connectedEdges.has(i) : true
              const dimmed = selectedNode && !connectedEdges.has(i)
              let stroke = '#3b4a64'
              let dashArray = 'none'
              if (e.type === 'competes_with') { stroke = R; dashArray = '6,4' }
              else if (e.type === 'built_on') { stroke = B; dashArray = '2,3' }
              return (
                <line
                  key={`edge-${i}`}
                  x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                  stroke={stroke}
                  strokeWidth={isHighlighted ? 1.5 : 0.8}
                  strokeOpacity={dimmed ? 0.1 : e.weight * 0.7}
                  strokeDasharray={dashArray}
                />
              )
            })}

            {/* Nodes */}
            {graphData.nodes.map(n => {
              const r = nodeRadius(n.market_cap_rank)
              const color = CATEGORY_COLORS[n.category] || '#64748b'
              const isSelected = selectedNode === n.id
              const isConnected = connectedNodes.has(n.id)
              const dimmed = selectedNode && !isConnected
              return (
                <g
                  key={n.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleNodeClick(n.id)}
                >
                  {/* Glow ring for selected */}
                  {isSelected && (
                    <circle cx={n.x} cy={n.y} r={r + 8} fill="none"
                      stroke={color} strokeWidth={2} strokeOpacity={0.5}>
                      <animate attributeName="r" values={`${r + 6};${r + 12};${r + 6}`}
                        dur="2s" repeatCount="indefinite" />
                      <animate attributeName="stroke-opacity" values="0.5;0.2;0.5"
                        dur="2s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <circle
                    cx={n.x} cy={n.y} r={r}
                    fill={color}
                    fillOpacity={dimmed ? 0.15 : 0.85}
                    stroke={isSelected ? '#fff' : color}
                    strokeWidth={isSelected ? 2.5 : 1}
                    strokeOpacity={dimmed ? 0.2 : 0.9}
                  />
                  <text
                    x={n.x} y={n.y + 1}
                    textAnchor="middle" dominantBaseline="middle"
                    fill={dimmed ? '#334155' : '#fff'}
                    fontSize={r > 16 ? 10 : 8}
                    fontWeight={700}
                    fontFamily="Inter, sans-serif"
                    style={{ pointerEvents: 'none' }}
                  >
                    {n.id}
                  </text>
                </g>
              )
            })}
          </svg>

          {/* Legend */}
          <div style={{
            display: 'flex', gap: 16, marginTop: 12, flexWrap: 'wrap',
            fontSize: 11, color: '#64748b',
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 20, height: 2, background: '#3b4a64', display: 'inline-block' }} />
              correlates_with
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 20, height: 2, background: R, display: 'inline-block', borderTop: `2px dashed ${R}` }} />
              competes_with
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 20, height: 2, background: B, display: 'inline-block', borderTop: `2px dotted ${B}` }} />
              built_on
            </span>
            {Object.entries(CATEGORY_COLORS).slice(0, 5).map(([cat, color]) => (
              <span key={cat} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
                {cat.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        </div>

        {/* Right — Detail Panel */}
        <div style={{
          flex: '1 1 0%', background: CD, border: `1px solid ${BD}`,
          borderRadius: 10, padding: 16, minHeight: 520,
          overflowY: 'auto', maxHeight: 'calc(100vh - 200px)',
        }}>
          {!selectedNode && narrative ? (
            <>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 12, letterSpacing: 1 }}>
                MARKET NARRATIVE
              </div>

              {/* Sentiment */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16,
                padding: 12, background: `${BG}`, borderRadius: 8, border: `1px solid ${BD}`,
              }}>
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: `${sentimentColor(narrative.overall_sentiment)}18`,
                  border: `2px solid ${sentimentColor(narrative.overall_sentiment)}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, fontWeight: 700, color: sentimentColor(narrative.overall_sentiment),
                }}>
                  {(narrative.overall_sentiment * 100).toFixed(0)}
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Overall Sentiment</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: sentimentColor(narrative.overall_sentiment) }}>
                    {narrative.overall_sentiment >= 0.5 ? 'Bullish' : narrative.overall_sentiment >= 0 ? 'Neutral' : 'Bearish'}
                  </div>
                </div>
              </div>

              {/* Narrative text */}
              <div style={{
                fontSize: 13, lineHeight: 1.6, color: '#94a3b8', marginBottom: 20,
                padding: 12, background: BG, borderRadius: 8, border: `1px solid ${BD}`,
              }}>
                {narrative.narrative}
              </div>

              {/* Recent events */}
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 8 }}>
                Recent Events
              </div>
              {narrative.recent_events.map((ev, i) => (
                <div key={i} style={{
                  padding: '10px 12px', marginBottom: 8,
                  background: BG, borderRadius: 8, border: `1px solid ${BD}`,
                  borderLeft: `3px solid ${impactColor(ev.impact_score)}`,
                }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    marginBottom: 4,
                  }}>
                    <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase' }}>
                      {ev.event_type}
                    </span>
                    <span style={{
                      fontSize: 11, fontWeight: 600,
                      color: impactColor(ev.impact_score),
                      background: `${impactColor(ev.impact_score)}15`,
                      padding: '2px 8px', borderRadius: 10,
                    }}>
                      {ev.impact_score > 0 ? '+' : ''}{(ev.impact_score * 100).toFixed(0)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#cbd5e1' }}>{ev.description}</div>
                  <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                    {ev.entities.map(ent => (
                      <span key={ent} style={{
                        fontSize: 10, padding: '1px 6px', borderRadius: 4,
                        background: `${B}22`, color: B, border: `1px solid ${B}33`,
                        cursor: 'pointer',
                      }} onClick={() => setSelectedNode(ent)}>
                        {ent}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </>
          ) : selectedNode && selectedGraphNode ? (
            <>
              {/* Entity detail */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{
                  width: 42, height: 42, borderRadius: '50%',
                  background: CATEGORY_COLORS[selectedGraphNode.category] || '#64748b',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, fontWeight: 700, color: '#fff',
                }}>
                  {selectedNode}
                </div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>{selectedNode}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {selectedGraphNode.category.replace(/_/g, ' ')} &middot; Rank #{selectedGraphNode.market_cap_rank}
                  </div>
                </div>
                <div style={{ marginLeft: 'auto', cursor: 'pointer', color: '#64748b', fontSize: 18 }}
                  onClick={() => setSelectedNode(null)}>
                  x
                </div>
              </div>

              {/* Properties */}
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 8 }}>Properties</div>
              <div style={{
                padding: 12, background: BG, borderRadius: 8, border: `1px solid ${BD}`,
                marginBottom: 16,
              }}>
                {Object.entries(selectedGraphNode.properties).map(([k, v]) => (
                  <div key={k} style={{
                    display: 'flex', justifyContent: 'space-between', padding: '4px 0',
                    fontSize: 12, borderBottom: `1px solid ${BD}`,
                  }}>
                    <span style={{ color: '#64748b' }}>{k.replace(/_/g, ' ')}</span>
                    <span style={{
                      color: typeof v === 'number' && k.includes('change')
                        ? (v as number) >= 0 ? G : R
                        : '#cbd5e1',
                      fontWeight: 600,
                    }}>
                      {typeof v === 'number' && k.includes('change') ? `${(v as number) > 0 ? '+' : ''}${v}%`
                        : typeof v === 'number' && k.includes('price') ? `$${(v as number).toLocaleString()}`
                        : String(v)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Relationships */}
              {selectedEntity && (
                <>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 8 }}>
                    Relationships ({selectedEntity.relationships.length})
                  </div>
                  {(['correlates_with', 'competes_with', 'built_on'] as const).map(relType => {
                    const rels = selectedEntity.relationships.filter(r => r.type === relType)
                    if (rels.length === 0) return null
                    return (
                      <div key={relType} style={{ marginBottom: 12 }}>
                        <div style={{
                          fontSize: 11, color: relType === 'competes_with' ? R : relType === 'built_on' ? B : '#64748b',
                          fontWeight: 600, marginBottom: 4, textTransform: 'uppercase',
                        }}>
                          {relType.replace(/_/g, ' ')}
                        </div>
                        {rels.map(r => (
                          <div
                            key={r.target}
                            style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                              padding: '6px 10px', marginBottom: 4,
                              background: BG, borderRadius: 6, border: `1px solid ${BD}`,
                              cursor: 'pointer',
                            }}
                            onClick={() => setSelectedNode(r.target)}
                          >
                            <span style={{ fontSize: 12, color: '#cbd5e1', fontWeight: 600 }}>{r.target}</span>
                            <div style={{
                              width: 50, height: 4, background: '#1e293b', borderRadius: 2, overflow: 'hidden',
                            }}>
                              <div style={{
                                width: `${r.weight * 100}%`, height: '100%',
                                background: relType === 'competes_with' ? R : relType === 'built_on' ? B : G,
                                borderRadius: 2,
                              }} />
                            </div>
                            <span style={{ fontSize: 10, color: '#64748b', width: 30, textAlign: 'right' }}>
                              {(r.weight * 100).toFixed(0)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    )
                  })}
                </>
              )}

              {/* Related events */}
              {relatedEvents.length > 0 && (
                <>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 8, marginTop: 8 }}>
                    Related Events
                  </div>
                  {relatedEvents.map((ev, i) => (
                    <div key={i} style={{
                      padding: '8px 10px', marginBottom: 6,
                      background: BG, borderRadius: 6, border: `1px solid ${BD}`,
                      borderLeft: `3px solid ${impactColor(ev.impact_score)}`,
                    }}>
                      <div style={{ fontSize: 12, color: '#cbd5e1' }}>{ev.description}</div>
                      <span style={{
                        fontSize: 10, color: impactColor(ev.impact_score), fontWeight: 600,
                      }}>
                        Impact: {ev.impact_score > 0 ? '+' : ''}{(ev.impact_score * 100).toFixed(0)}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </>
          ) : (
            <div style={{ color: '#475569', fontSize: 13, textAlign: 'center', marginTop: 60 }}>
              Loading...
            </div>
          )}
        </div>
      </div>

      {/* Bottom — Events Timeline */}
      <div style={{
        margin: '0 16px 16px', background: CD, border: `1px solid ${BD}`,
        borderRadius: 10, padding: 16,
      }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 12, letterSpacing: 1 }}>
          EVENTS TIMELINE
        </div>
        <div style={{ position: 'relative', height: 80 }}>
          {/* Timeline line */}
          <div style={{
            position: 'absolute', top: 30, left: 20, right: 20,
            height: 2, background: BD,
          }} />

          {/* Events */}
          {events.map((ev, i) => {
            const pct = events.length > 1
              ? 20 + ((events.length - 1 - i) / (events.length - 1)) * (100 - 40)
              : 50
            const isHovered = hoveredEvent === i
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: `${pct}%`,
                  top: 22,
                  transform: 'translateX(-50%)',
                  cursor: 'pointer',
                  zIndex: isHovered ? 10 : 1,
                }}
                onMouseEnter={() => setHoveredEvent(i)}
                onMouseLeave={() => setHoveredEvent(null)}
                onClick={() => {
                  if (ev.entities.length > 0) setSelectedNode(ev.entities[0])
                }}
              >
                {/* Dot */}
                <div style={{
                  width: isHovered ? 16 : 12,
                  height: isHovered ? 16 : 12,
                  borderRadius: '50%',
                  background: impactColor(ev.impact_score),
                  border: `2px solid ${isHovered ? '#fff' : 'transparent'}`,
                  boxShadow: isHovered ? `0 0 12px ${impactColor(ev.impact_score)}80` : 'none',
                  transition: 'all 0.15s ease',
                  margin: '0 auto',
                }} />

                {/* Date label */}
                <div style={{
                  fontSize: 9, color: '#475569', textAlign: 'center', marginTop: 6,
                  whiteSpace: 'nowrap',
                }}>
                  {ev.timestamp ? new Date(ev.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                </div>

                {/* Hover tooltip */}
                {isHovered && (
                  <div style={{
                    position: 'absolute', bottom: 46, left: '50%',
                    transform: 'translateX(-50%)',
                    background: '#0f172a', border: `1px solid ${BD}`,
                    borderRadius: 8, padding: '8px 12px',
                    minWidth: 200, maxWidth: 280,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                    zIndex: 100,
                  }}>
                    <div style={{
                      fontSize: 10, color: impactColor(ev.impact_score),
                      fontWeight: 600, textTransform: 'uppercase', marginBottom: 4,
                    }}>
                      {ev.event_type} &middot; Impact {ev.impact_score > 0 ? '+' : ''}{(ev.impact_score * 100).toFixed(0)}
                    </div>
                    <div style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.4 }}>
                      {ev.description}
                    </div>
                    <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                      {ev.entities.map(ent => (
                        <span key={ent} style={{
                          fontSize: 9, padding: '1px 5px', borderRadius: 3,
                          background: `${B}22`, color: B,
                        }}>
                          {ent}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
