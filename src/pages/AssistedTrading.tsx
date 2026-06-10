import { useState, useEffect } from 'react'

const G = '#22c55e'
const R = '#ef4444'
const B = '#1a8fff'
const A = '#f59e0b'
const BG = '#060a12'
const CD = '#0a0f1a'
const BD = '#1a2538'

/* ─── Types ─── */
type Vote = 'approved' | 'warning' | 'veto'
type DeptVotes = { market: Vote; trading: Vote; governance: Vote; risk: Vote }
type TradeStatus = 'pending' | 'approved' | 'rejected'

type TradeProposal = {
  id: number
  asset: string
  pair: string
  direction: 'LONG' | 'SHORT'
  confidence: number
  confidenceLabel: string
  entryLow: number
  entryHigh: number
  target: number
  targetPct: string
  stopLoss: number
  stopPct: string
  riskReward: string
  positionSize: number
  portfolioPct: number
  debateBull: string
  debateBear: string
  debateRisk: string
  votes: DeptVotes
  governanceVeto: boolean
  vetoReason?: string
}

/* ─── Data ─── */
const PROPOSALS: TradeProposal[] = [
  {
    id: 1, asset: 'BTC', pair: 'BTC/USD', direction: 'LONG',
    confidence: 84, confidenceLabel: 'HIGH CONFIDENCE',
    entryLow: 67200, entryHigh: 67500,
    target: 70000, targetPct: '+3.8%',
    stopLoss: 66000, stopPct: '-1.8%',
    riskReward: '1:2.1', positionSize: 2500, portfolioPct: 25,
    debateBull: 'Strong support at $67K, ETF inflows increasing',
    debateBear: 'RSI approaching overbought, weekly resistance at $69K',
    debateRisk: 'Position sizing appropriate, max portfolio risk 1.8%',
    votes: { market: 'approved', trading: 'approved', governance: 'approved', risk: 'approved' },
    governanceVeto: false,
  },
  {
    id: 2, asset: 'SOL', pair: 'SOL/USD', direction: 'SHORT',
    confidence: 71, confidenceLabel: 'MEDIUM CONFIDENCE',
    entryLow: 178, entryHigh: 180,
    target: 165, targetPct: '+7.5%',
    stopLoss: 185, stopPct: '-3.3%',
    riskReward: '1:2.3', positionSize: 1200, portfolioPct: 12,
    debateBull: 'DeFi TVL declining on Solana, momentum fading',
    debateBear: 'Ecosystem growth strong, possible support bounce at $170',
    debateRisk: 'Flagged: correlation with BTC short bias across portfolio',
    votes: { market: 'approved', trading: 'approved', governance: 'approved', risk: 'warning' },
    governanceVeto: false,
  },
  {
    id: 3, asset: 'LINK', pair: 'LINK/USD', direction: 'LONG',
    confidence: 52, confidenceLabel: 'LOW CONFIDENCE',
    entryLow: 17.50, entryHigh: 17.80,
    target: 20.00, targetPct: '+12.4%',
    stopLoss: 16.50, stopPct: '-7.3%',
    riskReward: '1:1.7', positionSize: 800, portfolioPct: 8,
    debateBull: 'CCIP expansion could drive demand, undervalued vs peers',
    debateBear: 'Low volume, no clear catalyst, wide stop needed',
    debateRisk: 'Risk/reward insufficient for confidence level',
    votes: { market: 'approved', trading: 'warning', governance: 'veto', risk: 'warning' },
    governanceVeto: true,
    vetoReason: 'Confidence below 60% threshold. Risk/reward insufficient.',
  },
]

const TIMELINE = [
  { day: 1, label: 'Observer Active', done: true },
  { day: 30, label: 'Paper Trading Started', done: true },
  { day: 60, label: 'First Accurate Month', done: true },
  { day: 75, label: 'Assisted Mode Unlocked', done: true },
  { day: 90, label: 'Autonomous Readiness', done: false },
]
const CURRENT_DAY = 82

