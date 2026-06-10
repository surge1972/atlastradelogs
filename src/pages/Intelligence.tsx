import { useState, useEffect } from 'react'

const G = '#22c55e'
const R = '#ef4444'
const C = '#7dd3fc'
const A = '#f59e0b'
const BG = '#080c14'
const CD = '#0c1220'
const BD = '#1a2235'

type TokenData = { symbol: string; price: number; change24h: number; marketCap: number; volume24h: number; live: boolean }

function fmtPrice(p: number): string {
  if (p >= 1000) return '$' + p.toLocaleString(undefined, { maximumFractionDigits: 0 })
  if (p >= 1) return '$' + p.toFixed(2)
  return '$' + p.toFixed(4)
}

function fmtMcap(n: number): string {
  if (n >= 1e12) return (n / 1e12).toFixed(1) + 'T'
  if (n >= 1e9) return (n / 1e9).toFixed(0) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(0) + 'M'
  return n.toString()
}

export default function Intelligence() {
  const [search, setSearch] = useState('')
  const [tokens, setTokens] = useState<TokenData[]>([])
  const [loading, setLoading] = useState(true)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  // Fetch live market data
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/ai/market/intelligence')
        if (res.ok) {
          const d = await res.json()
          setTokens(d.tokens || [])
        }
      } catch { /* will use fallback */ }
      setLoading(false)
    }
    load()
    const iv = setInterval(load, 60000) // refresh every 60s
    return () => clearInterval(iv)
  }, [])

  // Helper to get token data
  const tk = (sym: string) => tokens.find(t => t.symbol === sym.toUpperCase()) || { symbol: sym, price: 0, change24h: 0, marketCap: 0, volume24h: 0, live: false }
  const btc = tk('BTC')
  const totalMcap = tokens.reduce((s, t) => s + (t.marketCap || 0), 0)
  const totalVol = tokens.reduce((s, t) => s + (t.volume24h || 0), 0)

  // Sort gainers/losers
  const sorted = [...tokens].sort((a, b) => b.change24h - a.change24h)
  const gainers = sorted.slice(0, 4)
  const losers = sorted.slice(-4).reverse()
  const b: React.CSSProperties = { background: CD, border: `1px solid ${BD}`, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)' }

  return (
    <div style={{ height: '100%', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`
        .ih { transition: all 0.15s ease; }
        .ih:hover { border-color: rgba(125,211,252,0.15) !important; box-shadow: 0 4px 16px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04) !important; }
        .it { transition: all 0.15s; cursor: pointer; }
        .it:hover { transform: translateY(-2px) scale(1.04); }
      `}</style>

      {/* ═══ HEADER — Title + Search ═══ */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 12px', borderBottom: `1px solid ${BD}`, flexShrink: 0, background: 'rgba(12,18,32,0.8)' }}>
        <span style={{ fontSize: 15, color: C, fontWeight: 600 }}>INTELLIGENCE CENTER</span>
        <div style={{ flex: 1 }} />
        <div style={{ position: 'relative', width: isMobile ? 120 : 200 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search anything..."
            style={{ width: '100%', padding: '5px 10px 5px 26px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none' }} />
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" style={{ position: 'absolute', left: 8, top: 7 }}><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
        </div>
      </div>

      {/* ═══ TOP ROW — Regime + Market Summary + AI Feed ═══ */}
      <div style={{ display: 'flex', gap: 5, padding: '5px 8px', flexShrink: 0, flexDirection: isMobile ? 'column' : 'row' }}>
        {/* Regime with bull glow */}
        <div className="ih" style={{ ...b, width: isMobile ? '100%' : '22%', padding: '6px 10px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: -10, right: -10, width: 90, height: 70, background: 'radial-gradient(ellipse at 70% 30%, rgba(34,197,94,0.15), transparent 65%)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', top: 5, right: 8, fontSize: 28, opacity: 0.12, filter: 'blur(0.5px)' }}>{btc.change24h >= 0 ? '🐂' : '🐻'}</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.2)', letterSpacing: 1.5 }}>MARKET REGIME</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: btc.change24h >= 0 ? G : R, lineHeight: 1.1 }}>{btc.change24h >= 2 ? 'BULLISH' : btc.change24h >= 0 ? 'NEUTRAL' : btc.change24h >= -2 ? 'CAUTIOUS' : 'BEARISH'}</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.2)', marginTop: 1 }}>{loading ? 'Loading...' : btc.live ? 'Live data · CoinGecko' : 'Cached data'}</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            {['BTC','ETH','SOL'].map(s => { const t = tk(s); return (
              <span key={s} style={{ fontSize: 11 }}><span style={{ color: 'rgba(255,255,255,0.25)' }}>{s} </span><span style={{ color: t.change24h >= 0 ? G : R, fontWeight: 600 }}>{t.change24h >= 0 ? '+' : ''}{t.change24h.toFixed(1)}%</span></span>
            )})}
          </div>
        </div>

        {/* Market Summary with sparklines */}
        <div className="ih" style={{ ...b, flex: 1, padding: '6px 10px' }}>
          <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 4 }}>ATLAS MARKET SUMMARY</div>
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { l: 'Total MCap', v: totalMcap > 0 ? '$' + fmtMcap(totalMcap) : '$--', s: btc.change24h >= 0 ? `+${btc.change24h.toFixed(1)}%` : `${btc.change24h.toFixed(1)}%`, cl: btc.change24h >= 0 ? G : R, d: [30,35,32,40,38,42,44,48,45,50] },
              { l: 'BTC Price', v: btc.price > 0 ? fmtPrice(btc.price) : '$--', s: btc.change24h >= 0 ? `+${btc.change24h.toFixed(1)}%` : `${btc.change24h.toFixed(1)}%`, cl: btc.change24h >= 0 ? G : R, d: [60,62,58,65,63,68,66,70,68,72] },
              { l: 'Vol 24h', v: totalVol > 0 ? '$' + fmtMcap(totalVol) : '$--', s: '', cl: C, d: [50,48,52,45,47,42,44,40,43,38] },
            ].map(s => {
              const mx = Math.max(...s.d), mn = Math.min(...s.d)
              const pts = s.d.map((v, i) => `${(i/(s.d.length-1))*46},${14-((v-mn)/(mx-mn||1))*10}`).join(' ')
              return (
                <div key={s.l} style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)' }}>{s.l}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>{s.v}</span>
                    <span style={{ fontSize: 13, color: s.cl, fontWeight: 600 }}>{s.s}</span>
                  </div>
                  <svg width="46" height="16" viewBox="0 0 46 16"><polyline points={pts} fill="none" stroke={s.cl} strokeWidth="1" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 2px ${s.cl}40)` }}/></svg>
                </div>
              )
            })}
          </div>
        </div>

        {/* AI Feed */}
        {!isMobile && (
          <div className="ih" style={{ ...b, width: '24%', padding: '6px 10px', overflow: 'hidden' }}>
            <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 3 }}>AI INTELLIGENCE FEED</div>
            {[
              { t: 'Whale bought 3,200 BTC', c: G, tm: '2m' },
              { t: 'SOL funding rising to 0.045%', c: A, tm: '8m' },
              { t: 'ETH/BTC ratio at yearly low', c: R, tm: '14m' },
              { t: 'Smart money accumulating LINK', c: C, tm: '22m' },
              { t: 'BTC dominance rising +0.8%', c: G, tm: '31m' },
            ].map((f, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 4, height: 4, borderRadius: '50%', background: f.c, boxShadow: `0 0 4px ${f.c}40`, flexShrink: 0 }} />
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>{f.t}</span>
                </div>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.1)' }}>{f.tm}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══ MID ROW — Portfolio + Opportunities + Sentiment/Traders/Copy ═══ */}
      <div style={{ display: 'flex', gap: 5, padding: '0 8px', flexShrink: 0, flexDirection: isMobile ? 'column' : 'row' }}>
        {/* BTC Overview — live */}
        <div className="ih" style={{ ...b, width: isMobile ? '100%' : '22%', padding: '6px 10px' }}>
          <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 2 }}>BTC OVERVIEW</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#fff' }}>{btc.price > 0 ? fmtPrice(btc.price) : 'Loading...'}</div>
          <div style={{ fontSize: 13, color: btc.change24h >= 0 ? G : R, fontWeight: 600 }}>{btc.change24h >= 0 ? '+' : ''}{btc.change24h.toFixed(1)}% (24h)</div>
          <svg width="100%" height="28" viewBox="0 0 200 28" preserveAspectRatio="none" style={{ marginTop: 3 }}>
            <defs><linearGradient id="pc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={btc.change24h >= 0 ? G : R} stopOpacity="0.15"/><stop offset="100%" stopColor={btc.change24h >= 0 ? G : R} stopOpacity="0"/></linearGradient></defs>
            <polygon points="0,28 10,24 30,20 50,22 70,16 90,18 110,12 130,14 150,9 170,11 190,6 200,8 200,28" fill="url(#pc)"/>
            <polyline points="10,24 30,20 50,22 70,16 90,18 110,12 130,14 150,9 170,11 190,6 200,8" fill="none" stroke={btc.change24h >= 0 ? G : R} strokeWidth="1.2" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 2px ${btc.change24h >= 0 ? G : R}40)` }}/>
          </svg>
          {/* Top 3 tokens */}
          <div style={{ display: 'flex', gap: 6, marginTop: 3, paddingTop: 3, borderTop: '1px solid rgba(255,255,255,0.03)' }}>
            {['ETH','SOL','BNB'].map(s => { const t = tk(s); return (
              <div key={s} style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>{s}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>{t.price > 0 ? fmtPrice(t.price) : '--'}</div>
                <div style={{ fontSize: 11, color: t.change24h >= 0 ? G : R }}>{t.change24h >= 0 ? '+' : ''}{t.change24h.toFixed(1)}%</div>
              </div>
            )})}
          </div>
        </div>

        {/* Opportunities — with prices */}
        <div className="ih" style={{ ...b, flex: 1, padding: '6px 10px' }}>
          <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 4 }}>TOP OPPORTUNITIES</div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(4,1fr)' : 'repeat(8,1fr)', gap: 3 }}>
            {(tokens.length > 0 ? tokens : [
              { symbol: 'BTC', price: 0, change24h: 0 }, { symbol: 'ETH', price: 0, change24h: 0 }, { symbol: 'SOL', price: 0, change24h: 0 },
            ]).map(tok => { const t = { s: tok.symbol, c: tok.change24h, p: fmtPrice(tok.price) }; return t; }).map(t => {
              const int = Math.min(Math.abs(t.c) / 5, 1)
              const bc = t.c >= 0 ? '34,197,94' : '239,68,68'
              return (
                <div key={t.s} className="it" style={{
                  padding: '5px 3px', borderRadius: 5, textAlign: 'center',
                  background: `rgba(${bc},${0.06+int*0.25})`, border: `1px solid rgba(${bc},${0.08+int*0.18})`,
                  boxShadow: `0 2px 4px rgba(${bc},0.06), inset 0 1px 0 rgba(255,255,255,0.02)`,
                }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.75)' }}>{t.s}</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: t.c >= 0 ? '#4ade80' : '#f87171' }}>{t.c >= 0 ? '+' : ''}{t.c}%</div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)' }}>{t.p}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right stack — Sentiment + Top Traders + Copy */}
        {!isMobile && (
          <div style={{ width: '25%', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {/* Sentiment with spectrum */}
            <div className="ih" style={{ ...b, padding: '6px 10px', display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ position: 'relative', width: 44, height: 44, flexShrink: 0 }}>
                <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)', filter: 'drop-shadow(0 0 3px rgba(34,197,94,0.3))' }}>
                  <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="8"/>
                  <circle cx="50" cy="50" r="38" fill="none" stroke={G} strokeWidth="8" strokeDasharray={`${38*2*Math.PI*0.78} ${38*2*Math.PI}`} strokeLinecap="round"/>
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, color: G }}>78%</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)', letterSpacing: 1 }}>SOCIAL SENTIMENT</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: G }}>Bullish</div>
                {/* Spectrum bar */}
                <div style={{ height: 4, borderRadius: 2, marginTop: 3, background: 'linear-gradient(90deg, #ef4444, #f59e0b, #22c55e)', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: -2, left: '76%', width: 8, height: 8, borderRadius: '50%', background: '#fff', border: '2px solid #22c55e', boxShadow: '0 0 4px rgba(34,197,94,0.5)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 1 }}>
                  <span style={{ fontSize: 15, color: R }}>Bearish</span>
                  <span style={{ fontSize: 15, color: G }}>Bullish</span>
                </div>
              </div>
            </div>
            {/* Top Traders */}
            <div className="ih" style={{ ...b, padding: '6px 10px' }}>
              <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 3 }}>TOP TRADERS</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 0 2px', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.1)', width: 14 }}>#</span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.1)', flex: 1 }}>Trader</span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.1)', width: 44, textAlign: 'right' }}>PnL</span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.1)', width: 30, textAlign: 'right' }}>Trades</span>
              </div>
              {[
                { r: 1, n: 'AlphaWhale', pnl: '+$12.4K', t: '142', c: G },
                { r: 2, n: 'SolHunter', pnl: '+$8.7K', t: '89', c: G },
                { r: 3, n: 'DipMaster', pnl: '+$6.2K', t: '203', c: G },
                { r: 4, n: 'MoonBag', pnl: '+$4.1K', t: '67', c: G },
              ].map(t => (
                <div key={t.r} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <span style={{ fontSize: 13, color: A, fontWeight: 700, width: 14 }}>{t.r}</span>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', flex: 1 }}>{t.n}</span>
                  <span style={{ fontSize: 13, color: t.c, fontWeight: 600, width: 44, textAlign: 'right' }}>{t.pnl}</span>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)', width: 30, textAlign: 'right' }}>{t.t}</span>
                </div>
              ))}
            </div>
            {/* Copy Trading */}
            <div className="ih" style={{ ...b, padding: '6px 10px' }}>
              <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 3 }}>COPY TRADING</div>
              {[
                { n: 'AlphaWhale', pnl: '+$3,421', wr: '72%', c: G },
                { n: 'SolHunter', pnl: '+$1,847', wr: '65%', c: G },
                { n: 'RiskKing', pnl: '-$1,241', wr: '48%', c: R },
              ].map(t => (
                <div key={t.n} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>{t.n}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span style={{ fontSize: 13, color: t.c, fontWeight: 600 }}>{t.pnl}</span>
                    <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)' }}>{t.wr}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ═══ LIQUIDATION HEATMAP ═══ */}
      <div style={{ padding: '5px 8px', flexShrink: 0 }}>
        <div className="ih" style={{ ...b, padding: '5px 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
            <span style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5 }}>LIQUIDATION HEATMAP</span>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.12)' }}>$103K ← ANALYSIS → $112K</span>
          </div>
          <div style={{ height: 16, borderRadius: 3, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(239,68,68,0.03) 0%, rgba(239,68,68,0.12) 15%, rgba(245,158,11,0.25) 30%, rgba(239,68,68,0.7) 45%, rgba(255,100,50,1) 50%, rgba(239,68,68,0.7) 55%, rgba(245,158,11,0.25) 70%, rgba(239,68,68,0.12) 85%, rgba(239,68,68,0.03) 100%)', borderRadius: 3, boxShadow: 'inset 0 0 8px rgba(239,68,68,0.15)' }} />
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: '48%', width: 2, background: '#fff', boxShadow: '0 0 6px rgba(255,255,255,0.5)', borderRadius: 1 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 1 }}>
            <span style={{ fontSize: 15, color: R }}>Shorts liquidated</span>
            <span style={{ fontSize: 13, color: '#fff', fontWeight: 600 }}>{btc.price > 0 ? fmtPrice(btc.price) : '$--'}</span>
            <span style={{ fontSize: 15, color: G }}>Longs liquidated</span>
          </div>
        </div>
      </div>

      {/* ═══ NEW ROW — Gainers/Losers + Events + L/S Ratio + Recent Trades ═══ */}
      <div style={{ display: 'flex', gap: 5, padding: '0 8px', flexShrink: 0, flexDirection: isMobile ? 'column' : 'row' }}>
        {/* Top Gainers / Losers */}
        <div className="ih" style={{ ...b, flex: 1, padding: '5px 10px' }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: G, letterSpacing: 1.5, fontWeight: 600, marginBottom: 2 }}>TOP GAINERS</div>
              {gainers.map(g => ({ s: g.symbol, c: `+${g.change24h.toFixed(1)}%`, p: fmtPrice(g.price) })).map(t => (
                <div key={t.s} style={{ display: 'flex', justifyContent: 'space-between', padding: '1.5px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>{t.s}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)' }}>{t.p}</span>
                    <span style={{ fontSize: 13, color: G, fontWeight: 600 }}>{t.c}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ width: 1, background: 'rgba(255,255,255,0.03)' }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: R, letterSpacing: 1.5, fontWeight: 600, marginBottom: 2 }}>TOP LOSERS</div>
              {losers.map(l => ({ s: l.symbol, c: `${l.change24h.toFixed(1)}%`, p: fmtPrice(l.price) })).map(t => (
                <div key={t.s} style={{ display: 'flex', justifyContent: 'space-between', padding: '1.5px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>{t.s}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)' }}>{t.p}</span>
                    <span style={{ fontSize: 13, color: R, fontWeight: 600 }}>{t.c}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="ih" style={{ ...b, flex: 1, padding: '5px 10px', overflow: 'hidden' }}>
          <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 2 }}>UPCOMING EVENTS</div>
          {[
            { d: 'Jun 11', e: 'CPI Data Release', impact: 'HIGH', c: R },
            { d: 'Jun 18', e: 'FOMC Meeting', impact: 'HIGH', c: R },
            { d: 'Jun 20', e: 'ARB Token Unlock — $142M', impact: 'MED', c: A },
            { d: 'Jun 25', e: 'GDP Report', impact: 'MED', c: A },
          ].map((ev, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
              <span style={{ fontSize: 13, color: C, fontWeight: 600, width: 32, flexShrink: 0 }}>{ev.d}</span>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', flex: 1 }}>{ev.e}</span>
              <span style={{ fontSize: 15, padding: '1px 4px', borderRadius: 3, background: `${ev.c}15`, color: ev.c, fontWeight: 600 }}>{ev.impact}</span>
            </div>
          ))}
        </div>

        {/* Long/Short Ratio */}
        {!isMobile && (
          <div className="ih" style={{ ...b, width: '18%', padding: '5px 10px' }}>
            <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 2 }}>LONG / SHORT RATIO</div>
            {[
              { s: 'BTC', l: 54, sh: 46 }, { s: 'ETH', l: 48, sh: 52 },
              { s: 'SOL', l: 62, sh: 38 }, { s: 'DOGE', l: 71, sh: 29 },
            ].map(t => (
              <div key={t.s} style={{ marginBottom: 3 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 1 }}>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>{t.s}</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <span style={{ fontSize: 13, color: G }}>{t.l}%L</span>
                    <span style={{ fontSize: 13, color: R }}>{t.sh}%S</span>
                  </div>
                </div>
                <div style={{ display: 'flex', height: 4, borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${t.l}%`, background: G, boxShadow: `0 0 4px ${G}30`, borderRadius: '2px 0 0 2px' }} />
                  <div style={{ width: `${t.sh}%`, background: R, boxShadow: `0 0 4px ${R}30`, borderRadius: '0 2px 2px 0' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Recent Trades */}
        {!isMobile && (
          <div className="ih" style={{ ...b, width: '22%', padding: '5px 10px', overflow: 'hidden' }}>
            <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 2 }}>YOUR RECENT TRADES</div>
            {[
              { tk: 'BTC', dir: 'Long', pnl: '+$842', pct: '+2.1%', c: G, tm: '2h ago' },
              { tk: 'SOL', dir: 'Long', pnl: '+$1,204', pct: '+4.8%', c: G, tm: '8h ago' },
              { tk: 'ETH', dir: 'Short', pnl: '-$312', pct: '-1.2%', c: R, tm: '1d ago' },
              { tk: 'BTC', dir: 'Long', pnl: '+$567', pct: '+1.4%', c: G, tm: '2d ago' },
            ].map((t, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', width: 24 }}>{t.tk}</span>
                <span style={{ fontSize: 13, color: t.dir === 'Long' ? G : R, width: 26 }}>{t.dir}</span>
                <span style={{ fontSize: 13, color: t.c, fontWeight: 600, flex: 1 }}>{t.pnl}</span>
                <span style={{ fontSize: 13, color: t.c }}>{t.pct}</span>
                <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.1)' }}>{t.tm}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══ BOTTOM ROW — Funding + OI + Whales + Command ═══ */}
      <div style={{ display: 'flex', gap: 5, padding: '0 8px 5px', flex: 1, minHeight: 0, flexDirection: isMobile ? 'column' : 'row' }}>
        {/* Funding Rates with bars */}
        <div className="ih" style={{ ...b, width: isMobile ? '100%' : '20%', padding: '6px 10px', overflow: 'hidden' }}>
          <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 3 }}>FUNDING RATES</div>
          {[
            { s: 'BTC', r: 0.012, c: G }, { s: 'ETH', r: 0.008, c: G },
            { s: 'SOL', r: 0.045, c: A }, { s: 'DOGE', r: 0.067, c: R },
            { s: 'AVAX', r: -0.003, c: C }, { s: 'XRP', r: 0.015, c: G },
            { s: 'BNB', r: 0.009, c: G }, { s: 'ADA', r: -0.005, c: C },
          ].map(f => (
            <div key={f.s} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '1.5px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', width: 30, fontWeight: 500 }}>{f.s}</span>
              <div style={{ flex: 1, height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ height: '100%', borderRadius: 2, width: `${Math.min(Math.abs(f.r) / 0.08 * 100, 100)}%`, background: f.c, boxShadow: `0 0 4px ${f.c}25`, opacity: 0.7 }} />
              </div>
              <span style={{ fontSize: 13, color: f.c, fontWeight: 600, width: 36, textAlign: 'right' }}>{f.r >= 0 ? '+' : ''}{f.r.toFixed(3)}%</span>
            </div>
          ))}
        </div>

        {/* Open Interest */}
        <div className="ih" style={{ ...b, flex: 1, padding: '6px 10px' }}>
          <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 2 }}>OPEN INTEREST</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>$18.4B</span>
            <span style={{ fontSize: 13, color: G, fontWeight: 600 }}>+8.2%</span>
          </div>
          <svg width="100%" height="100%" viewBox="0 0 200 50" preserveAspectRatio="none" style={{ flex: 1 }}>
            <defs><linearGradient id="oi" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.2"/><stop offset="100%" stopColor="#8b5cf6" stopOpacity="0"/></linearGradient></defs>
            <polygon points="0,50 10,42 25,45 40,38 55,40 70,32 85,35 100,28 115,30 130,24 145,22 160,18 175,20 190,14 200,16 200,50" fill="url(#oi)"/>
            <polyline points="10,42 25,45 40,38 55,40 70,32 85,35 100,28 115,30 130,24 145,22 160,18 175,20 190,14 200,16" fill="none" stroke="#8b5cf6" strokeWidth="1.5" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 3px rgba(139,92,246,0.4))' }}/>
          </svg>
        </div>

        {/* Whale Activity */}
        {!isMobile && (
          <div className="ih" style={{ ...b, width: '20%', padding: '6px 10px', overflow: 'hidden' }}>
            <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 3 }}>WHALE ACTIVITY</div>
            {[
              { a: 'Bought 3,200 BTC', v: '$345M', c: G, tm: '2m' },
              { a: 'Sold 15K ETH', v: '$38M', c: R, tm: '18m' },
              { a: 'Moved 50K SOL', v: '$9.3M', c: A, tm: '34m' },
              { a: 'Bought 8M DOGE', v: '$3.6M', c: G, tm: '1h' },
              { a: 'Deposit 2K BTC', v: '$215M', c: R, tm: '2h' },
              { a: 'Withdraw 5K ETH', v: '$12.9M', c: G, tm: '3h' },
            ].map((w, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5px 0', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <div style={{ width: 3, height: 3, borderRadius: '50%', background: w.c, boxShadow: `0 0 3px ${w.c}40`, flexShrink: 0 }} />
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>{w.a}</span>
                </div>
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: w.c, fontWeight: 600 }}>{w.v}</span>
                  <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.08)' }}>{w.tm}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Atlas Command Center */}
        {!isMobile && (
          <div className="ih" style={{ ...b, width: '16%', padding: '6px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: 13, color: 'rgba(125,211,252,0.4)', letterSpacing: 1.5, marginBottom: 2, alignSelf: 'flex-start' }}>ATLAS COMMAND</div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg viewBox="0 0 100 100" width="80" height="80">
                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(34,197,94,0.1)" strokeWidth="0.5"/>
                <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(34,197,94,0.07)" strokeWidth="0.5"/>
                <circle cx="50" cy="50" r="20" fill="none" stroke="rgba(34,197,94,0.05)" strokeWidth="0.5"/>
                <line x1="50" y1="10" x2="50" y2="90" stroke="rgba(34,197,94,0.04)" strokeWidth="0.3"/>
                <line x1="10" y1="50" x2="90" y2="50" stroke="rgba(34,197,94,0.04)" strokeWidth="0.3"/>
                <line x1="50" y1="50" x2="50" y2="10" stroke="rgba(34,197,94,0.4)" strokeWidth="1">
                  <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="5s" repeatCount="indefinite"/>
                </line>
                <path d="M50,50 L50,10 A40,40 0 0,1 78,22 Z" fill="rgba(34,197,94,0.05)">
                  <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="5s" repeatCount="indefinite"/>
                </path>
                {[{x:50,y:16},{x:74,y:28},{x:80,y:54},{x:64,y:76},{x:34,y:72},{x:20,y:44},{x:28,y:24}].map((p,i) => (
                  <circle key={i} cx={p.x} cy={p.y} r="2.5" fill={G} opacity="0.7" style={{ filter: `drop-shadow(0 0 3px ${G})` }}/>
                ))}
                <circle cx="50" cy="50" r="3.5" fill={G} opacity="0.9" style={{ filter: `drop-shadow(0 0 4px ${G})` }}/>
              </svg>
            </div>
            <div style={{ fontSize: 13, color: G, fontWeight: 600 }}>7 Agents Active</div>
          </div>
        )}
      </div>
    </div>
  )
}
