import { useState } from 'react'

const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538'
const P = '#a855f7', CY = '#06b6d4', GY = '#64748b'

const box: React.CSSProperties = { background: CD, border: `1px solid ${BD}`, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)' }
const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', monospace" }
const label: React.CSSProperties = { fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }

const ALLOCATIONS = [
  { name: 'BTC', pct: 40, value: 4339, color: B, subs: null },
  { name: 'SOL', pct: 20, value: 2169, color: P, subs: null },
  { name: 'ETH', pct: 15, value: 1627, color: CY, subs: null },
  { name: 'AI Tokens', pct: 10, value: 1085, color: A, subs: [{ name: 'FET', pct: 4 }, { name: 'RENDER', pct: 3 }, { name: 'TAO', pct: 3 }] },
  { name: 'Other', pct: 5, value: 542, color: GY, subs: [{ name: 'ARB' }, { name: 'LINK' }, { name: 'OP' }] },
  { name: 'Cash', pct: 10, value: 1085, color: G, subs: null },
]

const SECTORS = [
  { name: 'Layer 1s', pct: 75 },
  { name: 'DeFi', pct: 5 },
  { name: 'AI/ML', pct: 10 },
  { name: 'Memes', pct: 0 },
  { name: 'Cash', pct: 10 },
]

const CORR_ASSETS = ['BTC', 'ETH', 'SOL', 'ARB', 'FET']
const CORR_MATRIX: Record<string, Record<string, number>> = {
  BTC:  { BTC: 1.00, ETH: 0.87, SOL: 0.72, ARB: 0.81, FET: 0.45 },
  ETH:  { BTC: 0.87, ETH: 1.00, SOL: 0.68, ARB: 0.76, FET: 0.52 },
  SOL:  { BTC: 0.72, ETH: 0.68, SOL: 1.00, ARB: 0.58, FET: 0.61 },
  ARB:  { BTC: 0.81, ETH: 0.76, SOL: 0.58, ARB: 1.00, FET: 0.39 },
  FET:  { BTC: 0.45, ETH: 0.52, SOL: 0.61, ARB: 0.39, FET: 1.00 },
}

const REBALANCE = [
  { asset: 'BTC', target: 30, actual: 40, action: 'REDUCE', delta: 10 },
  { asset: 'ETH', target: 20, actual: 15, action: 'ADD', delta: 5 },
  { asset: 'SOL', target: 15, actual: 20, action: 'REDUCE', delta: 5 },
  { asset: 'Cash', target: 15, actual: 10, action: 'ADD', delta: 5 },
  { asset: 'AI', target: 10, actual: 10, action: 'HOLD', delta: 0 },
  { asset: 'Other', target: 10, actual: 5, action: 'ADD', delta: 5 },
]

const PERF = [
  { label: '30d', value: 9800 },
  { label: '25d', value: 10200 },
  { label: '20d', value: 9600 },
  { label: '15d', value: 10100 },
  { label: '10d', value: 10500 },
  { label: 'Now', value: 10847 },
]

const EVENTS = [
  { text: 'Rebalanced \u2014 reduced BTC 5%', ago: '3d ago' },
  { text: 'Added ETH position', ago: '5d ago' },
  { text: 'Cash reserve topped up', ago: '7d ago' },
  { text: 'Correlation alert triggered', ago: '8d ago' },
  { text: 'Monthly review completed', ago: '12d ago' },
]

function corrColor(v: number): string {
  if (v >= 0.85) return 'rgba(239,68,68,0.35)'
  if (v >= 0.8) return 'rgba(239,68,68,0.25)'
  if (v >= 0.5) return 'rgba(245,158,11,0.2)'
  return 'rgba(34,197,94,0.15)'
}

function corrText(v: number): string {
  if (v >= 0.8) return R
  if (v >= 0.5) return A
  return G
}

