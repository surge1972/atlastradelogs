import { useState, useEffect } from 'react'

const G = '#22c55e'
const R = '#ef4444'
const B = '#1a8fff'
const A = '#f59e0b'
const P = '#8b5cf6'
const C = '#06b6d4'
const BG = '#060a12'
const CD = '#0a0f1a'
const BD = '#1a2538'

interface Token {
  name: string; sym: string; price: string; chg: number; mcap: string; vol: string
  cat: string; color: string; icon: string; enabled: boolean
}

const INITIAL_TOKENS: Token[] = [
  {name:"Bitcoin",sym:"BTC",price:"61,813",chg:1.2,mcap:"1.21T",vol:"28.4B",cat:"major",color:"#f7931a",icon:"₿",enabled:true},
  {name:"Ethereum",sym:"ETH",price:"1,624",chg:-0.8,mcap:"195B",vol:"12.1B",cat:"major",color:"#627eea",icon:"Ξ",enabled:true},
  {name:"Solana",sym:"SOL",price:"64.82",chg:3.1,mcap:"28.4B",vol:"4.2B",cat:"l1",color:"#9945ff",icon:"◎",enabled:true},
  {name:"BNB",sym:"BNB",price:"612",chg:0.4,mcap:"89.1B",vol:"1.8B",cat:"major",color:"#f59e0b",icon:"⬡",enabled:false},
  {name:"XRP",sym:"XRP",price:"0.52",chg:-1.5,mcap:"28B",vol:"1.4B",cat:"major",color:"#00aae4",icon:"✕",enabled:false},
  {name:"Cardano",sym:"ADA",price:"0.45",chg:2.3,mcap:"16B",vol:"890M",cat:"l1",color:"#0033ad",icon:"◆",enabled:true},
  {name:"Dogecoin",sym:"DOGE",price:"0.165",chg:5.2,mcap:"22B",vol:"2.4B",cat:"meme",color:"#c3a634",icon:"🐕",enabled:false},
  {name:"Avalanche",sym:"AVAX",price:"42.67",chg:-0.3,mcap:"16B",vol:"780M",cat:"l1",color:"#e84142",icon:"▲",enabled:true},
  {name:"Polkadot",sym:"DOT",price:"7.12",chg:-2.1,mcap:"9B",vol:"420M",cat:"l1",color:"#e6007a",icon:"●",enabled:false},
  {name:"Chainlink",sym:"LINK",price:"18.40",chg:1.8,mcap:"11B",vol:"650M",cat:"defi",color:"#2a5ada",icon:"⬢",enabled:true},
  {name:"Uniswap",sym:"UNI",price:"9.84",chg:0.9,mcap:"6B",vol:"320M",cat:"defi",color:"#ff007a",icon:"🦄",enabled:true},
  {name:"Polygon",sym:"MATIC",price:"0.68",chg:-0.6,mcap:"7B",vol:"380M",cat:"l2",color:"#8247e5",icon:"⬟",enabled:true},
  {name:"Cosmos",sym:"ATOM",price:"8.56",chg:-1.2,mcap:"3B",vol:"210M",cat:"l1",color:"#2e3148",icon:"⚛",enabled:false},
  {name:"Arbitrum",sym:"ARB",price:"1.12",chg:-0.4,mcap:"3B",vol:"280M",cat:"l2",color:"#28a0f0",icon:"🔵",enabled:true},
  {name:"Optimism",sym:"OP",price:"2.34",chg:1.5,mcap:"3B",vol:"240M",cat:"l2",color:"#ff0420",icon:"🔴",enabled:true},
  {name:"Sui",sym:"SUI",price:"1.85",chg:4.1,mcap:"4B",vol:"520M",cat:"l1",color:"#4da2ff",icon:"💧",enabled:true},
  {name:"Aptos",sym:"APT",price:"12.30",chg:3.7,mcap:"5B",vol:"380M",cat:"l1",color:"#2dd4bf",icon:"🅰",enabled:true},
  {name:"Injective",sym:"INJ",price:"28.50",chg:2.6,mcap:"3B",vol:"290M",cat:"defi",color:"#00f2fe",icon:"💉",enabled:true},
  {name:"Render",sym:"RNDR",price:"10.70",chg:3.9,mcap:"4B",vol:"340M",cat:"ai",color:"#ff4f00",icon:"🖼",enabled:true},
  {name:"Fetch.ai",sym:"FET",price:"2.42",chg:6.8,mcap:"2B",vol:"280M",cat:"ai",color:"#1e1e3f",icon:"🤖",enabled:true},
  {name:"Aave",sym:"AAVE",price:"124.50",chg:1.4,mcap:"1.8B",vol:"180M",cat:"defi",color:"#b6509e",icon:"👻",enabled:true},
  {name:"Maker",sym:"MKR",price:"2,840",chg:0.8,mcap:"3B",vol:"120M",cat:"defi",color:"#1aab9b",icon:"Ⓜ",enabled:false},
  {name:"PEPE",sym:"PEPE",price:"0.0000124",chg:-3.2,mcap:"5B",vol:"1.8B",cat:"meme",color:"#4ade80",icon:"🐸",enabled:false},
  {name:"WIF",sym:"WIF",price:"1.82",chg:-3.4,mcap:"2B",vol:"420M",cat:"meme",color:"#8b5cf6",icon:"🐕",enabled:false},
  {name:"Bonk",sym:"BONK",price:"0.0000267",chg:2.1,mcap:"2B",vol:"310M",cat:"meme",color:"#f59e0b",icon:"🦴",enabled:false},
  {name:"Toncoin",sym:"TON",price:"8.20",chg:1.1,mcap:"28B",vol:"380M",cat:"l1",color:"#0098ea",icon:"💎",enabled:true},
  {name:"Near",sym:"NEAR",price:"7.45",chg:2.8,mcap:"8B",vol:"480M",cat:"l1",color:"#4ade80",icon:"Ⓝ",enabled:true},
  {name:"Filecoin",sym:"FIL",price:"5.67",chg:-1.8,mcap:"3B",vol:"180M",cat:"defi",color:"#0090ff",icon:"📁",enabled:false},
  {name:"Internet Computer",sym:"ICP",price:"12.80",chg:1.9,mcap:"6B",vol:"210M",cat:"l1",color:"#3b00b9",icon:"∞",enabled:false},
  {name:"Celestia",sym:"TIA",price:"8.90",chg:-0.9,mcap:"2B",vol:"240M",cat:"l1",color:"#7b2bf9",icon:"☀",enabled:true},
  {name:"Jupiter",sym:"JUP",price:"1.34",chg:2.1,mcap:"2B",vol:"320M",cat:"defi",color:"#c7f284",icon:"🪐",enabled:true},
  {name:"Lido",sym:"LDO",price:"2.18",chg:0.7,mcap:"2B",vol:"140M",cat:"defi",color:"#00a3ff",icon:"🔷",enabled:true},
  {name:"The Graph",sym:"GRT",price:"0.28",chg:1.6,mcap:"2.6B",vol:"140M",cat:"defi",color:"#6747ed",icon:"📊",enabled:true},
  {name:"Pendle",sym:"PENDLE",price:"6.80",chg:5.2,mcap:"1.1B",vol:"280M",cat:"defi",color:"#26a69a",icon:"⏳",enabled:true},
  {name:"Pyth",sym:"PYTH",price:"0.45",chg:2.8,mcap:"1B",vol:"180M",cat:"defi",color:"#e6dafe",icon:"🔮",enabled:true},
  {name:"Ondo",sym:"ONDO",price:"1.32",chg:1.9,mcap:"1.8B",vol:"160M",cat:"defi",color:"#1a56db",icon:"📄",enabled:true},
  {name:"Raydium",sym:"RAY",price:"2.85",chg:4.1,mcap:"800M",vol:"240M",cat:"defi",color:"#c200fb",icon:"☀",enabled:true},
  {name:"Jito",sym:"JTO",price:"3.82",chg:2.6,mcap:"500M",vol:"120M",cat:"defi",color:"#00d395",icon:"⚡",enabled:true},
  {name:"Bittensor",sym:"TAO",price:"420",chg:5.8,mcap:"3B",vol:"180M",cat:"ai",color:"#000000",icon:"🧠",enabled:true},
  {name:"Akash",sym:"AKT",price:"4.80",chg:3.6,mcap:"1.1B",vol:"80M",cat:"ai",color:"#ff414c",icon:"☁",enabled:true},
  {name:"Arweave",sym:"AR",price:"28.40",chg:4.5,mcap:"1.8B",vol:"120M",cat:"l1",color:"#222326",icon:"A",enabled:true},
  {name:"Shiba Inu",sym:"SHIB",price:"0.0000245",chg:1.8,mcap:"14B",vol:"800M",cat:"meme",color:"#f7931a",icon:"🐕",enabled:false},
  {name:"Floki",sym:"FLOKI",price:"0.000218",chg:4.2,mcap:"2.1B",vol:"320M",cat:"meme",color:"#dc8b00",icon:"⚔",enabled:false},
  {name:"Brett",sym:"BRETT",price:"0.18",chg:8.4,mcap:"1.8B",vol:"280M",cat:"meme",color:"#5b8def",icon:"🧢",enabled:false},
  {name:"Popcat",sym:"POPCAT",price:"0.65",chg:9.8,mcap:"600M",vol:"220M",cat:"meme",color:"#ffd700",icon:"😺",enabled:false},
]

