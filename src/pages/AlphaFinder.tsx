import { useState } from 'react'

const G = '#22c55e'
const R = '#ef4444'
const C = '#7dd3fc'
const BG = '#080c14'
const CD = '#0c1220'
const BD = '#1e2a3a'

// Mock scan results — matches the screenshot exactly
const SCAN_RESULTS = [
  { wallet: '0x4809...2018', pnl: 37.2, trades: 14, winRate: 70, volume: 8300, token: 'WIF' },
  { wallet: '0x2608...12b6', pnl: 20.6, trades: 17, winRate: 56, volume: 26500, token: 'WIF' },
  { wallet: '0x086c...5daa', pnl: 12.7, trades: 14, winRate: 53, volume: 32800, token: 'WIF' },
  { wallet: '0xdadf...80b8', pnl: 10.7, trades: 2, winRate: 78, volume: 20100, token: 'SHIB' },
  { wallet: '0x6765...2589', pnl: 37.1, trades: 5, winRate: 58, volume: 8000, token: 'ETH' },
  { wallet: '0x187e...d96f', pnl: 11.3, trades: 10, winRate: 61, volume: 30300, token: 'ETH' },
  { wallet: '0x276e...43b8', pnl: 40.3, trades: 12, winRate: 79, volume: 49000, token: 'ETH' },
  { wallet: '0x229c...51e8', pnl: 28.9, trades: 13, winRate: 46, volume: 17300, token: 'PEPE' },
  { wallet: '0x5acf...5e68', pnl: 16.7, trades: 12, winRate: 81, volume: 28700, token: 'BONK' },
  { wallet: '0x77f3...8ba3', pnl: 48.6, trades: 8, winRate: 68, volume: 35000, token: 'SHIB' },
  { wallet: '0x2505...44e8', pnl: -1.5, trades: 19, winRate: 78, volume: 44700, token: 'WIF' },
  { wallet: '0x9b2a...0356', pnl: 44.3, trades: 3, winRate: 74, volume: 38800, token: 'SHIB' },
  { wallet: '0x3f8e...7a21', pnl: 22.4, trades: 9, winRate: 67, volume: 15600, token: 'SOL' },
  { wallet: '0xc41d...9e3f', pnl: 31.8, trades: 7, winRate: 71, volume: 22400, token: 'DOGE' },
  { wallet: '0x8a2b...f4c1', pnl: 18.9, trades: 21, winRate: 62, volume: 51200, token: 'ETH' },
  { wallet: '0xb7e3...1d8a', pnl: 55.2, trades: 4, winRate: 75, volume: 12100, token: 'BONK' },
  { wallet: '0x1c9f...6b2e', pnl: -4.3, trades: 16, winRate: 44, volume: 33900, token: 'PEPE' },
  { wallet: '0xe5d2...a7f4', pnl: 26.1, trades: 11, winRate: 64, volume: 19800, token: 'SOL' },
  { wallet: '0x4b1a...c3d9', pnl: 33.7, trades: 6, winRate: 83, volume: 41500, token: 'WIF' },
  { wallet: '0xf923...5e1b', pnl: 15.4, trades: 23, winRate: 57, volume: 67200, token: 'ETH' },
]