export default function PortfolioManager() {
  const [hovered, setHovered] = useState<string | null>(null)

  const perfMin = Math.min(...PERF.map(p => p.value))
  const perfMax = Math.max(...PERF.map(p => p.value))
  const perfRange = perfMax - perfMin || 1
  const startVal = PERF[0].value

  return (
    <div style={{ height: '100vh', width: '100vw', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 24px', borderBottom: `1px solid ${BD}`, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.08em', ...mono }}>ATLAS PORTFOLIO MANAGER</span>
          <span style={{ fontSize: 10, padding: '3px 10px', background: 'rgba(26,143,255,0.15)', color: B, border: `1px solid rgba(26,143,255,0.3)`, borderRadius: 4, fontWeight: 600, letterSpacing: '0.05em' }}>INSTITUTIONAL GRADE</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ ...label }}>Total Value</div>
            <div style={{ fontSize: 20, fontWeight: 700, ...mono }}>$10,847.23</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ ...label }}>24h Change</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: G, ...mono }}>+$127.40 (+1.18%)</div>
          </div>
        </div>
      </div>

      {/* Main 3-Column Grid */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, padding: 12, overflow: 'hidden', minHeight: 0 }}>

        {/* LEFT COLUMN — Allocation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden', minHeight: 0 }}>

          {/* Allocation Donut / Bar */}
          <div style={{ ...box, padding: 14, flexShrink: 0 }}>
            <div style={{ ...label, marginBottom: 10 }}>Portfolio Allocation</div>
            {/* Stacked bar */}
            <div style={{ display: 'flex', height: 28, borderRadius: 6, overflow: 'hidden', marginBottom: 12 }}>
              {ALLOCATIONS.map(a => (
                <div
                  key={a.name}
                  onMouseEnter={() => setHovered(a.name)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    width: `${a.pct}%`,
                    background: hovered === a.name ? a.color : `${a.color}cc`,
                    transition: 'all 0.2s',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 9, fontWeight: 700, color: '#fff', letterSpacing: '0.03em',
                    cursor: 'default',
                  }}
                >
                  {a.pct >= 10 ? `${a.pct}%` : ''}
                </div>
              ))}
            </div>
            {/* Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ALLOCATIONS.map(a => (
                <div key={a.name}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 2, background: a.color, flexShrink: 0 }} />
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{a.name}</span>
                      <span style={{ fontSize: 11, color: '#64748b' }}>{a.pct}%</span>
                    </div>
                    <span style={{ fontSize: 12, ...mono, color: '#94a3b8' }}>${a.value.toLocaleString()}</span>
                  </div>
                  {a.subs && (
                    <div style={{ marginLeft: 18, marginTop: 2, display: 'flex', gap: 8 }}>
                      {a.subs.map(s => (
                        <span key={s.name} style={{ fontSize: 10, color: '#64748b' }}>
                          {s.name}{'pct' in s ? ` ${s.pct}%` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Sector Exposure */}
          <div style={{ ...box, padding: 14, flexShrink: 0 }}>
            <div style={{ ...label, marginBottom: 8 }}>Sector Exposure</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {SECTORS.map(s => (
                <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 11, width: 60, color: '#94a3b8' }}>{s.name}</span>
                  <div style={{ flex: 1, height: 6, background: '#1a2538', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${s.pct}%`, height: '100%', background: s.pct === 0 ? 'transparent' : s.pct >= 50 ? B : s.pct >= 10 ? A : G, borderRadius: 3, transition: 'width 0.3s' }} />
                  </div>
                  <span style={{ fontSize: 11, ...mono, width: 32, textAlign: 'right', color: '#94a3b8' }}>{s.pct}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Atlas Recommendations */}
          <div style={{ ...box, padding: 14, flex: 1, overflow: 'auto', minHeight: 0 }}>
            <div style={{ ...label, marginBottom: 8 }}>Atlas Recommendations</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { icon: '\u26a0\ufe0f', text: 'Portfolio risk elevated \u2014 3 correlated positions', color: A },
                { icon: '\ud83d\udcc9', text: 'Reduce BTC allocation by 10% \u2014 overweight vs target', color: R },
                { icon: '\ud83d\udca1', text: 'Consider adding uncorrelated asset (ATOM, DOT)', color: B },
                { icon: '\ud83d\udcb0', text: 'Cash reserve below recommended 15% minimum', color: A },
              ].map((r, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, padding: '8px 10px', background: `${r.color}08`, border: `1px solid ${r.color}22`, borderRadius: 6, fontSize: 11, lineHeight: 1.4, alignItems: 'flex-start' }}>
                  <span style={{ flexShrink: 0 }}>{r.icon}</span>
                  <span style={{ color: '#cbd5e1' }}>{r.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER COLUMN — Risk Analysis */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden', minHeight: 0 }}>

          {/* Risk Metrics */}
          <div style={{ ...box, padding: 14, flexShrink: 0 }}>
            <div style={{ ...label, marginBottom: 10 }}>Risk Metrics</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { name: 'Portfolio Beta', value: '1.24', sub: 'vs BTC', color: A },
                { name: 'Max Drawdown (30d)', value: '-8.2%', sub: '', color: R },
                { name: 'Value at Risk (95%)', value: '-$542', sub: '', color: R },
                { name: 'Sharpe Ratio', value: '1.45', sub: '', color: G },
                { name: 'Sortino Ratio', value: '1.89', sub: '', color: G },
                { name: 'Volatility (30d)', value: '18.4%', sub: '', color: A },
              ].map((m, i) => (
                <div key={i} style={{ padding: '8px 10px', background: `${m.color}08`, border: `1px solid ${m.color}18`, borderRadius: 6 }}>
                  <div style={{ fontSize: 10, color: '#64748b', marginBottom: 2 }}>{m.name}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                    <span style={{ fontSize: 16, fontWeight: 700, color: m.color, ...mono }}>{m.value}</span>
                    {m.sub && <span style={{ fontSize: 9, color: '#64748b' }}>{m.sub}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Correlation Matrix */}
          <div style={{ ...box, padding: 14, flex: 1, minHeight: 0, overflow: 'auto' }}>
            <div style={{ ...label, marginBottom: 10 }}>Correlation Matrix</div>
            <div style={{ display: 'grid', gridTemplateColumns: `40px repeat(${CORR_ASSETS.length}, 1fr)`, gap: 2 }}>
              {/* Header row */}
              <div />
              {CORR_ASSETS.map(a => (
                <div key={a} style={{ fontSize: 9, fontWeight: 700, textAlign: 'center', padding: '4px 0', color: '#94a3b8', ...mono }}>{a}</div>
              ))}
              {/* Data rows */}
              {CORR_ASSETS.map(row => (
                <>
                  <div key={`${row}-label`} style={{ fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', color: '#94a3b8', ...mono }}>{row}</div>
                  {CORR_ASSETS.map(col => {
                    const v = CORR_MATRIX[row][col]
                    const isDiag = row === col
                    return (
                      <div key={`${row}-${col}`} style={{
                        textAlign: 'center', padding: '6px 2px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                        background: isDiag ? 'rgba(255,255,255,0.05)' : corrColor(v),
                        color: isDiag ? '#475569' : corrText(v),
                        ...mono,
                      }}>
                        {v.toFixed(2)}
                      </div>
                    )
                  })}
                </>
              ))}
            </div>
          </div>

          {/* Concentration Risk */}
          <div style={{ ...box, padding: 14, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ ...label }}>Concentration Risk</div>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#000', background: A, padding: '2px 8px', borderRadius: 3, letterSpacing: '0.05em' }}>ELEVATED</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11, color: '#94a3b8' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                <span style={{ color: R, flexShrink: 0 }}>{'\u25cf'}</span>
                <span>TOP 2 assets = <strong style={{ color: '#e2e8f0' }}>60%</strong> of portfolio &mdash; HIGH concentration</span>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                <span style={{ color: A, flexShrink: 0 }}>{'\u25cf'}</span>
                <span>Single asset max: <strong style={{ color: '#e2e8f0' }}>40%</strong> (BTC) &mdash; exceeds 30% guideline</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, padding: '6px 10px', background: 'rgba(245,158,11,0.08)', borderRadius: 6, border: `1px solid ${A}22` }}>
                <span style={{ fontSize: 10, color: '#64748b' }}>Diversification Score</span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                  <span style={{ fontSize: 16, fontWeight: 700, color: A, ...mono }}>42</span>
                  <span style={{ fontSize: 10, color: '#64748b' }}>/100</span>
                </div>
              </div>
              <div style={{ fontSize: 9, color: '#475569', textAlign: 'center' }}>Needs improvement</div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN — Rebalancing & History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden', minHeight: 0 }}>

          {/* Rebalance Suggestions */}
          <div style={{ ...box, padding: 14, flexShrink: 0 }}>
            <div style={{ ...label, marginBottom: 10 }}>Rebalance Suggestions</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 50px 50px 70px', gap: 0, fontSize: 10 }}>
              {/* Header */}
              {['Asset', 'Target', 'Actual', 'Action'].map(h => (
                <div key={h} style={{ padding: '4px 6px', color: '#475569', fontWeight: 600, borderBottom: `1px solid ${BD}`, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: 9 }}>{h}</div>
              ))}
              {/* Rows */}
              {REBALANCE.map(r => {
                const ac = r.action === 'REDUCE' ? R : r.action === 'ADD' ? G : '#475569'
                return (
                  <>
                    <div key={`${r.asset}-name`} style={{ padding: '6px', fontWeight: 600, fontSize: 11, ...mono, borderBottom: `1px solid ${BD}10` }}>{r.asset}</div>
                    <div key={`${r.asset}-target`} style={{ padding: '6px', color: '#64748b', ...mono, fontSize: 11, borderBottom: `1px solid ${BD}10` }}>{r.target}%</div>
                    <div key={`${r.asset}-actual`} style={{ padding: '6px', color: '#94a3b8', ...mono, fontSize: 11, borderBottom: `1px solid ${BD}10` }}>{r.actual}%</div>
                    <div key={`${r.asset}-action`} style={{ padding: '6px', borderBottom: `1px solid ${BD}10` }}>
                      <span style={{ fontSize: 9, fontWeight: 700, color: ac, background: `${ac}15`, padding: '2px 6px', borderRadius: 3, ...mono }}>
                        {r.action} {r.delta > 0 ? `${r.delta}%` : ''}
                      </span>
                    </div>
                  </>
                )
              })}
            </div>
            <button style={{
              marginTop: 12, width: '100%', padding: '10px 0', background: B, color: '#fff', border: 'none',
              borderRadius: 6, fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: "'Inter',sans-serif",
            }}>
              Execute Rebalance
            </button>
            <div style={{ textAlign: 'center', fontSize: 9, color: '#475569', marginTop: 4 }}>Atlas will prepare trades</div>
          </div>

          {/* Performance Timeline */}
          <div style={{ ...box, padding: 14, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ ...label, marginBottom: 10 }}>Portfolio Performance (30d)</div>
            <div style={{ flex: 1, position: 'relative', minHeight: 80 }}>
              {/* SVG chart */}
              <svg viewBox="0 0 300 100" style={{ width: '100%', height: '100%' }} preserveAspectRatio="none">
                {/* Start line */}
                <line x1="0" y1={`${100 - ((startVal - perfMin) / perfRange) * 80 - 10}`} x2="300" y2={`${100 - ((startVal - perfMin) / perfRange) * 80 - 10}`} stroke="#334155" strokeWidth="0.5" strokeDasharray="4 3" />
                {/* Line path */}
                <polyline
                  fill="none" stroke={B} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
                  points={PERF.map((p, i) => `${(i / (PERF.length - 1)) * 280 + 10},${100 - ((p.value - perfMin) / perfRange) * 80 - 10}`).join(' ')}
                />
                {/* Dots */}
                {PERF.map((p, i) => {
                  const x = (i / (PERF.length - 1)) * 280 + 10
                  const y = 100 - ((p.value - perfMin) / perfRange) * 80 - 10
                  const aboveStart = p.value >= startVal
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r="4" fill={aboveStart ? G : R} stroke={BG} strokeWidth="1.5" />
                      <text x={x} y={y - 8} textAnchor="middle" fill="#94a3b8" fontSize="7" fontFamily="'JetBrains Mono', monospace">${(p.value / 1000).toFixed(1)}k</text>
                      <text x={x} y="98" textAnchor="middle" fill="#475569" fontSize="6" fontFamily="'Inter', sans-serif">{p.label}</text>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>

          {/* Portfolio Events */}
          <div style={{ ...box, padding: 14, flexShrink: 0 }}>
            <div style={{ ...label, marginBottom: 8 }}>Portfolio Events</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {EVENTS.map((e, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 0', borderBottom: i < EVENTS.length - 1 ? `1px solid ${BD}40` : 'none' }}>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>{e.text}</span>
                  <span style={{ fontSize: 9, color: '#475569', ...mono, flexShrink: 0, marginLeft: 8 }}>{e.ago}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar — Atlas Insight */}
      <div style={{ padding: '10px 24px', borderTop: `1px solid ${BD}`, background: `${B}08`, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: B, flexShrink: 0, boxShadow: `0 0 8px ${B}` }} />
        <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.5 }}>
          <span style={{ fontWeight: 700, color: B, marginRight: 6 }}>Atlas Insight:</span>
          Your portfolio is 75% Layer 1 tokens with 0.87 BTC/ETH correlation. A 10% BTC correction would likely result in a ~$800 portfolio drawdown. Consider diversifying into uncorrelated sectors.
        </div>
      </div>
    </div>
  )
}
