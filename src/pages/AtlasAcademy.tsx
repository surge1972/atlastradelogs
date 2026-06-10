import { useState, useEffect } from 'react'

const B = '#1a8fff'
const G = '#22c55e'
const R = '#ef4444'
const Y = '#eab308'
const BG = '#0a0e17'
const CARD = '#111827'
const BORDER = '#1e293b'

interface Position {
  id: number
  token: string
  side: string
  entry: number
  size: number
  pnl: number
  pnlPct: number
}

const INITIAL_PRICES: Record<string, number> = {
  BTC: 61743, ETH: 1601, SOL: 64.42, BNB: 577, XRP: 2.85,
  DOGE: 0.45, ADA: 1.12, AVAX: 42.67, LINK: 28.45, DOT: 11.82,
}

export default function AtlasAcademy() {
  const [balance, setBalance] = useState(100000)
  const [totalPnl, setTotalPnl] = useState(0)
  const [trades, setTrades] = useState(0)
  const [wins, setWins] = useState(0)
  const [positions, setPositions] = useState<Position[]>([])
  const [tradeHistory, setTradeHistory] = useState<any[]>([])
  const [coaching, setCoaching] = useState('')
  const [prices, setPrices] = useState(INITIAL_PRICES)
  const [selectedToken, setSelectedToken] = useState('BTC')
  const [side, setSide] = useState<'LONG' | 'SHORT'>('LONG')
  const [amount, setAmount] = useState('')
  const [activeTab, setActiveTab] = useState('trade')
  const [streak, setStreak] = useState(0)
  const [dailyBrief, setDailyBrief] = useState('')
  const [dailyBriefTime, setDailyBriefTime] = useState('')
  const userId = 'demo_user'

  // Milestones
  const milestones = [
    { label: 'First Alert', icon: '🔔', done: true },
    { label: 'First Trade', icon: '📊', done: trades >= 1 },
    { label: 'First Win', icon: '✅', done: wins >= 1 },
    { label: '5 Trades', icon: '🔥', done: trades >= 5 },
    { label: '10 Trades', icon: '⚡', done: trades >= 10 },
    { label: 'Profitable', icon: '💰', done: totalPnl > 0 && trades >= 5 },
  ]

  // Fetch portfolio
  const fetchPortfolio = async () => {
    try {
      const res = await fetch(`/api/ai/sandbox/portfolio/${userId}`)
      if (res.ok) {
        const d = await res.json()
        setBalance(d.balance || 100000)
        setTotalPnl(d.total_pnl || 0)
        setTrades(d.total_trades || 0)
        setPositions((d.positions || []).filter((p: any) => p.status === 'open').map((p: any) => ({
          id: p.id, token: p.token, side: p.side, entry: p.entry_price,
          size: p.size, pnl: p.current_pnl || 0, pnlPct: 0,
        })))
      }
    } catch {}
  }

  const fetchTrades = async () => {
    try {
      const res = await fetch(`/api/ai/sandbox/trades/${userId}?limit=20`)
      if (res.ok) {
        const d = await res.json()
        setTradeHistory(d)
        setWins(d.filter((t: any) => t.pnl > 0).length)
        // Calculate streak
        let s = 0
        for (const t of d) { if (t.pnl > 0) s++; else break }
        setStreak(s)
      }
    } catch {}
  }

  const fetchCoaching = async () => {
    try {
      const res = await fetch(`/api/ai/sandbox/coaching/${userId}`)
      if (res.ok) { const d = await res.json(); setCoaching(d.coaching || '') }
    } catch {}
  }

  const fetchPrices = async () => {
    try {
      const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin,ripple,dogecoin,cardano,avalanche-2,chainlink,polkadot&vs_currencies=usd')
      if (res.ok) {
        const d = await res.json()
        setPrices({
          BTC: d.bitcoin?.usd || INITIAL_PRICES.BTC,
          ETH: d.ethereum?.usd || INITIAL_PRICES.ETH,
          SOL: d.solana?.usd || INITIAL_PRICES.SOL,
          BNB: d.binancecoin?.usd || INITIAL_PRICES.BNB,
          XRP: d.ripple?.usd || INITIAL_PRICES.XRP,
          DOGE: d.dogecoin?.usd || INITIAL_PRICES.DOGE,
          ADA: d.cardano?.usd || INITIAL_PRICES.ADA,
          AVAX: d['avalanche-2']?.usd || INITIAL_PRICES.AVAX,
          LINK: d.chainlink?.usd || INITIAL_PRICES.LINK,
          DOT: d.polkadot?.usd || INITIAL_PRICES.DOT,
        })
      }
    } catch {}
  }

  useEffect(() => {
    fetchPortfolio(); fetchTrades(); fetchCoaching(); fetchPrices()
    const i = setInterval(fetchPrices, 30000)
    return () => clearInterval(i)
  }, [])

  const openPosition = async () => {
    const size = parseFloat(amount)
    if (!size || size <= 0) return
    try {
      await fetch('/api/ai/sandbox/open', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, token: selectedToken, side: side.toLowerCase(), size, entry_price: prices[selectedToken] || 0 }),
      })
      setAmount('')
      fetchPortfolio()
    } catch {}
  }

  const closePosition = async (pos: Position) => {
    const exitPrice = prices[pos.token] || pos.entry
    try {
      await fetch('/api/ai/sandbox/close', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, position_id: pos.id, exit_price: exitPrice }),
      })
      fetchPortfolio(); fetchTrades(); fetchCoaching()
    } catch {}
  }

  const resetAccount = async () => {
    if (!confirm('Reset to $100,000?')) return
    await fetch(`/api/ai/sandbox/reset/${userId}`, { method: 'POST' })
    fetchPortfolio(); fetchTrades()
  }

  const intelligenceLevel = trades < 5 ? 1 : trades < 15 ? 2 : trades < 30 ? 3 : trades < 50 ? 4 : 5
  const networkConfidence = Math.min(99, Math.round(30 + trades * 2 + wins * 3))
  const learningPoints = trades * 2 + wins * 5

  const winRate = trades > 0 ? Math.round((wins / trades) * 100) : 0

  const sidebarItems = [
    { id: 'trade', label: 'Trade', icon: '📊' },
    { id: 'tasks', label: 'Tasks', icon: '📋' },
    { id: 'portfolio', label: 'Portfolio', icon: '💼' },
    { id: 'analytics', label: 'Analytics', icon: '📈' },
    { id: 'coach', label: 'Atlas Coach', icon: '🧠' },
    { id: 'progress', label: 'Progress', icon: '🎯' },
    { id: 'leaderboard', label: 'Leaderboard', icon: '🏆' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
    { id: 'challenges', label: 'Challenges', icon: '⚔️' },
    { id: 'learn', label: 'Learn', icon: '📚' },
    { id: 'achievements', label: 'Achievements', icon: '🏅' },
    { id: 'daily', label: 'Daily Brief', icon: '📰' },
  ]

  // Tasks system
  const tasks = [
    { label: 'Complete your first trade', done: trades >= 1, points: 10 },
    { label: 'Win a trade', done: wins >= 1, points: 20 },
    { label: 'Try a SHORT position', done: tradeHistory.some((t: any) => t.side === 'short'), points: 15 },
    { label: 'Trade 3 different tokens', done: new Set(tradeHistory.map((t: any) => t.token)).size >= 3, points: 25 },
    { label: 'Complete 5 trades', done: trades >= 5, points: 30 },
    { label: 'Complete 10 trades', done: trades >= 10, points: 50 },
    { label: 'Get AI coaching feedback', done: coaching.length > 0, points: 15 },
    { label: 'Achieve 3-day trading streak', done: streak >= 3, points: 40 },
    { label: 'Reach $105,000 balance', done: balance >= 105000, points: 50 },
    { label: 'Hit Intelligence Level 3', done: intelligenceLevel >= 3, points: 75 },
  ]

  // Render content based on active tab
  const renderContent = () => {
    switch (activeTab) {
      case 'tasks':
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 4 }}>Daily Tasks</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>Complete tasks to earn learning points and level up your intelligence.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tasks.map((t, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 16px', borderRadius: 8,
                  background: t.done ? `${G}08` : CARD,
                  border: `1px solid ${t.done ? `${G}20` : BORDER}`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%',
                      background: t.done ? G : 'rgba(255,255,255,0.05)',
                      border: `2px solid ${t.done ? G : BORDER}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, color: '#fff',
                    }}>{t.done ? '✓' : ''}</div>
                    <span style={{ fontSize: 13, color: t.done ? 'rgba(255,255,255,0.4)' : '#fff', textDecoration: t.done ? 'line-through' : 'none' }}>{t.label}</span>
                  </div>
                  <span style={{ fontSize: 12, color: t.done ? G : B, fontWeight: 600 }}>+{t.points} pts</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, padding: 12, background: `${B}08`, border: `1px solid ${B}20`, borderRadius: 8, fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
              Completed: {tasks.filter(t => t.done).length}/{tasks.length} | Points earned: {tasks.filter(t => t.done).reduce((s, t) => s + t.points, 0)}
            </div>
          </div>
        )

      case 'portfolio':
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 20 }}>Portfolio Overview</div>
            {/* Balance card */}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 20, marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>Total Balance</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#fff' }}>${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              <div style={{ fontSize: 14, color: totalPnl >= 0 ? G : R, marginTop: 4 }}>{totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)} ({((totalPnl / 100000) * 100).toFixed(2)}%)</div>
            </div>
            {/* Positions */}
            <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 10 }}>Open Positions ({positions.length})</div>
            {positions.length === 0 ? (
              <div style={{ color: 'rgba(255,255,255,0.2)', fontSize: 13 }}>No open positions.</div>
            ) : positions.map(pos => (
              <div key={pos.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 8, padding: 14, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>{pos.token} <span style={{ color: pos.side === 'long' ? G : R, fontSize: 12 }}>{pos.side.toUpperCase()}</span></div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>Entry: ${pos.entry.toLocaleString()} | Size: {pos.size}</div>
                </div>
                <button onClick={() => closePosition(pos)} style={{ padding: '6px 14px', borderRadius: 6, border: `1px solid ${R}30`, background: `${R}10`, color: R, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>Close</button>
              </div>
            ))}
            {/* Trade history */}
            <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', margin: '20px 0 10px' }}>Trade History</div>
            {tradeHistory.length === 0 ? (
              <div style={{ color: 'rgba(255,255,255,0.2)', fontSize: 13 }}>No trades yet.</div>
            ) : tradeHistory.map((t: any, i: number) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid rgba(255,255,255,0.03)`, fontSize: 12 }}>
                <div><span style={{ color: '#fff' }}>{t.token}</span> <span style={{ color: t.side === 'long' ? G : R }}>{t.side}</span></div>
                <div style={{ display: 'flex', gap: 16 }}>
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>${t.entry_price?.toLocaleString()} → ${t.exit_price?.toLocaleString()}</span>
                  <span style={{ color: t.pnl >= 0 ? G : R, fontFamily: 'monospace', fontWeight: 600 }}>{t.pnl >= 0 ? '+' : ''}${t.pnl?.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )

      case 'analytics':
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 20 }}>Trading Analytics</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
              {[
                { label: 'Win Rate', value: `${winRate}%`, color: winRate >= 50 ? G : R },
                { label: 'Total Trades', value: trades, color: '#fff' },
                { label: 'Total P&L', value: `$${totalPnl.toFixed(2)}`, color: totalPnl >= 0 ? G : R },
                { label: 'Avg Win', value: tradeHistory.filter((t: any) => t.pnl > 0).length > 0 ? `$${(tradeHistory.filter((t: any) => t.pnl > 0).reduce((s: number, t: any) => s + t.pnl, 0) / tradeHistory.filter((t: any) => t.pnl > 0).length).toFixed(2)}` : '$0', color: G },
                { label: 'Avg Loss', value: tradeHistory.filter((t: any) => t.pnl < 0).length > 0 ? `$${(tradeHistory.filter((t: any) => t.pnl < 0).reduce((s: number, t: any) => s + t.pnl, 0) / tradeHistory.filter((t: any) => t.pnl < 0).length).toFixed(2)}` : '$0', color: R },
                { label: 'Best Trade', value: tradeHistory.length > 0 ? `$${Math.max(...tradeHistory.map((t: any) => t.pnl || 0)).toFixed(2)}` : '$0', color: G },
              ].map((s, i) => (
                <div key={i} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 8, padding: 14 }}>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.5px', marginBottom: 4 }}>{s.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>
            {/* Token performance */}
            <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 10 }}>Performance by Token</div>
            {Object.entries(tradeHistory.reduce((acc: any, t: any) => {
              if (!acc[t.token]) acc[t.token] = { trades: 0, pnl: 0, wins: 0 }
              acc[t.token].trades++
              acc[t.token].pnl += t.pnl || 0
              if (t.pnl > 0) acc[t.token].wins++
              return acc
            }, {})).map(([token, stats]: any) => (
              <div key={token} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: CARD, border: `1px solid ${BORDER}`, borderRadius: 6, marginBottom: 6, fontSize: 13 }}>
                <span style={{ fontWeight: 600, color: '#fff' }}>{token}</span>
                <div style={{ display: 'flex', gap: 16 }}>
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>{stats.trades} trades</span>
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>{stats.trades > 0 ? Math.round((stats.wins / stats.trades) * 100) : 0}% WR</span>
                  <span style={{ color: stats.pnl >= 0 ? G : R, fontFamily: 'monospace' }}>{stats.pnl >= 0 ? '+' : ''}${stats.pnl.toFixed(2)}</span>
                </div>
              </div>
            ))}
            {tradeHistory.length === 0 && <div style={{ color: 'rgba(255,255,255,0.2)', fontSize: 13 }}>Trade to see analytics.</div>}
          </div>
        )

      case 'coach':
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 4 }}>Atlas Coach</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>Your personal AI coach analyzes your trading behavior and provides feedback.</div>
            {/* AI Avatar */}
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 20 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: `${G}15`, border: `2px solid ${G}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="24" height="24" viewBox="0 0 28 28" fill="none" stroke={G} strokeWidth="1.2"><circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="3" fill={G}/></svg>
              </div>
              <div style={{ background: `${G}08`, border: `1px solid ${G}20`, borderRadius: 12, padding: 16, flex: 1 }}>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.7 }}>
                  {coaching || 'Start trading to receive personalized coaching. I analyze your patterns, habits, and performance to help you improve.'}
                </div>
              </div>
            </div>
            <button onClick={fetchCoaching} style={{ padding: '10px 20px', borderRadius: 8, border: `1px solid ${G}30`, background: `${G}10`, color: G, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>Refresh Coaching</button>
            {/* Stats the coach watches */}
            <div style={{ marginTop: 24, fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 10 }}>What Atlas Watches</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {[
                { label: 'Win Rate', value: `${winRate}%`, status: winRate >= 50 ? 'good' : 'needs work' },
                { label: 'Avg Hold Time', value: tradeHistory.length > 0 ? `${Math.round(tradeHistory.reduce((s: number, t: any) => s + (t.hold_duration_minutes || 0), 0) / tradeHistory.length)} min` : 'N/A', status: 'tracking' },
                { label: 'Overtrading', value: trades > 20 ? 'Detected' : 'None', status: trades > 20 ? 'warning' : 'good' },
                { label: 'Revenge Trading', value: 'Monitoring', status: 'tracking' },
                { label: 'Best Token', value: tradeHistory.length > 0 ? Object.entries(tradeHistory.reduce((a: any, t: any) => { a[t.token] = (a[t.token] || 0) + (t.pnl || 0); return a }, {})).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'N/A' : 'N/A', status: 'tracking' },
                { label: 'Risk/Reward', value: 'Analyzing', status: 'tracking' },
              ].map((s, i) => (
                <div key={i} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 6, padding: 10 }}>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 2 }}>{s.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: s.status === 'good' ? G : s.status === 'warning' ? R : '#fff' }}>{s.value}</div>
                </div>
              ))}
            </div>
          </div>
        )

      case 'progress':
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 20 }}>Your Progress</div>
            {/* Level */}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 20, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 14, color: '#fff', fontWeight: 600 }}>Intelligence Level {intelligenceLevel}</span>
                <span style={{ fontSize: 12, color: B }}>Level {intelligenceLevel + 1} →</span>
              </div>
              <div style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.05)' }}>
                <div style={{ height: '100%', borderRadius: 4, background: `linear-gradient(90deg, ${B}, ${G})`, width: `${Math.min(100, (trades / (intelligenceLevel * 10)) * 100)}%`, transition: 'width 0.5s' }} />
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginTop: 6 }}>{trades} / {intelligenceLevel * 10} trades to next level</div>
            </div>
            {/* Milestones */}
            <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 12 }}>Milestones</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {milestones.map((m, i) => (
                <div key={i} style={{
                  padding: 16, borderRadius: 10, textAlign: 'center',
                  background: m.done ? `${G}08` : CARD,
                  border: `1px solid ${m.done ? `${G}25` : BORDER}`,
                }}>
                  <div style={{ fontSize: 28, marginBottom: 6, filter: m.done ? 'none' : 'grayscale(1) opacity(0.3)' }}>{m.icon}</div>
                  <div style={{ fontSize: 12, color: m.done ? G : 'rgba(255,255,255,0.2)', fontWeight: 600 }}>{m.label}</div>
                  <div style={{ fontSize: 10, color: m.done ? `${G}80` : 'rgba(255,255,255,0.1)', marginTop: 2 }}>{m.done ? 'Completed' : 'Locked'}</div>
                </div>
              ))}
            </div>
            {/* Stats */}
            <div style={{ marginTop: 20, padding: 14, background: `${B}08`, border: `1px solid ${B}20`, borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: B, fontWeight: 600, marginBottom: 8 }}>LEARNING POINTS</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>{learningPoints}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>+{trades * 2} from trades, +{wins * 5} from wins</div>
            </div>
          </div>
        )

      case 'leaderboard':
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 4 }}>Leaderboard</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>Top traders in the Atlas Academy sandbox.</div>
            {[
              { rank: 1, name: 'CryptoWhale', score: 2450, winRate: 72, pnl: '+$12,340' },
              { rank: 2, name: 'DeFiMaster', score: 2100, winRate: 68, pnl: '+$8,920' },
              { rank: 3, name: 'SOLHunter', score: 1800, winRate: 65, pnl: '+$6,150' },
              { rank: 4, name: 'You', score: learningPoints, winRate, pnl: `${totalPnl >= 0 ? '+' : ''}$${totalPnl.toFixed(2)}` },
              { rank: 5, name: 'SwingKing', score: 950, winRate: 55, pnl: '+$2,100' },
              { rank: 6, name: 'ScalpBot', score: 720, winRate: 52, pnl: '+$1,400' },
              { rank: 7, name: 'HODLer', score: 500, winRate: 48, pnl: '-$350' },
              { rank: 8, name: 'NewbTrader', score: 200, winRate: 35, pnl: '-$1,200' },
            ].sort((a, b) => b.score - a.score).map((u, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 14px', borderRadius: 8, marginBottom: 4,
                background: u.name === 'You' ? `${B}10` : CARD,
                border: `1px solid ${u.name === 'You' ? `${B}25` : BORDER}`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: i < 3 ? Y : 'rgba(255,255,255,0.3)', minWidth: 20 }}>#{i + 1}</span>
                  <span style={{ fontSize: 13, color: u.name === 'You' ? B : '#fff', fontWeight: u.name === 'You' ? 700 : 400 }}>{u.name}</span>
                </div>
                <div style={{ display: 'flex', gap: 20, fontSize: 12 }}>
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>{u.winRate}% WR</span>
                  <span style={{ color: u.pnl.startsWith('+') ? G : R, fontFamily: 'monospace' }}>{u.pnl}</span>
                  <span style={{ color: B, fontWeight: 600 }}>{u.score} pts</span>
                </div>
              </div>
            ))}
          </div>
        )

      case 'settings':
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 20 }}>Settings</div>
            {[
              { label: 'Starting Balance', value: '$100,000', desc: 'Reset to change' },
              { label: 'Default Token', value: selectedToken, desc: 'Used for quick trades' },
              { label: 'AI Coach', value: 'Enabled', desc: 'Analyzes your behavior' },
              { label: 'Notifications', value: 'On', desc: 'Trade alerts and coaching' },
              { label: 'Leaderboard', value: 'Public', desc: 'Your rank is visible' },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: `1px solid rgba(255,255,255,0.03)` }}>
                <div>
                  <div style={{ fontSize: 13, color: '#fff' }}>{s.label}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>{s.desc}</div>
                </div>
                <span style={{ fontSize: 13, color: B }}>{s.value}</span>
              </div>
            ))}
            <button onClick={resetAccount} style={{ marginTop: 20, padding: '10px 20px', borderRadius: 8, border: `1px solid ${R}30`, background: `${R}08`, color: R, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', width: '100%' }}>Reset Account to $100,000</button>
          </div>
        )

      case 'challenges':
        const challenges = [
          { name: 'The Scalper', desc: 'Make 5 profitable scalp trades (TP under 3%) this week.', reward: 100, progress: Math.min(5, tradeHistory.filter((t: any) => t.pnl > 0 && t.pnl / (t.entry_price * (t.size || 1)) < 0.03).length), target: 5 },
          { name: 'Diamond Hands', desc: 'Hold a winning position for 24+ hours.', reward: 75, progress: tradeHistory.some((t: any) => t.pnl > 0 && (t.hold_duration_minutes || 0) >= 1440) ? 1 : 0, target: 1 },
          { name: 'Risk Master', desc: 'Complete 10 trades without hitting stop loss.', reward: 150, progress: Math.min(10, trades), target: 10 },
          { name: 'Diversifier', desc: 'Trade 5 different tokens in one day.', reward: 80, progress: Math.min(5, new Set(tradeHistory.map((t: any) => t.token)).size), target: 5 },
          { name: 'Bear Survivor', desc: 'Make profit in a bear market regime.', reward: 200, progress: totalPnl > 0 ? 1 : 0, target: 1 },
          { name: 'DCA King', desc: 'Execute 3 DCA entries on the same token.', reward: 90, progress: Math.min(3, trades), target: 3 },
          { name: 'Win Streak', desc: 'Get 5 consecutive winning trades.', reward: 125, progress: Math.min(5, streak), target: 5 },
          { name: 'Perfect Week', desc: 'End the week with positive P&L.', reward: 250, progress: totalPnl > 0 ? 1 : 0, target: 1 },
        ]
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 4 }}>Weekly Challenges</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>Complete challenges to earn bonus points and prove your trading skills.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {challenges.map((c, i) => {
                const completed = c.progress >= c.target
                const active = c.progress > 0 && !completed
                return (
                  <div key={i} style={{
                    background: CARD, borderRadius: 10, padding: 16,
                    border: `1px solid ${completed ? `${G}40` : active ? `${B}40` : BORDER}`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 15, fontWeight: 700, color: completed ? G : active ? B : 'rgba(255,255,255,0.4)' }}>{c.name}</span>
                        <span style={{
                          fontSize: 10, padding: '2px 8px', borderRadius: 10, fontWeight: 600,
                          background: completed ? `${G}15` : active ? `${B}15` : 'rgba(255,255,255,0.05)',
                          color: completed ? G : active ? B : 'rgba(255,255,255,0.3)',
                          border: `1px solid ${completed ? `${G}30` : active ? `${B}30` : 'rgba(255,255,255,0.08)'}`,
                        }}>{completed ? 'Completed' : active ? 'Active' : 'Locked'}</span>
                      </div>
                      <span style={{ fontSize: 12, color: completed ? G : Y, fontWeight: 600 }}>+{c.reward} pts</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 10 }}>{c.desc}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)' }}>
                        <div style={{
                          height: '100%', borderRadius: 3, transition: 'width 0.5s',
                          width: `${Math.min(100, (c.progress / c.target) * 100)}%`,
                          background: completed ? G : active ? B : 'rgba(255,255,255,0.1)',
                        }} />
                      </div>
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', minWidth: 36, textAlign: 'right' }}>{c.progress}/{c.target}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )

      case 'learn':
        const modules = [
          { title: 'Market Regimes 101', lessons: ['What is a bull market', 'What is a bear market', 'Sideways markets', 'Volatility regimes', 'How to detect regime shifts'], progress: 0 },
          { title: 'Risk Management', lessons: ['Position sizing', 'Stop losses', 'Take profit', 'Risk/reward ratio', 'Kelly criterion'], progress: 0 },
          { title: 'Strategy Building', lessons: ['Scalping basics', 'Swing trading', 'DCA strategy', 'Trend following'], progress: 0 },
          { title: 'Technical Analysis', lessons: ['Support/resistance', 'RSI', 'MACD', 'Volume analysis', 'Chart patterns'], progress: 0 },
          { title: 'Trading Psychology', lessons: ['FOMO', 'Revenge trading', 'Fear of loss', 'Discipline'], progress: 0 },
          { title: 'DeFi & Perps', lessons: ['What are perps', 'Leverage explained', 'Funding rates', 'Liquidation'], progress: 0 },
        ]
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 4 }}>Trading Education</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>Learn the fundamentals of trading with structured lessons.</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
              {modules.map((m, i) => (
                <div key={i} style={{
                  background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 18,
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 6 }}>{m.title}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginBottom: 12 }}>{m.lessons.length} lessons</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 14 }}>
                      {m.lessons.map((l, j) => (
                        <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>
                          <div style={{ width: 16, height: 16, borderRadius: '50%', border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, flexShrink: 0 }}>
                            {j < m.progress ? '✓' : ''}
                          </div>
                          {l}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>{m.progress}/{m.lessons.length} completed</span>
                    </div>
                    <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.05)', marginBottom: 12 }}>
                      <div style={{ height: '100%', borderRadius: 2, background: B, width: `${(m.progress / m.lessons.length) * 100}%` }} />
                    </div>
                    <button style={{
                      width: '100%', padding: '8px 0', borderRadius: 6, border: `1px solid ${B}30`,
                      background: `${B}10`, color: B, fontSize: 12, fontWeight: 600,
                      cursor: 'pointer', fontFamily: 'inherit',
                    }}>{m.progress > 0 ? 'Continue' : 'Start'}</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )

      case 'achievements':
        const achievements = [
          { icon: '🩸', title: 'First Blood', desc: 'Complete your first trade', unlocked: trades >= 1 },
          { icon: '👣', title: 'Getting Started', desc: 'Complete 5 trades', unlocked: trades >= 5 },
          { icon: '📊', title: 'Trader', desc: 'Complete 25 trades', unlocked: trades >= 25 },
          { icon: '🎖️', title: 'Veteran', desc: 'Complete 100 trades', unlocked: trades >= 100 },
          { icon: '✅', title: 'Winner', desc: 'Win your first trade', unlocked: wins >= 1 },
          { icon: '📈', title: 'Consistent', desc: 'Reach 60% win rate with 10+ trades', unlocked: trades >= 10 && winRate >= 60 },
          { icon: '🎯', title: 'Sharpshooter', desc: 'Reach 75% win rate with 20+ trades', unlocked: trades >= 20 && winRate >= 75 },
          { icon: '💰', title: 'Money Maker', desc: 'Total P&L over $1,000', unlocked: totalPnl >= 1000 },
          { icon: '🏦', title: 'Big League', desc: 'Total P&L over $10,000', unlocked: totalPnl >= 10000 },
          { icon: '⚡', title: 'Level 2', desc: 'Reach Intelligence Level 2', unlocked: intelligenceLevel >= 2 },
          { icon: '🔥', title: 'Level 3', desc: 'Reach Intelligence Level 3', unlocked: intelligenceLevel >= 3 },
          { icon: '💎', title: 'Level 5', desc: 'Reach Intelligence Level 5', unlocked: intelligenceLevel >= 5 },
          { icon: '🔥', title: 'Streak King', desc: '5-day trading streak', unlocked: streak >= 5 },
          { icon: '📚', title: 'Scholar', desc: 'Complete a learning module', unlocked: false },
          { icon: '👑', title: 'Champion', desc: 'Reach #1 on leaderboard', unlocked: false },
        ]
        return (
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 4 }}>Achievements</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>Unlock badges by hitting trading milestones. {achievements.filter(a => a.unlocked).length}/{achievements.length} unlocked.</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {achievements.map((a, i) => (
                <div key={i} style={{
                  background: CARD, borderRadius: 10, padding: 16, textAlign: 'center',
                  border: `1px solid ${a.unlocked ? `${G}40` : BORDER}`,
                  boxShadow: a.unlocked ? `0 0 12px ${G}15` : 'none',
                  opacity: a.unlocked ? 1 : 0.5,
                }}>
                  <div style={{ fontSize: 32, marginBottom: 8, filter: a.unlocked ? 'none' : 'grayscale(1)' }}>
                    {a.unlocked ? a.icon : '🔒'}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: a.unlocked ? '#fff' : 'rgba(255,255,255,0.3)', marginBottom: 4 }}>{a.title}</div>
                  <div style={{ fontSize: 11, color: a.unlocked ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.15)', lineHeight: 1.4 }}>{a.desc}</div>
                  <div style={{ fontSize: 10, marginTop: 8, color: a.unlocked ? G : 'rgba(255,255,255,0.15)', fontWeight: 600 }}>{a.unlocked ? 'Unlocked' : 'Locked'}</div>
                </div>
              ))}
            </div>
          </div>
        )

      case 'daily':
        const fetchBrief = async () => {
          try {
            const res = await fetch('/api/ai/copilot', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ message: 'what is the market doing' }),
            })
            if (res.ok) {
              const d = await res.json()
              setDailyBrief(d.response || d.message || JSON.stringify(d))
              setDailyBriefTime(new Date().toLocaleTimeString())
            }
          } catch {
            setDailyBrief('')
          }
        }
        if (!dailyBriefTime) fetchBrief()
        const todayDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
        return (
          <div style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: `${B}15`, border: `2px solid ${B}40`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 28 28" fill="none" stroke={B} strokeWidth="1.2"><circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="3" fill={B}/></svg>
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', letterSpacing: '1px' }}>ATLAS DAILY BRIEF</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>{todayDate}</div>
              </div>
            </div>

            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 18, marginTop: 20, marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: B, fontWeight: 600, letterSpacing: '0.5px', marginBottom: 12 }}>MARKET OVERVIEW</div>
              {dailyBrief ? (
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.7 }}>{dailyBrief}</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Market regime: <span style={{ color: Y }}>Analyzing...</span></div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Top opportunity: <span style={{ color: Y }}>Checking signals...</span></div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Risk level: <span style={{ color: Y }}>Monitoring...</span></div>
                </div>
              )}
            </div>

            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 18, marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: G, fontWeight: 600, letterSpacing: '0.5px', marginBottom: 12 }}>TODAY'S FOCUS</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span style={{ color: G, fontSize: 14 }}>•</span>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.5 }}>Focus on SOL scalp setups — highest win rate in simulations</span>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span style={{ color: R, fontSize: 14 }}>•</span>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.5 }}>Avoid ETH longs — bearish structure intact</span>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span style={{ color: Y, fontSize: 14 }}>•</span>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.5 }}>Keep position sizes small — volatility is elevated</span>
                </div>
              </div>
            </div>

            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', textAlign: 'center', padding: '10px 0' }}>
              Atlas updates this brief every hour. Last updated: {dailyBriefTime || 'Loading...'}
            </div>
          </div>
        )

      default: // trade
        return null // rendered in main layout
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: BG, fontFamily: "'Inter', sans-serif", color: '#e2e8f0' }}>
      {/* Sidebar */}
      <div style={{ width: 200, background: '#0d1117', borderRight: `1px solid ${BORDER}`, display: 'flex', flexDirection: 'column', padding: '16px 0', flexShrink: 0 }}>
        {/* Logo */}
        <div style={{ padding: '0 16px 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: `${B}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 28 28" fill="none" stroke={B} strokeWidth="1.5"><circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="3" fill={B}/></svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>ATLAS</div>
            <div style={{ fontSize: 9, color: B, letterSpacing: '1px' }}>ACADEMY</div>
          </div>
        </div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', padding: '0 16px 12px', letterSpacing: '0.5px' }}>Intelligence Training Ground</div>

        {sidebarItems.map(item => (
          <button key={item.id} onClick={() => setActiveTab(item.id)} style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', width: '100%',
            background: activeTab === item.id ? `${B}15` : 'transparent',
            border: 'none', borderLeft: activeTab === item.id ? `2px solid ${B}` : '2px solid transparent',
            color: activeTab === item.id ? '#fff' : 'rgba(255,255,255,0.4)',
            fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
          }}>
            <span style={{ fontSize: 16 }}>{item.icon}</span> {item.label}
          </button>
        ))}

        {/* Streak */}
        <div style={{ margin: 'auto 16px 16px', padding: 12, background: `${G}10`, border: `1px solid ${G}20`, borderRadius: 8 }}>
          <div style={{ fontSize: 10, color: G, letterSpacing: '1px', marginBottom: 4 }}>TRADING STREAK</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#fff' }}>{streak} <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>Days</span></div>
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {/* Top stats bar — always visible */}
        <div style={{ display: 'flex', gap: 16, padding: '16px 20px', borderBottom: `1px solid ${BORDER}`, flexWrap: 'wrap' }}>
          {[
            { label: 'Intelligence Level', value: intelligenceLevel, sub: `Next: Lvl ${intelligenceLevel + 1}`, color: B },
            { label: 'Trades Learned', value: trades, sub: trades > 0 ? `+${trades} today` : 'Start trading', color: '#fff' },
            { label: 'Markets Studied', value: Object.keys(prices).length * trades + 14, sub: 'Expanding', color: '#fff' },
            { label: 'Network Confidence', value: `${networkConfidence}%`, sub: networkConfidence > 60 ? 'Strong' : 'Building', color: networkConfidence > 60 ? G : Y },
            { label: 'Learning Points', value: learningPoints, sub: '+today', color: B },
          ].map((s, i) => (
            <div key={i} style={{ flex: 1, minWidth: 120, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 8, padding: '12px 14px' }}>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.5px', marginBottom: 6 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)', marginTop: 2 }}>{s.sub}</div>
            </div>
          ))}
        </div>

        {activeTab !== 'trade' ? renderContent() : (
        <div style={{ display: 'flex', gap: 16, padding: 20 }}>
          {/* Left column */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Mock Trade */}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', background: `${G}08`, borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: G, letterSpacing: '1px' }}>MOCK TRADE</span>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>Paper Trading Mode</span>
              </div>
              <div style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                {/* Token select */}
                <div>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>Token</div>
                  <select value={selectedToken} onChange={e => setSelectedToken(e.target.value)} style={{
                    padding: '8px 12px', borderRadius: 6, background: '#1a2332', border: `1px solid ${BORDER}`,
                    color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none', minWidth: 90,
                  }}>
                    {Object.keys(INITIAL_PRICES).map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                {/* Side */}
                <div>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>Side</div>
                  <div style={{ display: 'flex', borderRadius: 6, overflow: 'hidden' }}>
                    <button onClick={() => setSide('LONG')} style={{ padding: '8px 16px', border: 'none', background: side === 'LONG' ? G : '#1a2332', color: side === 'LONG' ? '#000' : 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>LONG</button>
                    <button onClick={() => setSide('SHORT')} style={{ padding: '8px 16px', border: 'none', background: side === 'SHORT' ? R : '#1a2332', color: side === 'SHORT' ? '#fff' : 'rgba(255,255,255,0.4)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>SHORT</button>
                  </div>
                </div>
                {/* Amount */}
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>Amount</div>
                  <input value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" type="number" style={{
                    width: '100%', padding: '8px 12px', borderRadius: 6, background: '#1a2332', border: `1px solid ${BORDER}`,
                    color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none',
                  }} />
                </div>
                {/* Price */}
                <div>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>Price</div>
                  <div style={{ padding: '8px 12px', borderRadius: 6, background: '#1a2332', border: `1px solid ${BORDER}`, fontSize: 13, color: G, fontFamily: 'monospace' }}>
                    ${(prices[selectedToken] || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
                {/* Submit */}
                <button onClick={openPosition} style={{
                  padding: '8px 24px', borderRadius: 6, border: 'none',
                  background: side === 'LONG' ? G : R, color: side === 'LONG' ? '#000' : '#fff',
                  fontSize: 13, fontWeight: 700, cursor: 'pointer',
                }}>Open Position</button>
              </div>
            </div>

            {/* Open Positions */}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', background: `${B}08`, borderBottom: `1px solid ${BORDER}` }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: B, letterSpacing: '1px' }}>OPEN POSITIONS ({positions.length})</span>
              </div>
              {positions.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 13 }}>No open positions. Place your first trade above.</div>
              ) : (
                <div style={{ padding: '0 14px 14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '80px 60px 100px 80px 80px 80px', gap: 8, padding: '10px 0', borderBottom: `1px solid ${BORDER}`, fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>
                    <span>TOKEN</span><span>SIDE</span><span>ENTRY</span><span>SIZE</span><span>P&L</span><span></span>
                  </div>
                  {positions.map(pos => (
                    <div key={pos.id} style={{ display: 'grid', gridTemplateColumns: '80px 60px 100px 80px 80px 80px', gap: 8, padding: '8px 0', borderBottom: `1px solid rgba(255,255,255,0.03)`, alignItems: 'center', fontSize: 12 }}>
                      <span style={{ fontWeight: 600, color: '#fff' }}>{pos.token}</span>
                      <span style={{ color: pos.side === 'long' ? G : R, fontWeight: 600, textTransform: 'uppercase', fontSize: 11 }}>{pos.side}</span>
                      <span style={{ fontFamily: 'monospace', color: 'rgba(255,255,255,0.5)' }}>${pos.entry.toLocaleString()}</span>
                      <span style={{ color: 'rgba(255,255,255,0.5)' }}>{pos.size}</span>
                      <span style={{ color: pos.pnl >= 0 ? G : R, fontFamily: 'monospace' }}>${pos.pnl.toFixed(2)}</span>
                      <button onClick={() => closePosition(pos)} style={{ padding: '4px 10px', borderRadius: 4, border: `1px solid ${R}30`, background: `${R}10`, color: R, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit' }}>Close</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Atlas Learning Timeline */}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: B, letterSpacing: '1px', marginBottom: 12 }}>ATLAS LEARNING TIMELINE</div>
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
                {milestones.map((m, i) => (
                  <div key={i} style={{
                    minWidth: 90, padding: '10px 8px', borderRadius: 8, textAlign: 'center',
                    background: m.done ? `${G}10` : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${m.done ? `${G}25` : BORDER}`,
                  }}>
                    <div style={{ fontSize: 20, marginBottom: 4, filter: m.done ? 'none' : 'grayscale(1) opacity(0.3)' }}>{m.icon}</div>
                    <div style={{ fontSize: 10, color: m.done ? G : 'rgba(255,255,255,0.2)' }}>{m.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div style={{ width: 280, display: 'flex', flexDirection: 'column', gap: 16, flexShrink: 0 }}>
            {/* Atlas Reactor (AI avatar + balance) */}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: B, letterSpacing: '1px', marginBottom: 10 }}>ATLAS REACTOR</div>
              <div style={{ width: 60, height: 60, borderRadius: '50%', background: `${B}15`, border: `2px solid ${B}40`, margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke={B} strokeWidth="1.2"><circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="3" fill={B}/><path d="M14 4v3M14 21v3M4 14h3M21 14h3"/></svg>
              </div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>Total Trading Balance</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#fff' }}>${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              <div style={{ fontSize: 13, color: totalPnl >= 0 ? G : R, marginTop: 4 }}>
                {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)} ({((totalPnl / 100000) * 100).toFixed(2)}%)
              </div>
            </div>

            {/* Market Overview */}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: B, letterSpacing: '1px', marginBottom: 10 }}>MARKET OVERVIEW</div>
              {['BTC', 'ETH', 'SOL'].map(t => (
                <div key={t} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: `1px solid rgba(255,255,255,0.03)` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 24, height: 24, borderRadius: 6, background: `${B}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: B }}>{t[0]}</div>
                    <span style={{ fontSize: 12, color: '#fff' }}>{t}</span>
                  </div>
                  <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'rgba(255,255,255,0.6)' }}>${prices[t]?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              ))}
            </div>

            {/* Atlas Coach */}
            <div style={{ background: CARD, border: `1px solid ${G}20`, borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: G, letterSpacing: '1px', marginBottom: 10 }}>ATLAS COACH</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>
                {coaching || 'Start trading to receive personalized coaching from Atlas.'}
              </div>
              <button onClick={fetchCoaching} style={{ marginTop: 10, padding: '6px 14px', borderRadius: 6, border: `1px solid ${G}30`, background: `${G}10`, color: G, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit' }}>Refresh Coaching</button>
            </div>

            {/* Recent Trades */}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', letterSpacing: '1px', marginBottom: 10 }}>RECENT TRADES</div>
              {tradeHistory.length === 0 ? (
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.15)' }}>No trades yet.</div>
              ) : tradeHistory.slice(0, 5).map((t: any, i: number) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: `1px solid rgba(255,255,255,0.03)`, fontSize: 12 }}>
                  <span style={{ color: 'rgba(255,255,255,0.5)' }}>{t.token} {t.side}</span>
                  <span style={{ color: t.pnl >= 0 ? G : R, fontFamily: 'monospace' }}>{t.pnl >= 0 ? '+' : ''}${t.pnl?.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Reset */}
            <button onClick={resetAccount} style={{
              padding: '8px 0', borderRadius: 6, border: `1px solid ${R}20`, background: `${R}08`,
              color: R, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit', width: '100%',
            }}>Reset Account</button>
          </div>
        </div>
        )}
      </div>
    </div>
  )
}
