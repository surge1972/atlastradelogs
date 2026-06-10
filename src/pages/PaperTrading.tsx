import { useState, useEffect, useCallback } from 'react'

const G = '#22c55e'
const R = '#ef4444'
const B = '#1a8fff'
const A = '#f59e0b'
const BG = '#060a12'
const CD = '#0a0f1a'
const BD = '#1a2538'

/* ─── Types ─── */
type Position = {
  id: number
  asset: string
  direction: 'LONG' | 'SHORT'
  entry: number
  current: number
  size: number
  pnl: number
  pnlPct: number
  sl: number | null
  tp: number | null
  atlasScore: number
  openTime: string
}

type ClosedTrade = {
  id: number
  asset: string
  direction: 'LONG' | 'SHORT'
  entry: number
  exit: number
  pnl: number
  atlasScore: number
  timeAgo: string
}

type TradeForm = {
  asset: string
  direction: 'LONG' | 'SHORT'
  size: string
  entryPrice: string
  stopLoss: string
  takeProfit: string
}

/* ─── Constants ─── */
const ASSETS = [
  'BTC', 'ETH', 'SOL', 'ARB', 'AVAX', 'LINK', 'DOT', 'MATIC',
  'OP', 'APT', 'SUI', 'NEAR', 'ATOM', 'INJ', 'TIA', 'DOGE',
]

const ASSET_PRICES: Record<string, number> = {
  BTC: 68150, ETH: 3790, SOL: 172.30, ARB: 1.22, AVAX: 38.50,
  LINK: 17.80, DOT: 7.45, MATIC: 0.72, OP: 2.65, APT: 9.30,
  SUI: 1.85, NEAR: 7.20, ATOM: 9.10, INJ: 28.40, TIA: 11.60, DOGE: 0.165,
}

/* ─── Mock Data ─── */
const INITIAL_POSITIONS: Position[] = [
  { id: 1, asset: 'BTC', direction: 'LONG', entry: 67420, current: 68150, size: 3000, pnl: 32.45, pnlPct: 1.08, sl: 66500, tp: 70000, atlasScore: 82, openTime: '2h 15m' },
  { id: 2, asset: 'ETH', direction: 'LONG', entry: 3845, current: 3790, size: 2000, pnl: -28.62, pnlPct: -1.43, sl: 3700, tp: 4200, atlasScore: 71, openTime: '4h 32m' },
  { id: 3, asset: 'SOL', direction: 'SHORT', entry: 178.50, current: 172.30, size: 1500, pnl: 52.10, pnlPct: 3.47, sl: null, tp: 165, atlasScore: 88, openTime: '1h 48m' },
  { id: 4, asset: 'ARB', direction: 'LONG', entry: 1.24, current: 1.22, size: 800, pnl: -12.90, pnlPct: -1.61, sl: 1.15, tp: null, atlasScore: 45, openTime: '6h 10m' },
]

const CLOSED_TRADES: ClosedTrade[] = [
  { id: 101, asset: 'BTC', direction: 'LONG', entry: 65200, exit: 67420, pnl: 135.20, atlasScore: 85, timeAgo: '2d ago' },
  { id: 102, asset: 'SOL', direction: 'SHORT', entry: 195.40, exit: 178.50, pnl: 187.50, atlasScore: 91, timeAgo: '3d ago' },
  { id: 103, asset: 'DOGE', direction: 'LONG', entry: 0.182, exit: 0.165, pnl: -89.30, atlasScore: 32, timeAgo: '4d ago' },
  { id: 104, asset: 'ETH', direction: 'LONG', entry: 3620, exit: 3845, pnl: 98.40, atlasScore: 78, timeAgo: '5d ago' },
  { id: 105, asset: 'AVAX', direction: 'SHORT', entry: 42.10, exit: 38.50, pnl: 64.20, atlasScore: 74, timeAgo: '6d ago' },
  { id: 106, asset: 'LINK', direction: 'LONG', entry: 16.90, exit: 17.80, pnl: 45.80, atlasScore: 69, timeAgo: '7d ago' },
  { id: 107, asset: 'OP', direction: 'LONG', entry: 2.85, exit: 2.65, pnl: -35.40, atlasScore: 41, timeAgo: '8d ago' },
  { id: 108, asset: 'DOT', direction: 'SHORT', entry: 8.20, exit: 7.45, pnl: 52.30, atlasScore: 80, timeAgo: '9d ago' },
  { id: 109, asset: 'NEAR', direction: 'LONG', entry: 6.80, exit: 7.20, pnl: 28.60, atlasScore: 66, timeAgo: '10d ago' },
  { id: 110, asset: 'ATOM', direction: 'SHORT', entry: 10.50, exit: 9.10, pnl: 72.10, atlasScore: 83, timeAgo: '11d ago' },
]