/* ─── Helpers ─── */
const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })
const fmtUsd = (n: number) => '$' + fmt(n)

function ConfidenceGauge({ value, size = 48 }: { value: number; size?: number }) {
  const r = (size - 6) / 2
  const circ = 2 * Math.PI * r
  const pct = value / 100
  const color = value >= 75 ? G : value >= 60 ? A : R
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={BD} strokeWidth={4} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={4}
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - pct)}
        strokeLinecap="round"
      />
      <text
        x={size / 2} y={size / 2}
        textAnchor="middle" dominantBaseline="central"
        fill={color}
        fontSize={size * 0.28}
        fontFamily="'JetBrains Mono', monospace"
        fontWeight={700}
        style={{ transform: 'rotate(90deg)', transformOrigin: 'center' }}
      >
        {value}%
      </text>
    </svg>
  )
}

function VoteIcon({ status }: { status: Vote }) {
  const sz = 20
  if (status === 'approved') return (
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: sz, height: sz, borderRadius: '50%', background: G + '22', color: G, fontSize: 12, fontWeight: 700 }}>✓</span>
  )
  if (status === 'warning') return (
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: sz, height: sz, borderRadius: '50%', background: A + '22', color: A, fontSize: 12, fontWeight: 700 }}>⚠</span>
  )
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: sz, height: sz, borderRadius: '50%', background: R + '22', color: R, fontSize: 12, fontWeight: 700 }}>✗</span>
  )
}

