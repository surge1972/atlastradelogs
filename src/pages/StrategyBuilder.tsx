import { useState } from 'react'

const B = '#1a8fff'
const G = '#22c55e'
const PURPLE = '#8b5cf6'
const ORANGE = '#f59e0b'
const RED = '#ef4444'
const PINK = '#ec4899'
const CYAN = '#06b6d4'
const BG = '#0a0e17'
const CARD = '#0f1420'
const BORDER = '#2a3344'

const CONDITION_CATEGORIES = [
  { id: 'price', label: 'Price Action', icon: 'M3 17l4-4 4 4 4-8 5 6', color: B, conditions: ['Price Above MA', 'Price Below MA', 'Breakout High', 'Breakdown Low', 'New ATH', 'Gap Up', 'Gap Down', 'Inside Bar'] },
  { id: 'indicators', label: 'Indicators', icon: 'M4 20h2v-6h-2v6zm5 0h2v-10h-2v10zm5 0h2v-14h-2v14zm5 0h2v-8h-2v8z', color: PURPLE, conditions: ['RSI Oversold (<30)', 'RSI Overbought (>70)', 'MACD Cross Up', 'MACD Cross Down', 'EMA Cross', 'Bollinger Squeeze', 'Stoch RSI Cross', 'ADX Trend'] },
  { id: 'volume', label: 'Volume & Flow', icon: 'M4 20h2v-8h-2v8zm5 0h2v-14h-2v14zm5 0h2v-6h-2v6zm5 0h2v-10h-2v10z', color: ORANGE, conditions: ['Volume Spike (3x)', 'Smart Money Buy', 'Whale Alert', 'Exchange Outflow', 'OI Increase', 'Funding Rate Low', 'Liquidation Cluster', 'CVD Divergence'] },
  { id: 'social', label: 'Social & News', icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9', color: G, conditions: ['Sentiment Spike', 'Trending on X', 'News Catalyst', 'KOL Mention', 'Fear & Greed Shift', 'Narrative Rotation'] },
  { id: 'risk', label: 'Risk & Size', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', color: RED, conditions: ['Max Risk 2%', 'Max Risk 5%', 'Kelly Criterion', 'Correlation Check', 'Drawdown Limit', 'Portfolio Weight'] },
  { id: 'custom', label: 'Custom Signal', icon: 'M12 5v14m-7-7h14', color: CYAN, conditions: ['Webhook Signal', 'API Trigger', 'Time-Based', 'Custom Formula'] },
]

const FLOW_NODES = [
  { id: 'start', label: 'Start: Monitor Buy', x: 50, y: 20, color: B },
  { id: 'check_entry', label: 'Check Entry Dip', x: 30, y: 80, color: PURPLE },
  { id: 'check_guard', label: 'Check Guard', x: 70, y: 80, color: ORANGE },
  { id: 'buy_timer', label: 'Buy Timer', x: 50, y: 140, color: G },
  { id: 'risk_check', label: 'Risk Check', x: 30, y: 200, color: RED },
  { id: 'take_trade', label: 'Take Trade', x: 70, y: 200, color: G },
  { id: 'exit', label: 'Exit Score', x: 50, y: 260, color: PINK },
]

const TEMPLATES = [
  { id: 'smart_money', label: 'Smart Money Hunter', desc: 'Follow whale wallets and smart money flows', winRate: 64, trades: 142, pnl: '+34.2%', color: B },
  { id: 'narrative', label: 'Narrative Slider', desc: 'Ride trending narratives and sector rotation', winRate: 58, trades: 89, pnl: '+21.7%', color: PURPLE },
  { id: 'dip_buyer', label: 'Dip Buyer', desc: 'Buy oversold dips with volume confirmation', winRate: 71, trades: 203, pnl: '+42.1%', color: G },
  { id: 'big_runner', label: 'Big Runner', desc: 'Catch momentum breakouts early with tight stops', winRate: 45, trades: 67, pnl: '+18.9%', color: ORANGE },
  { id: 'alt_risk', label: 'Alt Risk Hunter', desc: 'Calculated altcoin risk with position sizing', winRate: 52, trades: 124, pnl: '+15.3%', color: RED },
  { id: 'sniper', label: 'American Sniper', desc: 'High conviction, low frequency precision trades', winRate: 78, trades: 31, pnl: '+28.6%', color: PINK },
]

const STEPS = ['Add Conditions', 'Build Your Logic', 'Summary & Test']

export default function StrategyBuilder() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
  const [step, setStep] = useState(0)
  const [selectedCategory, setSelectedCategory] = useState('price')
  const [addedConditions, setAddedConditions] = useState<string[]>([])
  const [strategyName, setStrategyName] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('')

  const activeCategory = CONDITION_CATEGORIES.find(c => c.id === selectedCategory)
  const toggleCondition = (c: string) => setAddedConditions(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])
  const backtestData = [20, 25, 22, 30, 28, 35, 32, 40, 38, 45, 42, 50, 48, 55, 52, 60]

  return (
    <div style={{ height: '100%', background: BG, fontFamily: "'Inter', sans-serif", color: '#e2e8f0', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <div style={{ padding: isMobile ? '14px 12px' : '16px 24px', borderBottom: `1px solid ${BORDER}`, flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: isMobile ? 16 : 20, fontWeight: 700, color: '#fff' }}>AI Strategy Builder</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)' }}>Create intelligent agents, simulate in minutes</div>
        </div>
        <button style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#7dd3fc', color: '#000', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Save Strategy</button>
      </div>

      {/* Step tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
        {STEPS.map((s, i) => (
          <button key={s} onClick={() => setStep(i)} style={{
            flex: 1, padding: '12px 16px', border: 'none',
            background: step === i ? `${PURPLE}10` : 'transparent',
            borderBottom: step === i ? `2px solid ${PURPLE}` : '2px solid transparent',
            color: step === i ? '#fff' : 'rgba(255,255,255,0.3)',
            fontSize: 12, fontWeight: step === i ? 600 : 400, cursor: 'pointer', fontFamily: 'inherit',
          }}>
            <span style={{ marginRight: 6, opacity: 0.5 }}>{i + 1}.</span>{s}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: isMobile ? 'column' : 'row' }}>

        {/* Left panel — conditions */}
        <div style={{ width: isMobile ? '100%' : 200, flexShrink: 0, borderRight: isMobile ? 'none' : `1px solid ${BORDER}`, borderBottom: isMobile ? `1px solid ${BORDER}` : 'none', padding: 12 }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 10 }}>ADD CONDITIONS</div>
          {CONDITION_CATEGORIES.map(cat => (
            <button key={cat.id} onClick={() => setSelectedCategory(cat.id)} style={{
              width: '100%', padding: '8px 10px', borderRadius: 8, marginBottom: 4,
              border: 'none', textAlign: 'left', cursor: 'pointer',
              background: selectedCategory === cat.id ? `${cat.color}12` : 'transparent',
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={cat.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={cat.icon} /></svg>
              <span style={{ fontSize: 12, color: selectedCategory === cat.id ? '#fff' : 'rgba(255,255,255,0.4)' }}>{cat.label}</span>
            </button>
          ))}
          {activeCategory && (
            <div style={{ marginTop: 12, borderTop: `1px solid ${BORDER}`, paddingTop: 10 }}>
              {activeCategory.conditions.map(c => {
                const added = addedConditions.includes(c)
                return (
                  <button key={c} onClick={() => toggleCondition(c)} style={{
                    width: '100%', padding: '6px 8px', borderRadius: 6, marginBottom: 2,
                    border: 'none', textAlign: 'left', cursor: 'pointer',
                    background: added ? `${activeCategory.color}10` : 'transparent',
                    fontSize: 11, color: added ? '#fff' : 'rgba(255,255,255,0.35)',
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    <div style={{
                      width: 14, height: 14, borderRadius: 3,
                      border: `1px solid ${added ? activeCategory.color : 'rgba(255,255,255,0.1)'}`,
                      background: added ? activeCategory.color : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      {added && <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M5 13l4 4L19 7" /></svg>}
                    </div>
                    {c}
                  </button>
                )
              })}
            </div>
          )}
          {addedConditions.length > 0 && <div style={{ marginTop: 10, fontSize: 11, color: PURPLE }}>{addedConditions.length} conditions added</div>}
        </div>

        {/* Center — flow builder */}
        <div style={{ flex: 1, padding: isMobile ? 12 : 20, minWidth: 0, borderRight: isMobile ? 'none' : `1px solid ${BORDER}` }}>
          {step === 0 && (
            <>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginBottom: 8 }}>What do you want to look for?</div>
                <input value={strategyName} onChange={e => setStrategyName(e.target.value)} placeholder="e.g. Find smart money dip buys with RSI confirmation"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BORDER}`, color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
              </div>
              {addedConditions.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', letterSpacing: 1.5, marginBottom: 8 }}>YOUR CONDITIONS</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {addedConditions.map(c => (
                      <span key={c} style={{ padding: '5px 10px', borderRadius: 16, background: `${PURPLE}12`, border: `1px solid ${PURPLE}20`, color: 'rgba(255,255,255,0.6)', fontSize: 11, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {c}<span onClick={() => toggleCondition(c)} style={{ cursor: 'pointer', color: RED, fontWeight: 700, fontSize: 12 }}>×</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Flow diagram */}
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: isMobile ? 16 : 24, minHeight: isMobile ? 280 : 320 }}>
            <svg width="100%" height={isMobile ? 280 : 320} viewBox="0 0 100 300" preserveAspectRatio="xMidYMid meet">
              <line x1="50" y1="38" x2="30" y2="72" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
              <line x1="50" y1="38" x2="70" y2="72" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
              <line x1="30" y1="98" x2="50" y2="132" stroke={PURPLE} strokeWidth="0.5" opacity="0.4" />
              <line x1="70" y1="98" x2="50" y2="132" stroke={ORANGE} strokeWidth="0.5" opacity="0.4" />
              <line x1="50" y1="158" x2="30" y2="192" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
              <line x1="50" y1="158" x2="70" y2="192" stroke={G} strokeWidth="0.5" opacity="0.4" />
              <line x1="30" y1="218" x2="50" y2="252" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
              <line x1="70" y1="218" x2="50" y2="252" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
              {FLOW_NODES.map(node => (
                <g key={node.id}>
                  <rect x={node.x - 18} y={node.y} width="36" height="18" rx="4" fill={`${node.color}15`} stroke={node.color} strokeWidth="0.5" />
                  <text x={node.x} y={node.y + 11} textAnchor="middle" fill={node.color} fontSize="3.5" fontWeight="600" fontFamily="Inter, sans-serif">{node.label}</text>
                </g>
              ))}
            </svg>
          </div>

          {step === 2 && (
            <div style={{ marginTop: 16, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 8 }}>Backtest Results</div>
              <div style={{ display: 'flex', gap: 20, marginBottom: 12, flexWrap: 'wrap' }}>
                {[{ l: 'Win Rate', v: '64.2%', c: G }, { l: 'Trades', v: '142', c: '#fff' }, { l: 'Net PnL', v: '+34.2%', c: G }, { l: 'Drawdown', v: '-8.4%', c: RED }, { l: 'Sharpe', v: '1.82', c: '#fff' }].map(s => (
                  <div key={s.l}><div style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>{s.l}</div><div style={{ fontSize: 18, fontWeight: 700, color: s.c }}>{s.v}</div></div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right panel — Strategy Summary */}
        {!isMobile && (
          <div style={{ width: 260, flexShrink: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 11, color: 'rgba(125,211,252,0.5)', fontWeight: 600, letterSpacing: 1.5, marginBottom: 8 }}>STRATEGY SUMMARY</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 4 }}>{strategyName || 'Unnamed Strategy'}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>{addedConditions.length} conditions · {selectedTemplate ? 'Template' : 'Custom'}</div>
            </div>
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', letterSpacing: 1, marginBottom: 8 }}>BACKTESTED PERFORMANCE</div>
              <svg width="100%" height="60" viewBox="0 0 200 60" preserveAspectRatio="none">
                <defs><linearGradient id="cg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={G} stopOpacity="0.2" /><stop offset="100%" stopColor={G} stopOpacity="0" /></linearGradient></defs>
                <polyline fill="none" stroke={G} strokeWidth="2" points={backtestData.map((v, i) => `${(i / (backtestData.length - 1)) * 200},${60 - (v / 60) * 55}`).join(' ')} />
                <polygon fill="url(#cg2)" points={`0,60 ${backtestData.map((v, i) => `${(i / (backtestData.length - 1)) * 200},${60 - (v / 60) * 55}`).join(' ')} 200,60`} />
              </svg>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>30d ago</span>
                <span style={{ fontSize: 10, color: G, fontWeight: 600 }}>+34.2%</span>
              </div>
            </div>
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', letterSpacing: 1, marginBottom: 8 }}>KEY METRICS</div>
              {[{ l: 'Win Rate', v: '64.2%', c: G }, { l: 'Avg Win', v: '+4.8%', c: G }, { l: 'Avg Loss', v: '-2.1%', c: RED }, { l: 'Profit Factor', v: '2.14', c: '#fff' }, { l: 'Max Drawdown', v: '-8.4%', c: RED }, { l: 'Sharpe', v: '1.82', c: '#fff' }].map(s => (
                <div key={s.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>{s.l}</span>
                  <span style={{ fontSize: 11, color: s.c, fontWeight: 600 }}>{s.v}</span>
                </div>
              ))}
            </div>
            <button style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: '#7dd3fc', color: '#000', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Test Strategy</button>
          </div>
        )}
      </div>

      {/* Bottom — Templates */}
      <div style={{ borderTop: `1px solid ${BORDER}`, padding: isMobile ? '10px 12px' : '14px 20px', flexShrink: 0, background: 'rgba(15,20,32,0.5)' }}>
        <div style={{ fontSize: 11, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 10 }}>POPULAR TEMPLATES</div>
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 4 }}>
          {TEMPLATES.map(t => {
            const active = selectedTemplate === t.id
            return (
              <button key={t.id} onClick={() => { setSelectedTemplate(t.id); setStrategyName(t.label) }} style={{
                padding: '12px 16px', borderRadius: 12, minWidth: isMobile ? 150 : 170,
                border: `1px solid ${active ? '#7dd3fc' : BORDER}`, background: active ? 'rgba(125,211,252,0.06)' : CARD,
                cursor: 'pointer', textAlign: 'left', flexShrink: 0, transition: 'all 0.15s',
              }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: active ? '#fff' : 'rgba(255,255,255,0.5)', marginBottom: 4 }}>{t.label}</div>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', marginBottom: 8, lineHeight: 1.4 }}>{t.desc}</div>
                <div style={{ display: 'flex', gap: 10, fontSize: 10, paddingTop: 6, borderTop: `1px solid ${active ? 'rgba(125,211,252,0.15)' : 'rgba(255,255,255,0.04)'}` }}>
                  <span style={{ color: G, fontWeight: 600 }}>{t.winRate}% WR</span>
                  <span style={{ color: 'rgba(255,255,255,0.25)' }}>{t.trades} trades</span>
                  <span style={{ color: G, fontWeight: 600 }}>{t.pnl}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
