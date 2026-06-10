import { useState, useEffect } from 'react'

const G = '#22c55e'
const R = '#ef4444'
const B = '#1a8fff'
const A = '#f59e0b'
const BG = '#060a12'
const CD = '#0a0f1a'
const BD = '#1a2538'

/* ─── Types ─── */
type Domain = {
  name: string
  icon: string
  level: number
  xp: number
  xpNext: number
  tier: string
  color: string
  nextMilestone: string
}

type Activity = {
  text: string
  xp: number
  domain: string
  color: string
  time: string
}

type Achievement = {
  icon: string
  name: string
  description: string
  unlocked: boolean
  domain?: string
  color: string
}

/* ─── Tier calc ─── */
function getTier(level: number): string {
  if (level >= 40) return 'Master'
  if (level >= 30) return 'Expert'
  if (level >= 20) return 'Practitioner'
  if (level >= 10) return 'Apprentice'
  return 'Novice'
}

/* ─── Mock Data ─── */
const DOMAINS: Domain[] = [
  { name: 'Market', icon: '📊', level: 23, xp: 2450, xpNext: 3200, tier: getTier(23), color: B, nextMilestone: 'Phase 4: Regime Detection' },
  { name: 'Risk', icon: '🛡️', level: 18, xp: 1100, xpNext: 2000, tier: getTier(18), color: A, nextMilestone: 'Phase 3: Correlation Analysis' },
  { name: 'Psychology', icon: '🧠', level: 12, xp: 800, xpNext: 1400, tier: getTier(12), color: '#a78bfa', nextMilestone: 'Phase 2: Emotional Mapping' },
  { name: 'Portfolio', icon: '💼', level: 8, xp: 350, xpNext: 700, tier: getTier(8), color: G, nextMilestone: 'Phase 1: Allocation Basics' },
  { name: 'Trading', icon: '⚔️', level: 31, xp: 4200, xpNext: 5500, tier: getTier(31), color: R, nextMilestone: 'Phase 5: Execution Mastery' },
]

const ACTIVITIES: Activity[] = [
  { text: 'Trade Post-Mortem completed', xp: 25, domain: 'Risk', color: A, time: '2m ago' },
  { text: 'Market Regime quiz passed', xp: 40, domain: 'Market', color: B, time: '18m ago' },
  { text: 'Journaling streak bonus', xp: 15, domain: 'Psychology', color: '#a78bfa', time: '1h ago' },
  { text: 'Scalp drill — 3 clean exits', xp: 50, domain: 'Trading', color: R, time: '2h ago' },
  { text: 'Correlation matrix exercise', xp: 20, domain: 'Risk', color: A, time: '3h ago' },
  { text: 'Portfolio rebalance sim', xp: 30, domain: 'Portfolio', color: G, time: '5h ago' },
  { text: 'Candlestick pattern review', xp: 35, domain: 'Market', color: B, time: '6h ago' },
  { text: 'Tilt recovery protocol', xp: 20, domain: 'Psychology', color: '#a78bfa', time: '8h ago' },
  { text: 'Order flow reading drill', xp: 45, domain: 'Trading', color: R, time: '12h ago' },
  { text: 'Volatility sizing exercise', xp: 25, domain: 'Risk', color: A, time: '1d ago' },
]