const CAT_CLASSES: Record<string, { bg: string; color: string; label: string }> = {
  major: { bg: `${B}15`, color: B, label: 'Major' },
  l1: { bg: `${G}15`, color: G, label: 'Layer 1' },
  l2: { bg: `${C}15`, color: C, label: 'Layer 2' },
  defi: { bg: `${P}15`, color: P, label: 'DeFi' },
  ai: { bg: `${A}15`, color: A, label: 'AI' },
  meme: { bg: `${R}15`, color: R, label: 'Meme ⚠' },
}

const TABS = [
  { id: 'overview', label: 'OVERVIEW' },
  { id: 'custom', label: 'CUSTOM ASSETS' },
  { id: 'rules', label: 'ASSET RULES' },
  { id: 'limits', label: 'EXPOSURE LIMITS' },
]

function Sparkline({ chg }: { chg: number }) {
  const pts = Array.from({ length: 12 }, (_, i) => {
    const y = 50 + (Math.sin(i * 0.8 + chg) * 25) + (chg > 0 ? -i * 2 : i * 2)
    return `${i * 5},${Math.max(10, Math.min(90, y))}`
  }).join(' ')
  return (
    <svg width="60" height="24" viewBox="0 0 55 100" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={chg >= 0 ? G : R} strokeWidth="3" strokeLinecap="round" opacity={0.7} />
    </svg>
  )
}

