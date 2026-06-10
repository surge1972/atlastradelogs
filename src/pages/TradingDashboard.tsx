import { useState } from 'react'

const G = '#22c55e'
const R = '#ef4444'
const C = '#7dd3fc'
const A = '#f59e0b'
const BG = '#060a10'
const CD = '#0a0f1a'
const BD = '#1a2538'

const KNOWN_TOKENS = [
  { symbol: 'BTC', name: 'Bitcoin', price: 61813, change: 1.2, mcap: '1.2T', category: 'major' },
  { symbol: 'ETH', name: 'Ethereum', price: 1624, change: -0.8, mcap: '195B', category: 'major' },
  { symbol: 'SOL', name: 'Solana', price: 64.82, change: 3.1, mcap: '28B', category: 'major' },
  { symbol: 'BNB', name: 'BNB', price: 612, change: 0.4, mcap: '89B', category: 'major' },
  { symbol: 'XRP', name: 'XRP', price: 0.52, change: -1.5, mcap: '28B', category: 'major' },
  { symbol: 'ADA', name: 'Cardano', price: 0.45, change: 2.3, mcap: '16B', category: 'major' },
  { symbol: 'AVAX', name: 'Avalanche', price: 42.67, change: -0.3, mcap: '16B', category: 'layer1' },
  { symbol: 'DOT', name: 'Polkadot', price: 7.12, change: -2.1, mcap: '9B', category: 'layer1' },
  { symbol: 'LINK', name: 'Chainlink', price: 18.40, change: 1.8, mcap: '11B', category: 'defi' },
  { symbol: 'UNI', name: 'Uniswap', price: 9.84, change: 0.9, mcap: '6B', category: 'defi' },
  { symbol: 'AAVE', name: 'Aave', price: 124.50, change: 1.4, mcap: '1.8B', category: 'defi' },
  { symbol: 'ARB', name: 'Arbitrum', price: 1.12, change: -0.4, mcap: '3B', category: 'layer2' },
  { symbol: 'OP', name: 'Optimism', price: 2.34, change: 1.5, mcap: '3B', category: 'layer2' },
  { symbol: 'SUI', name: 'Sui', price: 1.85, change: 4.1, mcap: '4B', category: 'layer1' },
  { symbol: 'APT', name: 'Aptos', price: 12.30, change: 3.7, mcap: '5B', category: 'layer1' },
  { symbol: 'ATOM', name: 'Cosmos', price: 8.56, change: -1.2, mcap: '3B', category: 'layer1' },
  { symbol: 'INJ', name: 'Injective', price: 28.50, change: 2.6, mcap: '3B', category: 'defi' },
  { symbol: 'RNDR', name: 'Render', price: 10.70, change: 3.9, mcap: '4B', category: 'ai' },
  { symbol: 'FET', name: 'Fetch.ai', price: 2.42, change: 6.8, mcap: '2B', category: 'ai' },
  { symbol: 'DOGE', name: 'Dogecoin', price: 0.165, change: 5.2, mcap: '22B', category: 'meme' },
  { symbol: 'PEPE', name: 'Pepe', price: 0.0000124, change: -3.2, mcap: '5B', category: 'meme' },
  { symbol: 'WIF', name: 'dogwifhat', price: 1.82, change: -3.4, mcap: '2B', category: 'meme' },
  { symbol: 'BONK', name: 'Bonk', price: 0.0000267, change: 2.1, mcap: '2B', category: 'meme' },
  { symbol: 'MKR', name: 'Maker', price: 2840, change: 0.8, mcap: '3B', category: 'defi' },
]

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'major', label: 'Majors' },
  { id: 'layer1', label: 'Layer 1' },
  { id: 'layer2', label: 'Layer 2' },
  { id: 'defi', label: 'DeFi' },
  { id: 'ai', label: 'AI' },
  { id: 'meme', label: 'Meme' },
]