const ACHIEVEMENTS: Achievement[] = [
  { icon: '🔥', name: '7-Day Streak', description: 'Train 7 days in a row', unlocked: true, color: A },
  { icon: '📊', name: 'Market Apprentice', description: 'Reach Market Level 10', unlocked: true, color: B },
  { icon: '📊', name: 'Market Practitioner', description: 'Reach Market Level 20', unlocked: true, color: B },
  { icon: '⚔️', name: 'Trading Expert', description: 'Reach Trading Level 30', unlocked: true, color: R },
  { icon: '🧠', name: 'Psychology Apprentice', description: 'Reach Psychology Level 10', unlocked: true, color: '#a78bfa' },
  { icon: '🛡️', name: 'Risk Apprentice', description: 'Reach Risk Level 10', unlocked: true, color: A },
  { icon: '💡', name: 'First Insight', description: 'Complete your first analysis', unlocked: true, color: G },
  { icon: '🎯', name: '100 XP Day', description: 'Earn 100+ XP in one session', unlocked: true, color: B },
  { icon: '🧠', name: 'Psychology Expert', description: 'Reach Psychology Level 30', unlocked: false, color: '#a78bfa' },
  { icon: '💼', name: 'Portfolio Apprentice', description: 'Reach Portfolio Level 10', unlocked: false, color: G },
  { icon: '🏆', name: 'All Practitioner', description: 'All domains Level 20+', unlocked: false, color: A },
  { icon: '⚡', name: '30-Day Streak', description: 'Train 30 days in a row', unlocked: false, color: R },
  { icon: '🔮', name: 'Master Trader', description: 'Reach Trading Level 40', unlocked: false, color: R },
  { icon: '🌟', name: 'Atlas Grandmaster', description: 'All domains Level 40+', unlocked: false, color: '#fbbf24' },
]

/* ─── Helpers ─── */
function fmtNum(n: number): string {
  return n.toLocaleString()
}

const totalXP = DOMAINS.reduce((s, d) => s + d.xp, 0) + 18400 // accumulated past levels
const avgLevel = Math.round(DOMAINS.reduce((s, d) => s + d.level, 0) / DOMAINS.length)
const highestIdx = DOMAINS.reduce((best, d, i) => d.level > DOMAINS[best].level ? i : best, 0)