export default function AssetUniverse() {
  const [tokens, setTokens] = useState<Token[]>(() => {
    const saved = localStorage.getItem('atlas_universe')
    return saved ? JSON.parse(saved) : INITIAL_TOKENS
  })
  const [tab, setTab] = useState('overview')
  const [catFilter, setCatFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [customAddr, setCustomAddr] = useState('')
  const [customSym, setCustomSym] = useState('')

  useEffect(() => { localStorage.setItem('atlas_universe', JSON.stringify(tokens)) }, [tokens])

  const toggle = (i: number) => setTokens(prev => prev.map((t, idx) => idx === i ? { ...t, enabled: !t.enabled } : t))

  const addCustom = () => {
    if (!customAddr.trim() || !customSym.trim()) return
    setTokens(prev => [...prev, { name: customSym.trim(), sym: customSym.trim().toUpperCase(), price: '0.00', chg: 0, mcap: '?', vol: '?', cat: 'defi', color: A, icon: '⚠', enabled: true }])
    setCustomAddr(''); setCustomSym('')
  }

  const filtered = tokens.filter(t => {
    if (catFilter !== 'all' && t.cat !== catFilter) return false
    if (statusFilter === 'enabled' && !t.enabled) return false
    if (statusFilter === 'disabled' && t.enabled) return false
    return true
  })

  const enabledCount = tokens.filter(t => t.enabled).length
  const disabledCount = tokens.length - enabledCount
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <div style={{ height: '100%', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <style>{`.au-r:hover{background:rgba(26,143,255,0.02)!important} .au-cb{transition:all .15s;cursor:pointer} .au-f{transition:all .15s;cursor:pointer} .au-f:hover{color:rgba(255,255,255,0.6)!important;border-color:${B}30!important}`}</style>

      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 10 : 24, padding: '10px 16px', borderBottom: `1px solid ${BD}`, flexShrink: 0, overflowX: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="24" height="24" viewBox="0 0 40 40" fill="none"><path d="M20 4L6 12v16l14 8 14-8V12L20 4z" stroke={B} strokeWidth="1.5" fill={`${B}08`}/><circle cx="20" cy="20" r="4" fill={B} opacity={0.6}/></svg>
          <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: 4, color: '#fff' }}>ATLAS</span>
        </div>
        {!isMobile && [
          { l: 'Enabled', v: String(enabledCount), c: B },
          { l: 'Disabled', v: String(disabledCount), c: 'rgba(255,255,255,0.3)' },
          { l: 'Health', v: `${Math.round(enabledCount / tokens.length * 100)}%`, c: G },
        ].map(s => (
          <div key={s.l} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: 1 }}>{s.l.toUpperCase()}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: s.c }}>{s.v}</div>
          </div>
        ))}
      </div>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${BD}`, flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>ASSET UNIVERSE</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)' }}>Manage everything Atlas can trade & analyze</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `1px solid ${BD}`, padding: '0 16px', flexShrink: 0 }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: '10px 18px', fontSize: 12, fontWeight: tab === t.id ? 600 : 500, cursor: 'pointer',
            color: tab === t.id ? B : 'rgba(255,255,255,0.3)',
            borderBottom: tab === t.id ? `2px solid ${B}` : '2px solid transparent',
            background: 'none', border: 'none', borderBottomStyle: 'solid', fontFamily: 'inherit',
          }}>{t.label}</button>
        ))}
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>

          {(tab === 'overview') && <>
            {/* Custom input */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', letterSpacing: 1, marginBottom: 6 }}>CUSTOM ASSETS (USER ADDED)</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={customAddr} onChange={e => setCustomAddr(e.target.value)} placeholder="Contract address (0x... or Solana)" style={{ flex: 1, padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
                <input value={customSym} onChange={e => setCustomSym(e.target.value)} placeholder="Symbol" onKeyDown={e => e.key === 'Enter' && addCustom()} style={{ width: 120, padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
                <button onClick={addCustom} style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: B, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>ADD ASSET</button>
              </div>
              <div style={{ fontSize: 10, color: `${R}80`, marginTop: 4 }}>Custom assets are unverified. Trading at your own risk.</div>
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
              {[{ id: 'all', l: 'All Sectors' }, { id: 'major', l: '🔵 Majors' }, { id: 'l1', l: '⛓ Layer 1' }, { id: 'l2', l: '🔗 Layer 2' }, { id: 'defi', l: '🏦 DeFi' }, { id: 'ai', l: '🤖 AI' }, { id: 'meme', l: '🐸 Meme' }].map(c => (
                <button key={c.id} className="au-f" onClick={() => setCatFilter(c.id)} style={{
                  padding: '5px 12px', borderRadius: 6, border: `1px solid ${BD}`, fontSize: 11, fontFamily: 'inherit',
                  background: catFilter === c.id ? `${B}12` : 'transparent', color: catFilter === c.id ? B : 'rgba(255,255,255,0.3)',
                }}>{c.l}</button>
              ))}
              <div style={{ flex: 1 }} />
              {[{ id: 'all', l: 'All' }, { id: 'enabled', l: '✓ Enabled' }, { id: 'disabled', l: '✗ Disabled' }].map(s => (
                <button key={s.id} className="au-f" onClick={() => setStatusFilter(s.id)} style={{
                  padding: '5px 12px', borderRadius: 6, border: `1px solid ${BD}`, fontSize: 11, fontFamily: 'inherit',
                  background: statusFilter === s.id ? `${B}12` : 'transparent', color: statusFilter === s.id ? B : 'rgba(255,255,255,0.3)',
                }}>{s.l}</button>
              ))}
            </div>

            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', marginBottom: 8 }}>Showing {filtered.length} of {tokens.length} assets</div>

            {/* Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ width: 30, textAlign: 'left', padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>#</th>
                  <th style={{ width: 30, padding: '8px 4px', borderBottom: `1px solid ${BD}` }}></th>
                  <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>TOKEN</th>
                  <th style={{ textAlign: 'right', padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>PRICE</th>
                  <th style={{ textAlign: 'right', padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>24H</th>
                  {!isMobile && <th style={{ textAlign: 'right', padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>MCAP</th>}
                  {!isMobile && <th style={{ textAlign: 'right', padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>VOLUME</th>}
                  {!isMobile && <th style={{ padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>7D</th>}
                  {!isMobile && <th style={{ padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>CATEGORY</th>}
                  <th style={{ textAlign: 'center', padding: '8px 12px', fontSize: 10, color: 'rgba(255,255,255,0.2)', borderBottom: `1px solid ${BD}`, fontWeight: 600 }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t, fi) => {
                  const realIdx = tokens.indexOf(t)
                  const cc = CAT_CLASSES[t.cat] || CAT_CLASSES.defi
                  return (
                    <tr key={realIdx} className="au-r" style={{ opacity: t.enabled ? 1 : 0.4 }}>
                      <td style={{ padding: '10px 12px', fontSize: 12, color: 'rgba(255,255,255,0.15)', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>{realIdx + 1}</td>
                      <td style={{ padding: '10px 4px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                        <div className="au-cb" onClick={() => toggle(realIdx)} style={{
                          width: 16, height: 16, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: `2px solid ${t.enabled ? B : 'rgba(255,255,255,0.1)'}`, background: t.enabled ? `${B}20` : 'transparent',
                        }}>
                          {t.enabled && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={B} strokeWidth="3"><path d="M5 13l4 4L19 7"/></svg>}
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${t.color}20`, color: t.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{t.icon}</div>
                          <div><div style={{ fontWeight: 600, color: '#fff', fontSize: 13 }}>{t.name}</div><div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>{t.sym}</div></div>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', padding: '10px 12px', fontFamily: 'monospace', color: 'rgba(255,255,255,0.6)', fontSize: 13, borderBottom: '1px solid rgba(255,255,255,0.02)' }}>${t.price}</td>
                      <td style={{ textAlign: 'right', padding: '10px 12px', fontFamily: 'monospace', fontWeight: 600, color: t.chg >= 0 ? G : R, fontSize: 13, borderBottom: '1px solid rgba(255,255,255,0.02)' }}>{t.chg >= 0 ? '+' : ''}{t.chg}%</td>
                      {!isMobile && <td style={{ textAlign: 'right', padding: '10px 12px', color: 'rgba(255,255,255,0.3)', fontSize: 13, borderBottom: '1px solid rgba(255,255,255,0.02)' }}>${t.mcap}</td>}
                      {!isMobile && <td style={{ textAlign: 'right', padding: '10px 12px', color: 'rgba(255,255,255,0.3)', fontSize: 13, borderBottom: '1px solid rgba(255,255,255,0.02)' }}>${t.vol}</td>}
                      {!isMobile && <td style={{ padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}><Sparkline chg={t.chg} /></td>}
                      {!isMobile && <td style={{ padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}><span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 9, fontWeight: 700, background: cc.bg, color: cc.color }}>{cc.label}</span></td>}
                      <td style={{ textAlign: 'center', padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: t.enabled ? G : 'rgba(255,255,255,0.15)' }}>{t.enabled ? 'ENABLED' : 'DISABLED'}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </>}

          {tab === 'custom' && (
            <div style={{ maxWidth: 500, margin: '40px auto', textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Custom Assets</div>
              <p style={{ color: 'rgba(255,255,255,0.25)', marginBottom: 20, fontSize: 13 }}>Add any contract address. Atlas analyzes risk but you trade at your own risk.</p>
              <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                <input value={customAddr} onChange={e => setCustomAddr(e.target.value)} placeholder="Contract address" style={{ flex: 1, padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
                <input value={customSym} onChange={e => setCustomSym(e.target.value)} placeholder="Symbol" onKeyDown={e => e.key === 'Enter' && addCustom()} style={{ width: 100, padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
                <button onClick={addCustom} style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: B, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>ADD</button>
              </div>
              {tokens.filter(t => t.icon === '⚠').map((t, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: CD, border: `1px solid ${BD}`, borderRadius: 8, marginBottom: 6, textAlign: 'left' }}>
                  <span style={{ color: A, fontWeight: 600 }}>⚠ {t.sym}</span>
                  <span style={{ color: t.enabled ? G : 'rgba(255,255,255,0.15)', fontSize: 11 }}>{t.enabled ? 'ENABLED' : 'DISABLED'}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'rules' && (
            <div style={{ maxWidth: 500, margin: '40px auto' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 16 }}>Asset Rules</div>
              <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 14 }}>
                {[
                  { r: 'Auto-disable tokens with <$100M mcap', s: 'ACTIVE', c: G },
                  { r: 'Auto-disable tokens <6 months old', s: 'ACTIVE', c: G },
                  { r: 'Auto-disable honeypot detected', s: 'ACTIVE', c: G },
                  { r: 'Auto-disable if top 10 wallets hold >50%', s: 'ACTIVE', c: G },
                  { r: 'Flag meme coins with warning', s: 'WARNING', c: A },
                  { r: 'Block unverified contracts', s: 'ACTIVE', c: G },
                ].map((rule, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.03)', fontSize: 13 }}>
                    <span style={{ color: 'rgba(255,255,255,0.4)' }}>{rule.r}</span>
                    <span style={{ color: rule.c, fontWeight: 600 }}>{rule.s}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'limits' && (
            <div style={{ maxWidth: 500, margin: '40px auto' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 16 }}>Exposure Limits</div>
              <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 14 }}>
                {[
                  { r: 'Max single asset exposure', v: '25% of portfolio' },
                  { r: 'Max meme coin exposure (total)', v: '5% of portfolio' },
                  { r: 'Max leverage per asset', v: '3x' },
                  { r: 'Max open positions', v: '10' },
                  { r: 'Daily loss limit', v: '5% of portfolio', c: R },
                  { r: 'Max correlated exposure', v: '40% total' },
                ].map((rule, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.03)', fontSize: 13 }}>
                    <span style={{ color: 'rgba(255,255,255,0.4)' }}>{rule.r}</span>
                    <span style={{ color: rule.c || '#fff', fontWeight: 600 }}>{rule.v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        {!isMobile && (
          <div style={{ width: 280, borderLeft: `1px solid ${BD}`, padding: 14, overflow: 'auto', flexShrink: 0 }}>
            {/* Summary */}
            <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <div style={{ fontSize: 10, color: `${B}80`, letterSpacing: 1.5, fontWeight: 600, marginBottom: 8 }}>ASSET UNIVERSE SUMMARY</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div style={{ background: `${B}08`, border: `1px solid ${B}15`, borderRadius: 6, padding: 8, textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: B }}>{enabledCount}</div>
                  <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)' }}>ENABLED</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${BD}`, borderRadius: 6, padding: 8, textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'rgba(255,255,255,0.3)' }}>{disabledCount}</div>
                  <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)' }}>DISABLED</div>
                </div>
              </div>
            </div>

            {/* Health gauge */}
            <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 14, marginBottom: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: `${B}80`, letterSpacing: 1.5, fontWeight: 600, marginBottom: 8 }}>UNIVERSE HEALTH</div>
              <div style={{ position: 'relative', width: 90, height: 90, margin: '0 auto 8px' }}>
                <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                  <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="7" />
                  <circle cx="50" cy="50" r="42" fill="none" stroke={G} strokeWidth="7"
                    strokeDasharray={`${Math.round(264 * enabledCount / tokens.length)} 264`} strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 6px ${G}30)` }} />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: G }}>{Math.round(enabledCount / tokens.length * 100)}%</div>
                  <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.2)', letterSpacing: 1 }}>HEALTHY</div>
                </div>
              </div>
            </div>

            {/* Guardrails */}
            <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 10, color: `${B}80`, letterSpacing: 1.5, fontWeight: 600, marginBottom: 8 }}>UNIVERSE GUARDRAILS</div>
              {[
                { r: 'Min Market Cap', v: '$100M' },
                { r: 'Min Daily Volume', v: '$10M' },
                { r: 'Min Token Age', v: '6 months' },
                { r: 'Max Supply Conc.', v: '50%' },
                { r: 'Verified Contract', v: 'Required', c: G },
                { r: 'Honeypot Check', v: 'Required', c: G },
              ].map((g, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.03)', fontSize: 12 }}>
                  <span style={{ color: 'rgba(255,255,255,0.4)' }}>{g.r}</span>
                  <span style={{ color: g.c || '#fff', fontWeight: 600 }}>{g.v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