export default function TradingDashboard() {
  const [activeTokens, setActiveTokens] = useState<Set<string>>(new Set(['BTC', 'ETH', 'SOL']))
  const [selectedToken, setSelectedToken] = useState('BTC')
  const [category, setCategory] = useState('all')
  const [customAddress, setCustomAddress] = useState('')
  const [customTokens, setCustomTokens] = useState<string[]>([])
  const [showSelector, setShowSelector] = useState(false)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  const toggleToken = (sym: string) => {
    setActiveTokens(prev => {
      const next = new Set(prev)
      next.has(sym) ? next.delete(sym) : next.add(sym)
      return next
    })
  }

  const addCustom = () => {
    if (customAddress.trim()) {
      const addr = customAddress.trim()
      setCustomTokens(prev => [...prev, addr])
      setActiveTokens(prev => new Set([...prev, addr]))
      setCustomAddress('')
    }
  }

  const filtered = category === 'all' ? KNOWN_TOKENS : KNOWN_TOKENS.filter(t => t.category === category)
  const activeList = KNOWN_TOKENS.filter(t => activeTokens.has(t.symbol))
  const sel = KNOWN_TOKENS.find(t => t.symbol === selectedToken) || KNOWN_TOKENS[0]

  return (
    <div style={{ height: '100%', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`.td-r:hover { background: rgba(26,143,255,0.03) !important; }`}</style>

      {/* ═══ TOP BAR — Active tokens + manage button ═══ */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '6px 12px', borderBottom: `1px solid ${BD}`, flexShrink: 0, gap: 6, overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 4, flex: 1, overflow: 'auto', scrollbarWidth: 'none' }}>
          {activeList.map(t => (
            <button key={t.symbol} onClick={() => setSelectedToken(t.symbol)} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, flexShrink: 0,
              border: `1px solid ${selectedToken === t.symbol ? '#1a8fff30' : BD}`,
              background: selectedToken === t.symbol ? '#1a8fff08' : 'transparent',
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: selectedToken === t.symbol ? '#fff' : 'rgba(255,255,255,0.5)' }}>{t.symbol}</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: t.change >= 0 ? G : R }}>{t.change >= 0 ? '+' : ''}{t.change}%</span>
            </button>
          ))}
          {customTokens.map(addr => (
            <button key={addr} onClick={() => setSelectedToken(addr)} style={{
              display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 8, flexShrink: 0,
              border: `1px solid ${A}20`, background: `${A}06`, cursor: 'pointer', fontFamily: 'inherit',
            }}>
              <span style={{ fontSize: 10, color: A, fontFamily: 'monospace' }}>{addr.slice(0, 6)}...{addr.slice(-4)}</span>
              <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.15)' }}>Custom</span>
            </button>
          ))}
        </div>
        <button onClick={() => setShowSelector(!showSelector)} style={{
          padding: '6px 14px', borderRadius: 8, border: `1px solid ${showSelector ? '#1a8fff30' : BD}`,
          background: showSelector ? '#1a8fff08' : 'transparent', color: showSelector ? '#1a8fff' : 'rgba(255,255,255,0.4)',
          fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0,
        }}>
          {showSelector ? 'Done' : `Manage (${activeTokens.size})`}
        </button>
      </div>

      {/* ═══ TOKEN SELECTOR PANEL — slides down when open ═══ */}
      {showSelector && (
        <div style={{ borderBottom: `1px solid ${BD}`, padding: 12, flexShrink: 0, background: CD, maxHeight: 280, overflow: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Select Assets to Trade</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>{activeTokens.size} selected</div>
          </div>

          {/* Category filter */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
            {CATEGORIES.map(c => (
              <button key={c.id} onClick={() => setCategory(c.id)} style={{
                padding: '4px 12px', borderRadius: 6, border: `1px solid ${BD}`,
                background: category === c.id ? '#1a8fff12' : 'transparent',
                color: category === c.id ? '#1a8fff' : 'rgba(255,255,255,0.3)',
                fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}>{c.label}</button>
            ))}
          </div>

          {/* Token grid with checkboxes */}
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: 4 }}>
            {filtered.map(t => {
              const active = activeTokens.has(t.symbol)
              const isMemeToken = t.category === 'meme'
              return (
                <div key={t.symbol} onClick={() => toggleToken(t.symbol)} style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8,
                  border: `1px solid ${active ? '#1a8fff25' : 'rgba(255,255,255,0.03)'}`,
                  background: active ? '#1a8fff06' : 'transparent', cursor: 'pointer',
                }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: 4,
                    border: `2px solid ${active ? '#1a8fff' : 'rgba(255,255,255,0.1)'}`,
                    background: active ? '#1a8fff20' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    {active && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#1a8fff" strokeWidth="3"><path d="M5 13l4 4L19 7"/></svg>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: active ? '#fff' : 'rgba(255,255,255,0.4)' }}>{t.symbol}</span>
                      {isMemeToken && <span style={{ fontSize: 8, padding: '1px 4px', borderRadius: 3, background: `${A}15`, color: A, fontWeight: 700 }}>MEME</span>}
                    </div>
                    <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.15)' }}>{t.name}</span>
                  </div>
                  <span style={{ fontSize: 11, color: t.change >= 0 ? G : R, fontWeight: 600 }}>{t.change >= 0 ? '+' : ''}{t.change}%</span>
                </div>
              )
            })}
          </div>

          {/* Custom contract input */}
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${BD}` }}>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', marginBottom: 4 }}>Add Custom Token (your risk)</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={customAddress} onChange={e => setCustomAddress(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCustom()}
                placeholder="Paste contract address (0x... or Solana)"
                style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 12, fontFamily: 'inherit', outline: 'none' }} />
              <button onClick={addCustom} style={{
                padding: '8px 16px', borderRadius: 8, border: `1px solid ${A}30`, background: `${A}08`,
                color: A, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}>Add</button>
            </div>
            <div style={{ fontSize: 10, color: R, marginTop: 4, opacity: 0.6 }}>
              Custom tokens are unverified. Atlas will analyze risk but trading is at your own risk.
            </div>
          </div>
        </div>
      )}

      {/* ═══ MAIN — Chart + Orderbook + Sentiment ═══ */}
      <div style={{ flex: 1, display: 'flex', gap: 1, background: BD, overflow: 'hidden', minHeight: 0 }}>

        {/* LEFT — Chart area */}
        <div style={{ flex: 1, background: BG, display: 'flex', flexDirection: 'column' }}>
          {/* Token header */}
          <div style={{ padding: '10px 14px', borderBottom: `1px solid ${BD}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>{sel.symbol}/USDT</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                <span style={{ fontSize: 22, fontWeight: 700, color: '#fff' }}>${sel.price.toLocaleString()}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: sel.change >= 0 ? G : R }}>{sel.change >= 0 ? '+' : ''}{sel.change}%</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {['1m', '5m', '15m', '1H', '4H', '1D'].map(tf => (
                <button key={tf} style={{
                  padding: '4px 10px', borderRadius: 5, border: `1px solid ${BD}`,
                  background: tf === '4H' ? '#1a8fff12' : 'transparent',
                  color: tf === '4H' ? '#1a8fff' : 'rgba(255,255,255,0.2)',
                  fontSize: 10, cursor: 'pointer', fontFamily: 'inherit',
                }}>{tf}</button>
              ))}
            </div>
          </div>
          {/* Chart placeholder */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
            <svg width="100%" height="100%" viewBox="0 0 800 300" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0 }}>
              <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sel.change >= 0 ? G : R} stopOpacity="0.08"/><stop offset="100%" stopColor={sel.change >= 0 ? G : R} stopOpacity="0"/></linearGradient></defs>
              {/* Candlestick-style chart */}
              {Array.from({length: 40}).map((_, i) => {
                const base = 150 + Math.sin(i * 0.3) * 40 + Math.sin(i * 0.7) * 20 + (sel.change >= 0 ? -i * 0.8 : i * 0.8)
                const open = base + (Math.random() - 0.5) * 15
                const close = base + (Math.random() - 0.5) * 15
                const high = Math.min(open, close) - Math.random() * 10
                const low = Math.max(open, close) + Math.random() * 10
                const green = close < open
                const x = i * 20
                return (
                  <g key={i}>
                    <line x1={x + 7} y1={high} x2={x + 7} y2={low} stroke={green ? G : R} strokeWidth="1" opacity="0.5"/>
                    <rect x={x + 2} y={Math.min(open, close)} width="10" height={Math.max(Math.abs(close - open), 2)} fill={green ? G : R} opacity="0.7" rx="1"/>
                  </g>
                )
              })}
            </svg>
            <div style={{ position: 'absolute', bottom: 10, right: 14, fontSize: 10, color: 'rgba(255,255,255,0.1)' }}>TradingView integration coming</div>
          </div>
        </div>

        {/* RIGHT — Order panel + Sentiment + News */}
        {!isMobile && (
          <div style={{ width: 300, background: BG, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Order panel */}
            <div style={{ padding: 12, borderBottom: `1px solid ${BD}`, flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
                <button style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', background: G, color: '#000', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Buy / Long</button>
                <button style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: `1px solid ${R}30`, background: `${R}08`, color: R, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Sell / Short</button>
              </div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                {['Market', 'Limit', 'Stop'].map(t => (
                  <button key={t} style={{
                    flex: 1, padding: '5px 0', borderRadius: 6, border: `1px solid ${BD}`,
                    background: t === 'Market' ? '#1a8fff10' : 'transparent',
                    color: t === 'Market' ? '#1a8fff' : 'rgba(255,255,255,0.25)',
                    fontSize: 10, cursor: 'pointer', fontFamily: 'inherit',
                  }}>{t}</button>
                ))}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', marginBottom: 3 }}>Size (USDT)</div>
              <input defaultValue="500" style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 13, fontFamily: 'monospace', outline: 'none', boxSizing: 'border-box', marginBottom: 6 }} />
              <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                {['25%', '50%', '75%', '100%'].map(p => (
                  <button key={p} style={{ flex: 1, padding: '4px 0', borderRadius: 4, border: `1px solid ${BD}`, background: 'transparent', color: 'rgba(255,255,255,0.2)', fontSize: 10, cursor: 'pointer', fontFamily: 'inherit' }}>{p}</button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.15)', marginBottom: 2 }}>Stop Loss</div>
                  <input placeholder="Price" style={{ width: '100%', padding: '6px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 11, fontFamily: 'monospace', outline: 'none', boxSizing: 'border-box' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.15)', marginBottom: 2 }}>Take Profit</div>
                  <input placeholder="Price" style={{ width: '100%', padding: '6px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 11, fontFamily: 'monospace', outline: 'none', boxSizing: 'border-box' }} />
                </div>
              </div>
              <button style={{ width: '100%', padding: '10px 0', borderRadius: 8, border: 'none', background: G, color: '#000', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                Buy {sel.symbol}
              </button>
            </div>

            {/* Atlas Sentiment */}
            <div style={{ padding: '10px 12px', borderBottom: `1px solid ${BD}`, flexShrink: 0 }}>
              <div style={{ fontSize: 10, color: 'rgba(26,143,255,0.5)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 6 }}>ATLAS ANALYSIS</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', lineHeight: 1.6 }}>
                {sel.symbol} is in a {sel.change >= 0 ? 'bullish' : 'bearish'} regime. {sel.change >= 0 ? 'Smart money accumulating. Funding healthy.' : 'Selling pressure increasing. Caution advised.'} RSI at {45 + Math.round(sel.change * 5)}. {sel.change > 2 ? 'Momentum strong — trail stops.' : sel.change < -2 ? 'Wait for reversal confirmation.' : 'Consolidating. Watch for breakout.'}
              </div>
            </div>

            {/* News feed */}
            <div style={{ flex: 1, overflow: 'auto', padding: '8px 12px' }}>
              <div style={{ fontSize: 10, color: 'rgba(26,143,255,0.5)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 6 }}>LATEST NEWS</div>
              {[
                { t: `${sel.symbol} sees institutional inflow spike`, time: '12m', sentiment: 'bullish' },
                { t: `Analyst upgrades ${sel.symbol} target`, time: '34m', sentiment: 'bullish' },
                { t: `Whale moves $45M ${sel.symbol} off exchange`, time: '1h', sentiment: 'bullish' },
                { t: `Funding rates rising on ${sel.symbol} perps`, time: '2h', sentiment: 'neutral' },
                { t: `New ${sel.symbol} ETF filing submitted`, time: '4h', sentiment: 'bullish' },
              ].map((n, i) => (
                <div key={i} className="td-r" style={{ padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.02)', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', lineHeight: 1.4, flex: 1 }}>{n.t}</span>
                    <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.1)', flexShrink: 0, marginLeft: 8 }}>{n.time}</span>
                  </div>
                  <span style={{
                    fontSize: 9, color: n.sentiment === 'bullish' ? G : n.sentiment === 'bearish' ? R : 'rgba(255,255,255,0.2)',
                    fontWeight: 600,
                  }}>{n.sentiment.toUpperCase()}</span>
                </div>
              ))}
            </div>

            {/* Positions */}
            <div style={{ padding: '8px 12px', borderTop: `1px solid ${BD}`, flexShrink: 0 }}>
              <div style={{ fontSize: 10, color: 'rgba(26,143,255,0.5)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 4 }}>OPEN POSITIONS</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.15)', textAlign: 'center', padding: 8 }}>
                Connect wallet to see positions
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