function fmtVol(n: number): string {
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}K`
  return `$${n}`
}

const TOKEN_COLORS: Record<string, string> = {
  WIF: '#8b5cf6', ETH: '#627eea', SHIB: '#ff9500', PEPE: '#4ade80',
  BONK: '#f59e0b', SOL: '#9945ff', DOGE: '#c3a634',
}

export default function AlphaFinder() {
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [tab, setTab] = useState<'discover' | 'scanner' | 'saved'>('discover')
  const [scanToken, setScanToken] = useState('')
  const [scanChain, setScanChain] = useState('ethereum')
  const [scanning, setScanning] = useState(false)
  const [scanDone, setScanDone] = useState(false)
  const [saved, setSaved] = useState<number[]>([])
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  const toggleSelect = (i: number) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(i) ? next.delete(i) : next.add(i)
      return next
    })
  }

  const selectAll = () => {
    if (selected.size === SCAN_RESULTS.length) setSelected(new Set())
    else setSelected(new Set(SCAN_RESULTS.map((_, i) => i)))
  }

  const importToSaved = () => {
    setSaved(prev => [...new Set([...prev, ...selected])])
    setSelected(new Set())
  }

  const doScan = () => {
    setScanning(true)
    setTimeout(() => { setScanning(false); setScanDone(true) }, 2000)
  }

  const getGridCols = (showCheckbox: boolean) => {
    if (isMobile) return showCheckbox ? '30px 1fr 70px 50px 50px' : '1fr 70px 50px 50px'
    return showCheckbox ? '40px 1fr 100px 80px 80px 100px 80px' : '1fr 100px 80px 80px 100px 80px'
  }

  const renderTable = (data: typeof SCAN_RESULTS, showCheckbox: boolean = true) => (
    <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 12, overflow: 'hidden' }}>
      {/* Header bar */}
      {showCheckbox && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${BD}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div onClick={selectAll} style={{
              width: 18, height: 18, borderRadius: 4, border: `2px solid ${selected.size === data.length ? C : 'rgba(255,255,255,0.15)'}`,
              background: selected.size === data.length ? `${C}20` : 'transparent',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {selected.size === data.length && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="3"><path d="M5 13l4 4L19 7"/></svg>}
            </div>
            <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>Select All ({data.length})</span>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>{selected.size} selected</span>
          </div>
          {selected.size > 0 && (
            <button onClick={importToSaved} style={{
              padding: '8px 20px', borderRadius: 8, border: 'none',
              background: `linear-gradient(135deg, ${G}, #00b894)`, color: '#000',
              fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
            }}>Import {selected.size} to Discoveries</button>
          )}
        </div>
      )}

      {/* Column headers */}
      <div style={{
        display: 'grid', gridTemplateColumns: getGridCols(showCheckbox),
        padding: '10px 16px', borderBottom: `1px solid ${BD}`,
        fontSize: 12, color: 'rgba(255,255,255,0.25)', fontWeight: 600, letterSpacing: 0.5,
      }}>
        {showCheckbox && <div />}
        <div>WALLET</div>
        <div style={{ textAlign: 'right' }}>PNL</div>
        <div style={{ textAlign: 'center' }}>TRADES</div>
        <div style={{ textAlign: 'center' }}>WIN %</div>
        {!isMobile && <div style={{ textAlign: 'right' }}>VOLUME</div>}
        {!isMobile && <div style={{ textAlign: 'center' }}>TOKEN</div>}
      </div>

      {/* Rows */}
      {data.map((w, i) => (
        <div key={i} style={{
          display: 'grid', gridTemplateColumns: getGridCols(showCheckbox),
          padding: '12px 16px', borderBottom: `1px solid rgba(255,255,255,0.03)`,
          alignItems: 'center', transition: 'background 0.15s', cursor: 'pointer',
        }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(125,211,252,0.03)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          onClick={() => showCheckbox && toggleSelect(i)}
        >
          {showCheckbox && (
            <div style={{
              width: 18, height: 18, borderRadius: 4,
              border: `2px solid ${selected.has(i) ? C : 'rgba(255,255,255,0.1)'}`,
              background: selected.has(i) ? `${C}20` : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {selected.has(i) && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="3"><path d="M5 13l4 4L19 7"/></svg>}
            </div>
          )}
          <div style={{ fontSize: isMobile ? 12 : 14, fontFamily: 'monospace', color: '#fff', fontWeight: 500 }}>{w.wallet}</div>
          <div style={{ textAlign: 'right', fontSize: isMobile ? 12 : 14, fontWeight: 700, color: w.pnl >= 0 ? G : R }}>{w.pnl >= 0 ? '+' : ''}{w.pnl.toFixed(1)}%</div>
          <div style={{ textAlign: 'center', fontSize: isMobile ? 12 : 14, color: 'rgba(255,255,255,0.5)' }}>{w.trades}</div>
          <div style={{ textAlign: 'center', fontSize: isMobile ? 12 : 14, color: 'rgba(255,255,255,0.5)' }}>{w.winRate}%</div>
          {!isMobile && <div style={{ textAlign: 'right', fontSize: 14, color: 'rgba(255,255,255,0.5)' }}>{fmtVol(w.volume)}</div>}
          {!isMobile && <div style={{ textAlign: 'center' }}>
            <span style={{
              padding: '3px 10px', borderRadius: 4, fontSize: 11, fontWeight: 700,
              background: `${TOKEN_COLORS[w.token] || '#666'}20`,
              color: TOKEN_COLORS[w.token] || '#888',
            }}>{w.token}</span>
          </div>}
        </div>
      ))}
    </div>
  )

  return (
    <div style={{ height: '100%', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Header + Tabs */}
      <div style={{ padding: '10px 16px', borderBottom: `1px solid ${BD}`, flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>Alpha Finder</div>
        <div style={{ display: 'flex', gap: 4 }}>
          {(['discover', 'scanner', 'saved'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: '6px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
              background: tab === t ? `${C}15` : 'transparent', color: tab === t ? C : 'rgba(255,255,255,0.3)',
              fontSize: 13, fontWeight: tab === t ? 600 : 400,
            }}>{t === 'discover' ? 'Discover' : t === 'scanner' ? 'Scanner' : `Saved (${saved.length})`}</button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: isMobile ? 10 : 16 }}>

        {/* DISCOVER TAB — the table from the screenshot */}
        {tab === 'discover' && renderTable(SCAN_RESULTS)}

        {/* SCANNER TAB */}
        {tab === 'scanner' && (
          <div style={{ display: 'flex', gap: 16, flexDirection: isMobile ? 'column' : 'row' }}>
            {/* Controls */}
            <div style={{ width: isMobile ? '100%' : 280, flexShrink: 0, background: CD, border: `1px solid ${BD}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 14 }}>Find Your Own Alpha</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginBottom: 6 }}>Token</div>
              <input value={scanToken} onChange={e => setScanToken(e.target.value)} placeholder="0x... or Solana address"
                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none', marginBottom: 10, boxSizing: 'border-box' }} />
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 14 }}>
                {['PEPE', 'DOGE', 'SHIB', 'WIF', 'BONK', 'SOL', 'ETH'].map(t => (
                  <button key={t} onClick={() => setScanToken(t)} style={{
                    padding: '5px 12px', borderRadius: 6, border: `1px solid ${BD}`,
                    background: scanToken === t ? `${C}15` : 'transparent', color: scanToken === t ? C : 'rgba(255,255,255,0.3)',
                    fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                  }}>{t}</button>
                ))}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginBottom: 6 }}>Chain</div>
              <div style={{ display: 'flex', gap: 4, marginBottom: 14 }}>
                {['ethereum', 'solana', 'base', 'bsc'].map(ch => (
                  <button key={ch} onClick={() => setScanChain(ch)} style={{
                    flex: 1, padding: '7px 0', borderRadius: 6, border: `1px solid ${BD}`,
                    background: scanChain === ch ? `${C}15` : 'transparent', color: scanChain === ch ? C : 'rgba(255,255,255,0.3)',
                    fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', textTransform: 'capitalize',
                  }}>{ch}</button>
                ))}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginBottom: 4 }}>Min PnL %</div>
              <input defaultValue="20" style={{ width: '100%', padding: '7px 12px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none', marginBottom: 10, boxSizing: 'border-box' }} />
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginBottom: 4 }}>Min Win Rate %</div>
              <input defaultValue="50" style={{ width: '100%', padding: '7px 12px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none', marginBottom: 10, boxSizing: 'border-box' }} />
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginBottom: 4 }}>Min Trades</div>
              <input defaultValue="3" style={{ width: '100%', padding: '7px 12px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: `1px solid ${BD}`, color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none', marginBottom: 14, boxSizing: 'border-box' }} />
              <button onClick={doScan} disabled={scanning} style={{
                width: '100%', padding: '12px 0', borderRadius: 8, border: 'none',
                background: scanning ? 'rgba(255,255,255,0.06)' : `linear-gradient(135deg, ${G}, #00b894)`,
                color: scanning ? 'rgba(255,255,255,0.3)' : '#000', fontSize: 14, fontWeight: 700,
                cursor: scanning ? 'default' : 'pointer', fontFamily: 'inherit',
              }}>{scanning ? 'Scanning network...' : 'Scan for Traders'}</button>
            </div>
            {/* Results */}
            <div style={{ flex: 1 }}>
              {scanDone ? renderTable(SCAN_RESULTS.slice(0, 10)) : (
                <div style={{ textAlign: 'center', padding: 80, color: 'rgba(255,255,255,0.12)', fontSize: 14 }}>
                  {scanning ? 'Scanning the network for profitable traders...' : 'Select a token and scan to find alpha'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SAVED TAB */}
        {tab === 'saved' && (
          saved.length > 0 ? renderTable(saved.map(i => SCAN_RESULTS[i]), false) : (
            <div style={{ textAlign: 'center', padding: 80, color: 'rgba(255,255,255,0.12)', fontSize: 14 }}>
              No saved traders. Go to Discover, select wallets, and import them.
            </div>
          )
        )}
      </div>
    </div>
  )
}
