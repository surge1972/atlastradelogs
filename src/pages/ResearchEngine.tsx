import { useState, useEffect } from 'react'

const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538'

const RECENT_QUERIES = [
  'Why are AI tokens moving?',
  'BTC whale activity this week',
  'SOL ecosystem growth metrics',
  'DeFi TVL trends',
  'Funding rate analysis',
  'Top narratives Q2 2024',
  'ETH vs SOL comparison',
  'Meme coin risk assessment',
]

const NEWS_ITEMS = [
  { title: 'NVIDIA Q1 earnings beat — $26B revenue', age: '1d ago', impact: 'HIGH IMPACT' as const },
  { title: 'Fetch.ai partners with Deutsche Telekom', age: '2d ago', impact: 'HIGH IMPACT' as const },
  { title: 'Render Network upgrade to Solana complete', age: '3d ago', impact: 'MEDIUM' as const },
  { title: 'Bittensor TAO staking rewards increased', age: '4d ago', impact: 'MEDIUM' as const },
  { title: 'AI agent narrative trending on Crypto Twitter', age: '5d ago', impact: 'LOW' as const },
  { title: 'OpenAI announces new model — crypto AI sector rallies', age: '6d ago', impact: 'HIGH IMPACT' as const },
]

const VOLUME_DATA = [
  { token: 'FET', volChange: '+340%', priceChange: '+18.2%', signal: 'STRONG BUY' },
  { token: 'RENDER', volChange: '+280%', priceChange: '+15.7%', signal: 'BUY' },
  { token: 'TAO', volChange: '+190%', priceChange: '+22.1%', signal: 'STRONG BUY' },
  { token: 'OCEAN', volChange: '+150%', priceChange: '+8.4%', signal: 'BUY' },
  { token: 'AGIX', volChange: '+120%', priceChange: '+11.2%', signal: 'BUY' },
  { token: 'AKT', volChange: '+95%', priceChange: '+6.8%', signal: 'NEUTRAL' },
]

const WHALE_ACTIVITY = [
  { text: '2.5M FET accumulated by 3 wallets', sentiment: 'bullish' as const },
  { text: 'Large RENDER transfer to cold storage', sentiment: 'bullish' as const },
  { text: 'TAO unstaking detected — 12K tokens', sentiment: 'bearish' as const },
]

const signalColor = (s: string) => s === 'STRONG BUY' ? G : s === 'BUY' ? '#4ade80' : '#94a3b8'
const impactColor = (i: string) => i === 'HIGH IMPACT' ? G : i === 'MEDIUM' ? A : '#64748b'