/* ─── Helpers ─── */
const fmt = (n: number, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const fmtUsd = (n: number, d = 2) => '$' + fmt(Math.abs(n), d)
const pnlColor = (n: number) => n >= 0 ? G : R
const pnlSign = (n: number) => n >= 0 ? '+' : ''

function atlasScoreColor(s: number) {
  if (s >= 70) return G
  if (s >= 40) return A
  return R
}

function priceDisplay(n: number): string {
  if (n >= 1000) return fmt(n, 2)
  if (n >= 1) return fmt(n, 2)
  return fmt(n, 3)
}

/* ─── Shared Styles ─── */
const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }
const card: React.CSSProperties = {
  background: CD,
  border: `1px solid ${BD}`,
  borderRadius: 10,
  padding: 16,
}
const pill = (bg: string): React.CSSProperties => ({
  display: 'inline-block',
  background: bg + '22',
  color: bg,
  fontSize: 11,
  fontWeight: 700,
  padding: '2px 8px',
  borderRadius: 20,
  letterSpacing: 0.5,
  textTransform: 'uppercase' as const,
})
const inputStyle: React.CSSProperties = {
  width: '100%',
  background: BG,
  border: `1px solid ${BD}`,
  borderRadius: 6,
  padding: '8px 10px',
  color: '#e2e8f0',
  fontSize: 13,
  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s, box-shadow 0.2s',
}

/* ─── Flash animation (injected once) ─── */
const FLASH_CSS = `
@keyframes pnlFlash {
  0% { opacity: 1; }
  25% { opacity: 0.4; }
  50% { opacity: 1; }
  75% { opacity: 0.6; }
  100% { opacity: 1; }
}
@keyframes glowPulse {
  0% { box-shadow: 0 0 0 0 rgba(26,143,255,0); }
  50% { box-shadow: 0 0 12px 2px rgba(26,143,255,0.15); }
  100% { box-shadow: 0 0 0 0 rgba(26,143,255,0); }
}
`