/* ─── Component ─── */
export default function AssistedTrading() {
  const [statuses, setStatuses] = useState<Record<number, TradeStatus>>(
    () => Object.fromEntries(PROPOSALS.map(p => [p.id, 'pending' as TradeStatus]))
  )
  const [flashId, setFlashId] = useState<number | null>(null)
  const [trustPulse, setTrustPulse] = useState(false)

  // Trust score pulse
  useEffect(() => {
    const t = setInterval(() => {
      setTrustPulse(true)
      setTimeout(() => setTrustPulse(false), 1200)
    }, 4000)
    return () => clearInterval(t)
  }, [])

  const handleApprove = (id: number, isVetoOverride = false) => {
    if (isVetoOverride) {
      setFlashId(id)
      setTimeout(() => setFlashId(null), 600)
    }
    setStatuses(s => ({ ...s, [id]: 'approved' }))
  }

  const handleReject = (id: number) => {
    setStatuses(s => ({ ...s, [id]: 'rejected' }))
  }

  const pendingCount = Object.values(statuses).filter(s => s === 'pending').length

  /* ─── Styles ─── */
  const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', monospace" }
  const label: React.CSSProperties = { fontSize: 11, color: '#8892a4', textTransform: 'uppercase', letterSpacing: '0.08em' }
  const pill = (bg: string, fg: string): React.CSSProperties => ({
    display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11,
    fontWeight: 700, background: bg, color: fg, letterSpacing: '0.04em',
  })

  return (
    <div style={{
      position: 'fixed', inset: 0, background: BG,
      fontFamily: "'Inter', sans-serif", color: '#e2e8f0',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>

      {/* ─── Header ─── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 28px', borderBottom: `1px solid ${BD}`, background: CD, flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {/* Trust Score Circle */}
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            border: `3px solid ${B}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column',
            boxShadow: trustPulse ? `0 0 20px ${B}44, 0 0 40px ${B}22` : `0 0 8px ${B}22`,
            transition: 'box-shadow 1.2s ease',
          }}>
            <span style={{ ...mono, fontSize: 22, fontWeight: 800, color: B, lineHeight: 1 }}>87</span>
            <span style={{ fontSize: 8, color: '#8892a4', letterSpacing: '0.08em' }}>TRUST</span>
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '0.12em', color: '#f1f5f9' }}>
              ASSISTED TRADING
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#8892a4' }}>
              Atlas has prepared <span style={{ color: B, fontWeight: 700 }}>{pendingCount}</span> trade{pendingCount !== 1 ? 's' : ''} for your review
            </p>
          </div>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '6px 16px', borderRadius: 8, background: G + '12', border: `1px solid ${G}33`,
        }}>
          <span style={{ fontSize: 13, color: G, fontWeight: 600 }}>67% win rate</span>
          <span style={{ fontSize: 11, color: '#8892a4' }}>over 90 days</span>
        </div>
      </div>

      {/* ─── Body ─── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* ─── Trade Proposals (center) ─── */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: '20px 24px',
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          {PROPOSALS.map(t => {
            const st = statuses[t.id]
            const isApproved = st === 'approved'
            const isRejected = st === 'rejected'
            const confColor = t.confidence >= 75 ? G : t.confidence >= 60 ? A : R
            const voteCount = Object.values(t.votes).filter(v => v === 'approved').length

            return (
              <div key={t.id} style={{
                background: CD,
                borderRadius: 12,
                border: t.governanceVeto
                  ? `1px solid ${R}66`
                  : isApproved
                    ? `1px solid ${G}66`
                    : `1px solid ${BD}`,
                borderLeft: isApproved
                  ? `4px solid ${G}`
                  : t.governanceVeto
                    ? `4px solid ${R}`
                    : `4px solid ${BD}`,
                opacity: isRejected ? 0.4 : 1,
                transition: 'all 0.4s ease',
                boxShadow: isApproved
                  ? `0 0 20px ${G}18`
                  : t.confidence >= 75
                    ? '0 4px 24px #00000044'
                    : '0 2px 12px #00000033',
                overflow: 'hidden',
                position: 'relative',
              }}>
                {/* Amber flash overlay for veto override */}
                {flashId === t.id && (
                  <div style={{
                    position: 'absolute', inset: 0, background: A + '22',
                    animation: 'flash 0.6s ease-out forwards', zIndex: 2, pointerEvents: 'none',
                  }} />
                )}

                <div style={{ padding: '18px 22px' }}>
                  {/* Row 1: Asset + Direction + Confidence */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 18, fontWeight: 800, color: '#f1f5f9' }}>{t.pair}</span>
                      <span style={pill(
                        t.direction === 'LONG' ? G + '22' : R + '22',
                        t.direction === 'LONG' ? G : R,
                      )}>
                        {t.direction}
                      </span>
                      <span style={pill(confColor + '18', confColor)}>
                        {t.confidenceLabel}
                      </span>
                    </div>
                    <ConfidenceGauge value={t.confidence} size={52} />
                  </div>

                  {/* Row 2: Trade params grid */}
                  <div style={{
                    display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12,
                    marginBottom: 14, padding: '12px 14px', background: BG, borderRadius: 8,
                  }}>
                    {[
                      ['Entry Zone', `${fmtUsd(t.entryLow)} - ${fmtUsd(t.entryHigh)}`],
                      ['Target', <span>{fmtUsd(t.target)} <span style={{ color: G, fontSize: 11 }}>{t.targetPct}</span></span>],
                      ['Stop Loss', <span>{fmtUsd(t.stopLoss)} <span style={{ color: R, fontSize: 11 }}>{t.stopPct}</span></span>],
                      ['Risk/Reward', t.riskReward],
                      ['Size', fmtUsd(t.positionSize) + ` (${t.portfolioPct}%)`],
                      ['Confidence', t.confidence + '%'],
                    ].map(([lbl, val], i) => (
                      <div key={i}>
                        <div style={label}>{lbl}</div>
                        <div style={{ ...mono, fontSize: 13, fontWeight: 600, marginTop: 2, color: '#e2e8f0' }}>{val}</div>
                      </div>
                    ))}
                  </div>

                  {/* Row 3: Debate summary */}
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ ...label, marginBottom: 6 }}>DEBATE SUMMARY</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span style={{ color: G, fontWeight: 700, minWidth: 36 }}>Bull:</span>
                        <span style={{ color: '#94a3b8' }}>"{t.debateBull}"</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span style={{ color: R, fontWeight: 700, minWidth: 36 }}>Bear:</span>
                        <span style={{ color: '#94a3b8' }}>"{t.debateBear}"</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span style={{ color: A, fontWeight: 700, minWidth: 36 }}>Risk:</span>
                        <span style={{ color: '#94a3b8' }}>"{t.debateRisk}"</span>
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Votes + Governance + Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      {/* Department votes */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {(['market', 'trading', 'governance', 'risk'] as const).map(dept => (
                          <div key={dept} style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                            <VoteIcon status={t.votes[dept]} />
                            <span style={{ fontSize: 10, color: '#64748b', textTransform: 'capitalize' }}>{dept}</span>
                          </div>
                        ))}
                        <span style={{ ...mono, fontSize: 11, color: '#8892a4', marginLeft: 4 }}>
                          ({voteCount}/4)
                        </span>
                      </div>

                      {/* Governance status */}
                      {t.governanceVeto ? (
                        <div style={{ fontSize: 11, color: R, fontWeight: 600, padding: '3px 10px', background: R + '15', borderRadius: 6 }}>
                          VETO — {t.vetoReason}
                        </div>
                      ) : (
                        <div style={{ fontSize: 11, color: G, fontWeight: 600, padding: '3px 10px', background: G + '12', borderRadius: 6 }}>
                          APPROVED — within all risk limits
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: 8 }}>
                      {st === 'pending' ? (
                        <>
                          <button
                            onClick={() => handleApprove(t.id, t.governanceVeto)}
                            style={{
                              padding: t.governanceVeto ? '6px 14px' : '8px 20px',
                              borderRadius: 8, border: 'none', cursor: 'pointer',
                              fontWeight: 700, fontSize: t.governanceVeto ? 12 : 13,
                              fontFamily: "'Inter', sans-serif",
                              background: t.governanceVeto ? A + '22' : G,
                              color: t.governanceVeto ? A : '#fff',
                              transition: 'all 0.2s',
                            }}
                          >
                            {t.governanceVeto ? 'APPROVE ANYWAY ✓' : 'APPROVE ✓'}
                          </button>
                          <button
                            onClick={() => handleReject(t.id)}
                            style={{
                              padding: '8px 20px', borderRadius: 8,
                              border: `1px solid ${R}44`, cursor: 'pointer',
                              fontWeight: 700, fontSize: 13, background: 'transparent',
                              color: R, fontFamily: "'Inter', sans-serif",
                              transition: 'all 0.2s',
                            }}
                          >
                            REJECT ✗
                          </button>
                        </>
                      ) : isApproved ? (
                        <div style={{
                          padding: '8px 20px', borderRadius: 8,
                          background: t.governanceVeto ? A + '22' : G + '22',
                          color: t.governanceVeto ? A : G,
                          fontWeight: 700, fontSize: 13,
                          boxShadow: t.governanceVeto ? `0 0 12px ${A}33` : `0 0 12px ${G}33`,
                        }}>
                          APPROVED ✓
                        </div>
                      ) : (
                        <div style={{
                          padding: '8px 20px', borderRadius: 8,
                          background: R + '15', color: '#8892a4',
                          fontWeight: 600, fontSize: 13,
                        }}>
                          REJECTED
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* ─── Right Panel: Track Record ─── */}
        <div style={{
          width: 280, flexShrink: 0, borderLeft: `1px solid ${BD}`,
          background: CD, padding: '20px 18px', overflowY: 'auto',
          display: 'flex', flexDirection: 'column', gap: 14,
        }}>
          <h2 style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.1em', color: '#f1f5f9', margin: 0 }}>
            ATLAS TRACK RECORD
          </h2>

          {/* Stats */}
          {([
            ['Total Assisted Trades', '47', '#e2e8f0'],
            ['Approved', '38', G],
            ['Rejected', '9', R],
            ['Win Rate (Approved)', '71%', G],
            ['Win Rate (If All Approved)', '62%', A],
            ['Avg R:R', '1:2.4', B],
            ['Governance VETOs', '12', R],
            ['VETO Override Success', '2/5 (40%)', A],
            ['Best Trade', 'BTC Long +$450', G],
            ['Worst Trade', 'DOGE Long -$180', R],
          ] as const).map(([lbl, val, clr], i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '8px 10px', background: BG, borderRadius: 8,
            }}>
              <span style={{ fontSize: 11, color: '#8892a4' }}>{lbl}</span>
              <span style={{ ...mono, fontSize: 13, fontWeight: 700, color: clr }}>{val}</span>
            </div>
          ))}

          {/* Insight callouts */}
          <div style={{
            padding: '10px 12px', borderRadius: 8, background: G + '0a',
            border: `1px solid ${G}22`, fontSize: 11, color: '#94a3b8', lineHeight: 1.5,
          }}>
            <span style={{ color: G, fontWeight: 700 }}>↑ </span>
            You outperformed Atlas by rejecting bad trades
          </div>
          <div style={{
            padding: '10px 12px', borderRadius: 8, background: A + '0a',
            border: `1px solid ${A}22`, fontSize: 11, color: '#94a3b8', lineHeight: 1.5,
          }}>
            <span style={{ color: A, fontWeight: 700 }}>⚠ </span>
            Overriding Governance usually loses
          </div>
        </div>
      </div>

      {/* ─── Bottom: Trust Timeline ─── */}
      <div style={{
        flexShrink: 0, borderTop: `1px solid ${BD}`, background: CD,
        padding: '14px 28px', display: 'flex', alignItems: 'center', gap: 0,
      }}>
        <span style={{ ...label, marginRight: 20, whiteSpace: 'nowrap' }}>TRUST TIMELINE</span>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', position: 'relative' }}>
          {/* Track line */}
          <div style={{
            position: 'absolute', top: '50%', left: 0, right: 0, height: 2,
            background: BD, transform: 'translateY(-50%)',
          }} />
          {/* Progress fill */}
          <div style={{
            position: 'absolute', top: '50%', left: 0, height: 2,
            width: `${((CURRENT_DAY - 1) / (90 - 1)) * 100}%`,
            background: `linear-gradient(90deg, ${B}, ${G})`,
            transform: 'translateY(-50%)',
          }} />

          {/* Milestones */}
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', position: 'relative' }}>
            {TIMELINE.map((m, i) => {
              const isCurrent = !m.done && CURRENT_DAY < m.day
              return (
                <div key={i} style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                  opacity: isCurrent ? 0.35 : 1,
                }}>
                  <div style={{
                    width: 14, height: 14, borderRadius: '50%',
                    background: m.done ? G : BD,
                    border: m.done ? 'none' : `2px solid ${BD}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 8, color: '#fff', fontWeight: 700,
                    boxShadow: m.done ? `0 0 8px ${G}44` : 'none',
                  }}>
                    {m.done ? '✓' : ''}
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 10, color: m.done ? '#e2e8f0' : '#4a5568', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {m.label}
                    </div>
                    <div style={{ ...mono, fontSize: 9, color: '#64748b' }}>Day {m.day}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        {/* Current day marker */}
        <div style={{
          marginLeft: 20, padding: '4px 12px', borderRadius: 6,
          background: B + '22', border: `1px solid ${B}44`,
        }}>
          <span style={{ ...mono, fontSize: 13, fontWeight: 700, color: B }}>Day {CURRENT_DAY}</span>
        </div>
      </div>

      {/* Keyframes for flash animation */}
      <style>{`
        @keyframes flash {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>
    </div>
  )
}