export default function ResearchEngine() {
  const [query, setQuery] = useState('Why are AI tokens moving?')
  const [mounted, setMounted] = useState(false)
  const [researching, setResearching] = useState(false)
  const [showResults, setShowResults] = useState(true)
  const [activeQuery, setActiveQuery] = useState(0)
  const [confidence, setConfidence] = useState(0)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 100)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!showResults) return
    const t = setTimeout(() => {
      const iv = setInterval(() => {
        setConfidence(prev => {
          if (prev >= 79) { clearInterval(iv); return 79 }
          return prev + 2
        })
      }, 20)
      return () => clearInterval(iv)
    }, 600)
    return () => clearTimeout(t)
  }, [showResults])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || researching) return
    setShowResults(false)
    setResearching(true)
    setConfidence(0)
    setTimeout(() => {
      setResearching(false)
      setShowResults(true)
    }, 1000)
  }

  const handleQueryClick = (i: number) => {
    setActiveQuery(i)
    setQuery(RECENT_QUERIES[i])
    if (i === 0) {
      setShowResults(true)
      setResearching(false)
    } else {
      setShowResults(false)
      setResearching(true)
      setConfidence(0)
      setTimeout(() => { setResearching(false); setShowResults(true) }, 1000)
    }
  }

  const fadeIn = (delay: number) => ({
    opacity: mounted && showResults ? 1 : 0,
    transform: mounted && showResults ? 'translateY(0)' : 'translateY(12px)',
    transition: `opacity 0.5s ease ${delay}ms, transform 0.5s ease ${delay}ms`,
  })

  const card: React.CSSProperties = {
    background: CD, border: `1px solid ${BD}`, borderRadius: 8,
    boxShadow: '0 2px 8px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.02)',
  }

  return (
    <div style={{ height: '100%', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`
        @keyframes glowPulse { 0%,100% { box-shadow: 0 0 8px rgba(26,143,255,0.3); } 50% { box-shadow: 0 0 20px rgba(26,143,255,0.6); } }
        @keyframes impactGlow { 0%,100% { filter: brightness(1); } 50% { filter: brightness(1.3); } }
        .re-card { transition: all 0.15s ease; }
        .re-card:hover { border-color: rgba(26,143,255,0.2) !important; }
        .re-query { transition: all 0.12s ease; cursor: pointer; }
        .re-query:hover { background: rgba(26,143,255,0.08) !important; }
        .re-input:focus { animation: glowPulse 2s ease infinite; border-color: ${B} !important; }
        .re-badge { animation: impactGlow 3s ease infinite; }
        .re-news { transition: all 0.12s ease; }
        .re-news:hover { background: rgba(255,255,255,0.02) !important; }
        .re-trow { transition: background 0.1s; }
        .re-trow:hover { background: rgba(255,255,255,0.03) !important; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${BD}; border-radius: 4px; }
      `}</style>

      {/* HEADER */}
      <div style={{ padding: isMobile ? '12px 10px 10px' : '14px 20px 12px', borderBottom: `1px solid ${BD}`, flexShrink: 0, background: 'rgba(10,15,26,0.9)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={B} strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/></svg>
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: 1.5, color: B }}>ATLAS RESEARCH ENGINE</span>
          <span style={{ fontSize: 12, color: '#64748b', marginLeft: 4 }}>Ask anything. Atlas researches.</span>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
          <input
            className="re-input"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Why are AI tokens moving?"
            style={{
              flex: 1, padding: '10px 14px', borderRadius: 8,
              background: 'rgba(255,255,255,0.03)', border: `1.5px solid ${BD}`,
              color: '#fff', fontSize: 15, fontFamily: "'JetBrains Mono',monospace",
              outline: 'none', letterSpacing: 0.3,
            }}
          />
          <button
            type="submit"
            style={{
              padding: '10px 20px', borderRadius: 8, border: 'none',
              background: B, color: '#fff', fontSize: 13, fontWeight: 600,
              cursor: 'pointer', fontFamily: "'Inter',sans-serif",
              opacity: researching ? 0.6 : 1,
            }}
          >
            {researching ? 'Researching...' : 'Research'}
          </button>
        </form>
      </div>

      {/* BODY */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* LEFT SIDEBAR — Recent Queries */}
        {!isMobile && (
          <div style={{ width: 210, flexShrink: 0, borderRight: `1px solid ${BD}`, padding: '10px 0', overflowY: 'auto', background: 'rgba(10,15,26,0.5)' }}>
            <div style={{ padding: '0 12px 8px', fontSize: 10, fontWeight: 600, letterSpacing: 1, color: '#64748b', textTransform: 'uppercase' }}>Recent Queries</div>
            {RECENT_QUERIES.map((q, i) => (
              <div
                key={i}
                className="re-query"
                onClick={() => handleQueryClick(i)}
                style={{
                  padding: '8px 12px', fontSize: 12, lineHeight: 1.4,
                  color: activeQuery === i ? '#fff' : '#94a3b8',
                  background: activeQuery === i ? 'rgba(26,143,255,0.12)' : 'transparent',
                  borderLeft: activeQuery === i ? `2px solid ${B}` : '2px solid transparent',
                }}
              >
                {q}
              </div>
            ))}
          </div>
        )}

        {/* MAIN CONTENT */}
        <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? 10 : 16, display: 'flex', flexDirection: 'column', gap: 12 }}>

          {/* Researching state */}
          {researching && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 12 }}>
              <div style={{ width: 16, height: 16, border: `2px solid ${B}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <span style={{ fontSize: 14, color: B, fontFamily: "'JetBrains Mono',monospace" }}>Atlas is researching...</span>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          )}

          {/* RESULTS */}
          {showResults && !researching && (
            <>
              {/* Section 1 — Executive Summary */}
              <div style={{ ...card, ...fadeIn(0), padding: isMobile ? 12 : 16 }} className="re-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: B }} />
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, color: B, textTransform: 'uppercase' }}>Executive Summary</span>
                </div>
                <div style={{
                  fontSize: 13, lineHeight: 1.7, color: '#cbd5e1',
                  padding: 12, borderRadius: 6,
                  background: 'rgba(26,143,255,0.04)', borderLeft: `3px solid ${B}`,
                }}>
                  AI token narrative is strengthening due to: <span style={{ color: '#fff', fontWeight: 600 }}>(1)</span> NVIDIA earnings beat expectations, driving GPU/compute narrative, <span style={{ color: '#fff', fontWeight: 600 }}>(2)</span> Major partnership announced between Fetch.ai and Deutsche Telekom, <span style={{ color: '#fff', fontWeight: 600 }}>(3)</span> Increasing on-chain activity across AI protocols. Sector up <span style={{ color: G, fontWeight: 600 }}>+12.4%</span> in 7 days vs market <span style={{ color: '#94a3b8' }}>+2.1%</span>.
                </div>
              </div>

              {/* Section 2 — 3 Column Grid */}
              <div style={{
                ...fadeIn(100),
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
                gap: 12, minHeight: 0,
              }}>

                {/* Left: News & Catalysts */}
                <div style={{ ...card, padding: isMobile ? 10 : 14, display: 'flex', flexDirection: 'column' }} className="re-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={A} strokeWidth="2"><path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/></svg>
                    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: A, textTransform: 'uppercase' }}>News & Catalysts</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, overflow: 'auto' }}>
                    {NEWS_ITEMS.map((n, i) => (
                      <div key={i} className="re-news" style={{ padding: '7px 8px', borderRadius: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.4 }}>{n.title}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 10, color: '#64748b' }}>{n.age}</span>
                          <span className="re-badge" style={{
                            fontSize: 9, fontWeight: 700, letterSpacing: 0.5,
                            padding: '1px 6px', borderRadius: 3,
                            background: `${impactColor(n.impact)}18`,
                            color: impactColor(n.impact),
                            border: `1px solid ${impactColor(n.impact)}30`,
                          }}>
                            {n.impact}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Center: On-Chain & Volume */}
                <div style={{ ...card, padding: isMobile ? 10 : 14, display: 'flex', flexDirection: 'column' }} className="re-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={G} strokeWidth="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
                    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: G, textTransform: 'uppercase' }}>On-Chain & Volume</span>
                  </div>

                  {/* Volume table */}
                  <div style={{ fontSize: 10, flex: 1, overflow: 'auto' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '48px 1fr 1fr 80px', gap: 0, padding: '0 4px 6px', color: '#64748b', fontWeight: 600, letterSpacing: 0.5 }}>
                      <span>Token</span><span>7d Vol</span><span>Price</span><span>Signal</span>
                    </div>
                    {VOLUME_DATA.map((v, i) => (
                      <div key={i} className="re-trow" style={{
                        display: 'grid', gridTemplateColumns: '48px 1fr 1fr 80px', gap: 0,
                        padding: '5px 4px', borderRadius: 3,
                        fontFamily: "'JetBrains Mono',monospace", fontSize: 11,
                      }}>
                        <span style={{ color: '#fff', fontWeight: 600 }}>{v.token}</span>
                        <span style={{ color: G }}>{v.volChange}</span>
                        <span style={{ color: G }}>{v.priceChange}</span>
                        <span style={{ color: signalColor(v.signal), fontWeight: 600, fontSize: 9 }}>{v.signal}</span>
                      </div>
                    ))}

                    {/* Whale Activity */}
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: `1px solid ${BD}` }}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 0.8, color: '#94a3b8', marginBottom: 6, textTransform: 'uppercase' }}>Whale Activity</div>
                      {WHALE_ACTIVITY.map((w, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, padding: '4px 0', fontSize: 11, color: '#cbd5e1' }}>
                          <span style={{ color: w.sentiment === 'bullish' ? G : R, fontSize: 10, marginTop: 1 }}>
                            {w.sentiment === 'bullish' ? '\u25B2' : '\u25BC'}
                          </span>
                          <span style={{ flex: 1, lineHeight: 1.4 }}>
                            {w.text}
                            <span style={{ fontSize: 9, color: w.sentiment === 'bullish' ? G : R, marginLeft: 6 }}>
                              ({w.sentiment})
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Narrative Analysis */}
                <div style={{ ...card, padding: isMobile ? 10 : 14, display: 'flex', flexDirection: 'column' }} className="re-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
                    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: '#a78bfa', textTransform: 'uppercase' }}>Narrative Analysis</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                    {/* Narrative Strength */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>Narrative Strength</span>
                        <span style={{ fontSize: 14, fontWeight: 700, color: G, fontFamily: "'JetBrains Mono',monospace" }}>8.2/10</span>
                      </div>
                      <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.05)' }}>
                        <div style={{ height: '100%', width: '82%', borderRadius: 2, background: `linear-gradient(90deg, ${G}, #4ade80)`, transition: 'width 1s ease' }} />
                      </div>
                    </div>

                    {[
                      { label: 'Narrative Age', value: '3 weeks — maturing', color: '#e2e8f0' },
                      { label: 'Social Volume', value: '+450% vs 30d avg', color: G },
                      { label: 'Developer Activity', value: 'Increasing across top 5 AI protocols', color: G },
                      { label: 'Institutional Interest', value: 'Grayscale filed for AI token fund', color: B },
                      { label: 'Correlation to NVIDIA', value: '0.78 (high)', color: A },
                    ].map((item, i) => (
                      <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 10, color: '#64748b', fontWeight: 600, letterSpacing: 0.3 }}>{item.label}</span>
                        <span style={{ fontSize: 12, color: item.color, fontFamily: "'JetBrains Mono',monospace", lineHeight: 1.4 }}>{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Section 3 — Atlas Conclusion */}
              <div style={{ ...card, ...fadeIn(200), padding: isMobile ? 12 : 16 }} className="re-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: A }} />
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, color: A, textTransform: 'uppercase' }}>Atlas Conclusion</span>
                </div>
                <div style={{
                  fontSize: 13, lineHeight: 1.7, color: '#cbd5e1',
                  padding: 12, borderRadius: 6, marginBottom: 12,
                  background: 'rgba(245,158,11,0.04)', borderLeft: `3px solid ${A}`,
                }}>
                  <span style={{ fontWeight: 700, color: A }}>ATLAS ASSESSMENT:</span>{' '}
                  AI token narrative is in mid-cycle growth phase. Catalysts are fundamental (NVIDIA earnings, real partnerships) not speculative. <span style={{ color: '#fff', fontWeight: 600 }}>Recommend: Maintain or increase AI allocation.</span> Key risk: Narrative exhaustion if no new catalysts in next 2 weeks. Watch <span style={{ color: B, fontWeight: 600 }}>FET</span> and <span style={{ color: B, fontWeight: 600 }}>RENDER</span> for highest conviction plays.
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: isMobile ? 12 : 24 }}>
                  {/* Confidence gauge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Confidence</span>
                    <div style={{ width: 120, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', borderRadius: 3,
                        width: `${confidence}%`,
                        background: confidence >= 70 ? G : confidence >= 40 ? A : R,
                        transition: 'width 0.15s linear',
                      }} />
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: G, fontFamily: "'JetBrains Mono',monospace" }}>{confidence}%</span>
                  </div>

                  {/* Department consensus */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94a3b8', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, color: '#64748b' }}>Dept consensus:</span>
                    {[
                      { name: 'Research', ok: true },
                      { name: 'Market', ok: true },
                      { name: 'Sentiment', ok: true },
                      { name: 'Trading', ok: false, note: 'entry timing unclear' },
                    ].map((d, i) => (
                      <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <span style={{ color: d.ok ? G : A }}>{d.ok ? '\u2713' : '\u26A0\uFE0F'}</span>
                        <span style={{ color: d.ok ? '#cbd5e1' : A }}>
                          {d.name}{d.note ? ` (${d.note})` : ''}
                        </span>
                        {i < 3 && <span style={{ color: '#334155', margin: '0 2px' }}>|</span>}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