/* ────────────────────────────────────────────────── */
export default function PaperTrading() {
  const [positions, setPositions] = useState<Position[]>(INITIAL_POSITIONS)
  const [flashIds, setFlashIds] = useState<Set<number>>(new Set())
  const [form, setForm] = useState<TradeForm>({
    asset: 'BTC',
    direction: 'LONG',
    size: '1000',
    entryPrice: String(ASSET_PRICES['BTC']),
    stopLoss: '',
    takeProfit: '',
  })
  const [showDebate, setShowDebate] = useState(true)
  const [formFocused, setFormFocused] = useState(false)

  /* Inject keyframes once */
  useEffect(() => {
    const id = 'paper-trading-css'
    if (!document.getElementById(id)) {
      const s = document.createElement('style')
      s.id = id
      s.textContent = FLASH_CSS
      document.head.appendChild(s)
    }
  }, [])

  /* Simulate tiny price ticks every 3s */
  useEffect(() => {
    const iv = setInterval(() => {
      setPositions(prev => {
        const updated = prev.map(p => {
          const jitter = (Math.random() - 0.48) * p.current * 0.002
          const newCur = +(p.current + jitter).toFixed(p.current >= 100 ? 2 : p.current >= 1 ? 2 : 4)
          const diff = p.direction === 'LONG' ? newCur - p.entry : p.entry - newCur
          const newPnl = +(diff / p.entry * p.size).toFixed(2)
          const newPct = +(diff / p.entry * 100).toFixed(2)
          return { ...p, current: newCur, pnl: newPnl, pnlPct: newPct }
        })
        setFlashIds(new Set(updated.map(p => p.id)))
        setTimeout(() => setFlashIds(new Set()), 600)
        return updated
      })
    }, 3000)
    return () => clearInterval(iv)
  }, [])

  /* Auto-fill entry price on asset change */
  const handleAssetChange = useCallback((asset: string) => {
    setForm(f => ({ ...f, asset, entryPrice: String(ASSET_PRICES[asset] ?? '') }))
  }, [])

  const handleClose = useCallback((id: number) => {
    setPositions(prev => prev.filter(p => p.id !== id))
  }, [])

  const handleSubmit = useCallback(() => {
    const price = parseFloat(form.entryPrice)
    const size = parseFloat(form.size)
    if (!price || !size) return
    const newPos: Position = {
      id: Date.now(),
      asset: form.asset,
      direction: form.direction,
      entry: price,
      current: price,
      size,
      pnl: 0,
      pnlPct: 0,
      sl: form.stopLoss ? parseFloat(form.stopLoss) : null,
      tp: form.takeProfit ? parseFloat(form.takeProfit) : null,
      atlasScore: Math.floor(Math.random() * 40) + 50,
      openTime: '0m',
    }
    setPositions(prev => [newPos, ...prev])
    setShowDebate(true)
  }, [form])

  /* Derived stats */
  const totalPnl = positions.reduce((s, p) => s + p.pnl, 0)
  const portfolioValue = 10000 + totalPnl + CLOSED_TRADES.reduce((s, t) => s + t.pnl, 0)
  const closedPnl = CLOSED_TRADES.reduce((s, t) => s + t.pnl, 0)
  const grandPnl = totalPnl + closedPnl
  const grandPct = (grandPnl / 10000 * 100)

  /* ─── Render ─── */
  return (
    <div style={{
      background: BG,
      color: '#e2e8f0',
      fontFamily: "'Inter', sans-serif",
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>

      {/* ══ TOP BAR ══ */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 24px',
        borderBottom: `1px solid ${BD}`,
        flexShrink: 0,
        gap: 16,
        flexWrap: 'wrap',
      }}>
        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: 1.5 }}>
            <span style={{ color: B }}>PAPER</span>{' '}
            <span style={{ color: '#94a3b8' }}>TRADING</span>
          </span>
          <span style={{
            ...pill(A),
            fontSize: 10,
            background: A + '18',
            border: `1px solid ${A}44`,
          }}>
            SIMULATED
          </span>
        </div>

        {/* Portfolio value */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
          <div>
            <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1 }}>Portfolio</div>
            <div style={{ ...mono, fontSize: 26, fontWeight: 700, color: pnlColor(grandPnl) }}>
              ${fmt(portfolioValue, 2)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1 }}>Starting</div>
            <div style={{ ...mono, fontSize: 14, color: '#94a3b8' }}>$10,000.00</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1 }}>Total P&L</div>
            <div style={{ ...mono, fontSize: 16, fontWeight: 600, color: pnlColor(grandPnl) }}>
              {pnlSign(grandPnl)}${fmt(Math.abs(grandPnl), 2)}{' '}
              <span style={{ fontSize: 12, opacity: 0.8 }}>({pnlSign(grandPct)}{fmt(Math.abs(grandPct), 2)}%)</span>
            </div>
          </div>
        </div>

        {/* Win rate + paper badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            ...mono,
            background: G + '18',
            border: `1px solid ${G}44`,
            color: G,
            borderRadius: 8,
            padding: '6px 14px',
            fontSize: 14,
            fontWeight: 700,
          }}>
            67% Win Rate
          </div>
          <div style={{
            background: A + '12',
            border: `1px dashed ${A}66`,
            color: A,
            borderRadius: 8,
            padding: '6px 14px',
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 1.5,
            textTransform: 'uppercase',
          }}>
            PAPER MODE
          </div>
        </div>
      </div>

      {/* ══ MAIN GRID ══ */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.2fr 1fr 0.9fr',
        gap: 16,
        padding: 16,
        flex: 1,
        minHeight: 0,
        overflow: 'hidden',
      }}>

        {/* ── LEFT: Open Positions ── */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 10 }}>
            Open Positions ({positions.length})
          </div>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4 }}>
            {positions.map(p => (
              <div key={p.id} style={{
                ...card,
                borderLeft: `3px solid ${pnlColor(p.pnl)}`,
                animation: flashIds.has(p.id) ? 'pnlFlash 0.5s ease' : undefined,
              }}>
                {/* Row 1: Asset + direction + atlas + time */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{p.asset}</span>
                    <span style={pill(p.direction === 'LONG' ? G : R)}>{p.direction}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {/* Atlas Score */}
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%',
                      border: `2px solid ${atlasScoreColor(p.atlasScore)}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, color: atlasScoreColor(p.atlasScore),
                      ...mono,
                    }}>
                      {p.atlasScore}
                    </div>
                    <span style={{ fontSize: 11, color: '#64748b' }}>{p.openTime}</span>
                  </div>
                </div>

                {/* Row 2: Prices + PnL */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ ...mono, fontSize: 13, color: '#94a3b8' }}>
                    {priceDisplay(p.entry)} <span style={{ color: '#475569' }}>→</span> <span style={{ color: '#e2e8f0' }}>{priceDisplay(p.current)}</span>
                  </div>
                  <div style={{ ...mono, fontSize: 14, fontWeight: 700, color: pnlColor(p.pnl) }}>
                    {pnlSign(p.pnl)}{fmtUsd(p.pnl)}{' '}
                    <span style={{ fontSize: 11, opacity: 0.8 }}>({pnlSign(p.pnlPct)}{fmt(Math.abs(p.pnlPct))}%)</span>
                  </div>
                </div>

                {/* Row 3: Size + SL/TP + Close */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#64748b' }}>
                    <span>Size: <span style={{ ...mono, color: '#94a3b8' }}>{fmtUsd(p.size)}</span></span>
                    {p.sl !== null && <span>SL: <span style={{ ...mono, color: R }}>{priceDisplay(p.sl)}</span></span>}
                    {p.tp !== null && <span>TP: <span style={{ ...mono, color: G }}>{priceDisplay(p.tp)}</span></span>}
                  </div>
                  <button
                    onClick={() => handleClose(p.id)}
                    style={{
                      background: R + '18',
                      border: `1px solid ${R}44`,
                      color: R,
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      transition: 'background 0.2s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = R + '33')}
                    onMouseLeave={e => (e.currentTarget.style.background = R + '18')}
                  >
                    Close
                  </button>
                </div>
              </div>
            ))}
            {positions.length === 0 && (
              <div style={{ ...card, textAlign: 'center', color: '#475569', padding: 32 }}>
                No open positions. Submit a trade to get started.
              </div>
            )}
          </div>
        </div>

        {/* ── CENTER: Trade Form + Debate ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
          {/* Trade Form */}
          <div style={{
            ...card,
            flexShrink: 0,
            animation: formFocused ? 'glowPulse 2s infinite' : undefined,
            transition: 'box-shadow 0.3s',
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 12 }}>
              New Trade
            </div>

            {/* Asset */}
            <div style={{ marginBottom: 10 }}>
              <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>Asset</label>
              <select
                value={form.asset}
                onChange={e => handleAssetChange(e.target.value)}
                onFocus={() => setFormFocused(true)}
                onBlur={() => setFormFocused(false)}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                {ASSETS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>

            {/* Direction toggle */}
            <div style={{ marginBottom: 10 }}>
              <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>Direction</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['LONG', 'SHORT'] as const).map(d => (
                  <button
                    key={d}
                    onClick={() => setForm(f => ({ ...f, direction: d }))}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      borderRadius: 6,
                      border: form.direction === d
                        ? `1px solid ${d === 'LONG' ? G : R}`
                        : `1px solid ${BD}`,
                      background: form.direction === d
                        ? (d === 'LONG' ? G : R) + '22'
                        : 'transparent',
                      color: form.direction === d
                        ? (d === 'LONG' ? G : R)
                        : '#64748b',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Size + Entry */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>Size (USD)</label>
                <input
                  value={form.size}
                  onChange={e => setForm(f => ({ ...f, size: e.target.value }))}
                  onFocus={() => setFormFocused(true)}
                  onBlur={() => setFormFocused(false)}
                  style={inputStyle}
                  placeholder="1000"
                />
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>Entry Price</label>
                <input
                  value={form.entryPrice}
                  onChange={e => setForm(f => ({ ...f, entryPrice: e.target.value }))}
                  onFocus={() => setFormFocused(true)}
                  onBlur={() => setFormFocused(false)}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* SL / TP */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>Stop Loss</label>
                <input
                  value={form.stopLoss}
                  onChange={e => setForm(f => ({ ...f, stopLoss: e.target.value }))}
                  onFocus={() => setFormFocused(true)}
                  onBlur={() => setFormFocused(false)}
                  style={inputStyle}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>Take Profit</label>
                <input
                  value={form.takeProfit}
                  onChange={e => setForm(f => ({ ...f, takeProfit: e.target.value }))}
                  onFocus={() => setFormFocused(true)}
                  onBlur={() => setFormFocused(false)}
                  style={inputStyle}
                  placeholder="Optional"
                />
              </div>
            </div>

            <button
              onClick={handleSubmit}
              style={{
                width: '100%',
                padding: '10px 0',
                background: B,
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                letterSpacing: 0.5,
                transition: 'opacity 0.2s',
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
            >
              Submit to Atlas
            </button>
          </div>

          {/* Atlas Debate Panel */}
          {showDebate && (
            <div style={{ ...card, flex: 1, overflowY: 'auto', minHeight: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 12 }}>
                Atlas Debate
              </div>

              {/* Bull */}
              <div style={{ marginBottom: 10, padding: 10, background: G + '0a', borderRadius: 8, borderLeft: `3px solid ${G}` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: G, marginBottom: 4 }}>BULL CASE</div>
                <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>
                  BTC showing strong momentum above 200 EMA. Volume profile supports continuation. Institutional flow data positive with 3 consecutive days of ETF inflows.
                </div>
              </div>

              {/* Bear */}
              <div style={{ marginBottom: 10, padding: 10, background: R + '0a', borderRadius: 8, borderLeft: `3px solid ${R}` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: R, marginBottom: 4 }}>BEAR CASE</div>
                <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>
                  RSI overbought at 73, potential reversal at major resistance $69,500. Funding rates elevated across exchanges — crowded long positioning.
                </div>
              </div>

              {/* Risk */}
              <div style={{ marginBottom: 12, padding: 10, background: B + '0a', borderRadius: 8, borderLeft: `3px solid ${B}` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: B, marginBottom: 4 }}>RISK ASSESSMENT</div>
                <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>
                  Position sizing OK at 30% of portfolio. Stop loss placement reasonable below structural support. Risk/reward ratio: 2.1x.
                </div>
              </div>

              {/* Verdict */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: 10, background: BG, borderRadius: 8, border: `1px solid ${BD}`,
              }}>
                <div>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Atlas Score</div>
                  <div style={{ ...mono, fontSize: 22, fontWeight: 700, color: atlasScoreColor(82) }}>82<span style={{ fontSize: 13, color: '#64748b' }}>/100</span></div>
                </div>
                <div style={{ textAlign: 'right', maxWidth: '60%' }}>
                  <div style={{ fontSize: 11, color: A, fontWeight: 700, marginBottom: 2 }}>PROCEED WITH CAUTION</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>Reduce size by 15% due to elevated funding rates</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT: Performance + History ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>

          {/* Performance Metrics */}
          <div style={{ ...card, flexShrink: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 12 }}>
              Performance
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { label: 'Win Rate', value: '67%', color: G },
                { label: 'Avg Win', value: '+$45.20', color: G },
                { label: 'Avg Loss', value: '-$22.80', color: R },
                { label: 'Profit Factor', value: '1.98', color: B },
                { label: 'Max Drawdown', value: '-3.2%', color: R },
                { label: 'Sharpe Ratio', value: '1.45', color: B },
                { label: 'Best Trade', value: '+$187.50', color: G },
                { label: 'Worst Trade', value: '-$89.30', color: R },
                { label: 'Total Trades', value: '24', color: '#94a3b8' },
              ].map(m => (
                <div key={m.label} style={{ padding: '6px 0' }}>
                  <div style={{ fontSize: 10, color: '#64748b', marginBottom: 2 }}>{m.label}</div>
                  <div style={{ ...mono, fontSize: 14, fontWeight: 600, color: m.color }}>{m.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Trade History */}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 10 }}>
              Trade History
            </div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 4 }}>
              {CLOSED_TRADES.map(t => (
                <div key={t.id} style={{
                  ...card,
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderLeft: `3px solid ${pnlColor(t.pnl)}`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 700 }}>{t.asset}</span>
                    <span style={{ ...pill(t.direction === 'LONG' ? G : R), fontSize: 9 }}>{t.direction}</span>
                  </div>
                  <div style={{ ...mono, fontSize: 11, color: '#94a3b8' }}>
                    {priceDisplay(t.entry)}<span style={{ color: '#475569' }}> → </span>{priceDisplay(t.exit)}
                  </div>
                  <div style={{ ...mono, fontSize: 12, fontWeight: 700, color: pnlColor(t.pnl) }}>
                    {pnlSign(t.pnl)}{fmtUsd(t.pnl)}
                  </div>
                  <div style={{
                    ...mono,
                    fontSize: 10,
                    width: 26, height: 26, borderRadius: '50%',
                    border: `1.5px solid ${atlasScoreColor(t.atlasScore)}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: atlasScoreColor(t.atlasScore),
                    fontWeight: 700,
                    flexShrink: 0,
                  }}>
                    {t.atlasScore}
                  </div>
                  <span style={{ fontSize: 10, color: '#475569', minWidth: 42, textAlign: 'right' }}>{t.timeAgo}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* PAPER watermark */}
      <div style={{
        position: 'fixed',
        bottom: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        fontSize: 10,
        color: A + '33',
        fontWeight: 800,
        letterSpacing: 6,
        textTransform: 'uppercase',
        pointerEvents: 'none',
        userSelect: 'none',
      }}>
        PAPER TRADING — NOT REAL MONEY
      </div>
    </div>
  )
}