/* ─── Component ─── */
export default function SkillTree() {
  const [mounted, setMounted] = useState(false)
  const [hoverAch, setHoverAch] = useState<number | null>(null)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60)
    return () => clearTimeout(t)
  }, [])

  const card: React.CSSProperties = {
    background: CD,
    border: `1px solid ${BD}`,
    borderRadius: 10,
    boxShadow: '0 2px 12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.02)',
  }

  return (
    <div style={{
      height: '100%', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <style>{`
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 8px rgba(239,68,68,0.3), 0 2px 12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.02); }
          50% { box-shadow: 0 0 20px rgba(239,68,68,0.5), 0 2px 12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.02); }
        }
        .ach-badge { transition: all 0.2s ease; }
        .ach-badge:hover { transform: translateY(-2px) scale(1.05); }
        .domain-card { transition: all 0.2s ease; }
        .domain-card:hover { border-color: rgba(255,255,255,0.1) !important; transform: translateY(-1px); }
        .act-row { transition: background 0.15s; }
        .act-row:hover { background: rgba(255,255,255,0.02) !important; }
        ::-webkit-scrollbar { width: 0; height: 0; }
      `}</style>

      {/* ═══ HEADER ═══ */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px',
        borderBottom: `1px solid ${BD}`, flexShrink: 0, background: 'rgba(10,15,26,0.9)',
      }}>
        <span style={{ fontSize: 15, color: B, fontWeight: 700, letterSpacing: 1.5 }}>SKILL TREE</span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 12, color: '#64748b' }}>Atlas Intelligence Program</span>
      </div>

      {/* ═══ MAIN GRID ═══ */}
      <div style={{
        flex: 1, display: 'grid', overflow: 'hidden', gap: 10, padding: 10,
        gridTemplateColumns: isMobile ? '1fr' : '200px 1fr 240px',
        gridTemplateRows: isMobile ? 'auto auto auto auto' : '1fr 1fr',
      }}>

        {/* ─── LEFT: Profile ─── */}
        <div style={{
          ...card, padding: 16, display: 'flex', flexDirection: 'column', gap: 16,
          gridRow: isMobile ? 'auto' : '1 / 3',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%', margin: '0 auto 10px',
              background: `linear-gradient(135deg, ${B}, ${G})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, fontWeight: 800, color: '#fff',
              boxShadow: `0 0 20px ${B}33`,
            }}>
              {avgLevel}
            </div>
            <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5 }}>Atlas Level</div>
            <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'JetBrains Mono','Fira Code',monospace", color: '#fff', marginTop: 2 }}>
              {avgLevel}
            </div>
            <div style={{ fontSize: 11, color: B, fontWeight: 600, marginTop: 2 }}>{getTier(avgLevel)}</div>
          </div>

          <div style={{ height: 1, background: BD }} />

          {/* Stats */}
          {[
            { label: 'Total XP', value: fmtNum(totalXP), color: A },
            { label: 'Current Streak', value: '12 days', color: G },
            { label: 'Member Since', value: 'Jan 2026', color: '#64748b' },
            { label: 'Exercises Done', value: '247', color: B },
            { label: 'Skills Unlocked', value: '38 / 83', color: '#a78bfa' },
          ].map((s, i) => (
            <div key={i}>
              <div style={{ fontSize: 10, color: '#475569', textTransform: 'uppercase', letterSpacing: 1 }}>{s.label}</div>
              <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "'JetBrains Mono','Fira Code',monospace", color: s.color, marginTop: 2 }}>{s.value}</div>
            </div>
          ))}

          <div style={{ height: 1, background: BD }} />

          {/* Domain summary mini bars */}
          <div style={{ fontSize: 10, color: '#475569', textTransform: 'uppercase', letterSpacing: 1, marginBottom: -8 }}>Domains</div>
          {DOMAINS.map((d, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, width: 18, textAlign: 'center' }}>{d.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.05)' }}>
                  <div style={{
                    height: '100%', borderRadius: 2, background: d.color,
                    width: mounted ? `${(d.xp / d.xpNext) * 100}%` : '0%',
                    transition: 'width 1s ease-out',
                  }} />
                </div>
              </div>
              <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace', minWidth: 18, textAlign: 'right' }}>{d.level}</span>
            </div>
          ))}
        </div>

        {/* ─── CENTER TOP: Domain Cards ─── */}
        <div style={{
          display: 'grid', gap: 10,
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(5, 1fr)',
        }}>
          {DOMAINS.map((d, i) => {
            const pct = (d.xp / d.xpNext) * 100
            const isHighest = i === highestIdx
            return (
              <div key={i} className="domain-card" style={{
                ...card, padding: 14, display: 'flex', flexDirection: 'column', gap: 8,
                position: 'relative', overflow: 'hidden',
                ...(isHighest ? { animation: 'pulse-glow 3s ease-in-out infinite', borderColor: `${d.color}44` } : {}),
              }}>
                {/* Subtle top accent */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, height: 2,
                  background: `linear-gradient(90deg, transparent, ${d.color}, transparent)`,
                  opacity: 0.6,
                }} />

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 18 }}>{d.icon}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 }}>{d.name}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{
                    fontSize: 32, fontWeight: 800, color: d.color,
                    fontFamily: "'JetBrains Mono','Fira Code',monospace",
                    lineHeight: 1,
                  }}>{d.level}</span>
                  <span style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>{d.tier}</span>
                </div>

                {/* XP Bar */}
                <div>
                  <div style={{
                    height: 6, borderRadius: 3,
                    background: 'rgba(255,255,255,0.05)',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%', borderRadius: 3,
                      background: `linear-gradient(90deg, ${d.color}88, ${d.color})`,
                      width: mounted ? `${pct}%` : '0%',
                      transition: 'width 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: `0 0 8px ${d.color}44`,
                    }} />
                  </div>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', marginTop: 4,
                    fontSize: 10, fontFamily: "'JetBrains Mono','Fira Code',monospace",
                  }}>
                    <span style={{ color: '#64748b' }}>{fmtNum(d.xp)} / {fmtNum(d.xpNext)} XP</span>
                    <span style={{ color: d.color }}>{Math.round(pct)}%</span>
                  </div>
                </div>

                {/* Next milestone */}
                <div style={{
                  fontSize: 10, color: '#475569', marginTop: 'auto',
                  borderTop: `1px solid ${BD}`, paddingTop: 6,
                }}>
                  <span style={{ color: '#64748b' }}>Next: </span>
                  <span style={{ color: d.color }}>{d.nextMilestone}</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* ─── RIGHT: Activity + Achievements ─── */}
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 10,
          gridRow: isMobile ? 'auto' : '1 / 3', overflow: 'hidden',
        }}>
          {/* Recent Activity */}
          <div style={{ ...card, padding: 12, flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{
              fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5,
              fontWeight: 600, marginBottom: 10, flexShrink: 0,
            }}>
              Recent XP Activity
            </div>
            <div style={{ flex: 1, overflow: 'auto' }}>
              {ACTIVITIES.map((a, i) => (
                <div key={i} className="act-row" style={{
                  display: 'flex', alignItems: 'flex-start', gap: 8,
                  padding: '7px 6px', borderRadius: 6,
                  borderBottom: i < ACTIVITIES.length - 1 ? `1px solid ${BD}33` : 'none',
                }}>
                  <div style={{
                    fontSize: 11, fontWeight: 700, color: a.color, whiteSpace: 'nowrap',
                    fontFamily: "'JetBrains Mono','Fira Code',monospace",
                    minWidth: 42,
                  }}>
                    +{a.xp} XP
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: '#cbd5e1', lineHeight: 1.3 }}>{a.text}</div>
                    <div style={{ fontSize: 9, color: '#475569', marginTop: 2 }}>
                      {a.domain} · {a.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ─── CENTER BOTTOM: Achievements ─── */}
        <div style={{ ...card, padding: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{
            fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5,
            fontWeight: 600, marginBottom: 10, flexShrink: 0,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            Achievements
            <span style={{
              fontSize: 10, fontFamily: 'monospace', color: A,
              background: `${A}15`, padding: '1px 6px', borderRadius: 4,
            }}>
              {ACHIEVEMENTS.filter(a => a.unlocked).length}/{ACHIEVEMENTS.length}
            </span>
          </div>
          <div style={{
            flex: 1, overflow: 'auto',
            display: 'grid', gap: 8, alignContent: 'start',
            gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(auto-fill, minmax(140px, 1fr))',
          }}>
            {ACHIEVEMENTS.map((a, i) => {
              const isHovered = hoverAch === i
              return (
                <div
                  key={i}
                  className="ach-badge"
                  onMouseEnter={() => setHoverAch(i)}
                  onMouseLeave={() => setHoverAch(null)}
                  style={{
                    background: a.unlocked
                      ? isHovered ? `${a.color}18` : `${a.color}0a`
                      : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${a.unlocked ? `${a.color}33` : BD}`,
                    borderRadius: 8, padding: '10px 10px 8px', cursor: 'default',
                    opacity: a.unlocked ? 1 : 0.4,
                    boxShadow: a.unlocked && isHovered ? `0 0 12px ${a.color}22` : 'none',
                  }}
                >
                  <div style={{ fontSize: 20, marginBottom: 4 }}>{a.icon}</div>
                  <div style={{
                    fontSize: 11, fontWeight: 600,
                    color: a.unlocked ? '#e2e8f0' : '#475569',
                    lineHeight: 1.2, marginBottom: 3,
                  }}>{a.name}</div>
                  <div style={{
                    fontSize: 9, color: a.unlocked ? '#64748b' : '#334155',
                    lineHeight: 1.3,
                  }}>{a.description}</div>
                  {!a.unlocked && (
                    <div style={{ fontSize: 8, color: '#334155', marginTop: 4, fontStyle: 'italic' }}>🔒 Locked</div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
