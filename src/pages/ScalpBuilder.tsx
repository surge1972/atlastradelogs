import { useState, useEffect, type CSSProperties } from 'react'
import { showToast } from '../components/Toast'
import { createStrategy } from '../api/strategies'
import { getTokenLists, type TokenList } from '../api/tokenLists'
import { scanArbOpportunities, type ArbResult } from '../api/arb'

const GREEN = '#00d4aa'
const BLUE = '#3b82f6'

const card: CSSProperties = {
  background: '#0a0a0a',
  border: '1px solid #1a1a1a',
  borderRadius: 16,
  padding: 20,
  marginBottom: 20,
}

const sectionLabel: CSSProperties = {
  fontSize: 10,
  fontWeight: 700,
  color: '#555555',
  letterSpacing: '1px',
  textTransform: 'uppercase',
  marginBottom: 14,
}

const inputStyle: CSSProperties = {
  background: '#000000',
  border: '1px solid #1a1a1a',
  borderRadius: 8,
  padding: '8px 12px',
  fontSize: 12,
  color: '#e2e8f0',
  outline: 'none',
  fontFamily: 'inherit',
  width: '100%',
  boxSizing: 'border-box',
}

function chipBtn(selected: boolean, accent = GREEN): CSSProperties {
  return {
    padding: '7px 14px',
    borderRadius: 8,
    border: `1px solid ${selected ? accent + '60' : '#1a1a1a'}`,
    background: selected ? accent + '18' : 'transparent',
    color: selected ? accent : '#888888',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.15s',
  }
}

function getSignalParams(signal: string): Record<string, string> {
  switch (signal) {
    case 'volume_spike': return { multiple: '3', withinMinutes: '5' }
    case 'smart_money_buy': return { count: '>=2', withinMinutes: '15' }
    case 'price_drop': return { percent: '2', withinMinutes: '10' }
    case 'buy_pressure': return { ratio: '>2', withinMinutes: '5' }
    case 'rsi': return { comparator: '<', value: '30' }
    default: return {}
  }
}

const entryOptions = [
  { id: 'volume_spike', label: 'Volume Spike' },
  { id: 'smart_money_buy', label: 'Smart Money Buy' },
  { id: 'price_drop', label: 'Price Dip' },
  { id: 'buy_pressure', label: 'Buy Pressure' },
  { id: 'rsi', label: 'RSI Oversold' },
]

const tpOptions = ['0.5', '1', '2', '3', '5']
const slOptions = ['0.5', '1', '2', '3', '5']
const amountOptions = ['50', '100', '200', '500', '1000']
const durationOptions = [
  { id: '1h', label: '1 hour' },
  { id: '4h', label: '4 hours' },
  { id: '12h', label: '12 hours' },
  { id: '24h', label: '24 hours' },
  { id: 'infinite', label: 'Until stopped' },
]
const chainOptions = ['ethereum', 'solana', 'base', 'bsc']

const solanaDexOptions = [
  { id: 'jupiter', label: 'Jupiter' },
  { id: 'raydium', label: 'Raydium' },
  { id: 'orca', label: 'Orca' },
]
const evmDexOptions = [
  { id: 'uniswap', label: 'Uniswap' },
  { id: 'sushiswap', label: 'SushiSwap' },
  { id: 'curve', label: 'Curve' },
]

function getDexOptions(chain: string) {
  return chain === 'solana' ? solanaDexOptions : evmDexOptions
}

export default function ScalpBuilder() {
  // Mode selector
  const [botMode, setBotMode] = useState<'scalp' | 'arbitrage'>('scalp')

  // Section 1: Tokens
  const [tokenSource, setTokenSource] = useState<'list' | 'manual'>('list')
  const [selectedList, setSelectedList] = useState<any>(null)
  const [manualTokens, setManualTokens] = useState<string[]>([''])
  const [chain, setChain] = useState('solana')
  const [savedLists, setSavedLists] = useState<TokenList[]>([])

  // Section 2: Entry (scalp mode)
  const [entrySignal, setEntrySignal] = useState('volume_spike')
  const [buyAmount, setBuyAmount] = useState('200')

  // Section 3: Exit (scalp mode)
  const [takeProfit, setTakeProfit] = useState('1')
  const [stopLoss, setStopLoss] = useState('1')
  const [customTP, setCustomTP] = useState('')
  const [customSL, setCustomSL] = useState('')

  // Section 4: Controls
  const [loopEnabled, setLoopEnabled] = useState(true)
  const [runDuration, setRunDuration] = useState('24h')
  const [maxTradesPerToken, setMaxTradesPerToken] = useState('50')
  const [cooldownSeconds, setCooldownSeconds] = useState('30')
  const [maxDailyLoss, setMaxDailyLoss] = useState('500')

  // Arbitrage-specific state
  const [dexA, setDexA] = useState('jupiter')
  const [dexB, setDexB] = useState('raydium')
  const [minSpread, setMinSpread] = useState('0.5')
  const [arbResults, setArbResults] = useState<ArbResult[]>([])
  const [arbScanning, setArbScanning] = useState(false)
  const [arbSelected, setArbSelected] = useState<Set<string>>(new Set())
  const [arbAmount, setArbAmount] = useState('200')
  const [arbMaxTrades, setArbMaxTrades] = useState('100')
  const [arbCooldown, setArbCooldown] = useState('10')

  // Deploy
  const [deploying, setDeploying] = useState(false)
  const [deployed, setDeployed] = useState(false)

  // Reset DEX selections when chain changes
  useEffect(() => {
    const opts = getDexOptions(chain)
    setDexA(opts[0].id)
    setDexB(opts[1]?.id || opts[0].id)
  }, [chain])

  useEffect(() => {
    getTokenLists().then((res: any) => {
      setSavedLists(Array.isArray(res) ? res : res?.lists || [])
    }).catch(() => {})

    const stored = localStorage.getItem('dexstreet_strategy_list')
    if (stored) {
      try {
        const data = JSON.parse(stored)
        setSelectedList(data)
        setChain(data.chains?.[0] || 'solana')
      } catch { /* ignore */ }
    }
  }, [])

  const tokenCount = tokenSource === 'list'
    ? (selectedList?.item_count || selectedList?.count || 0)
    : manualTokens.filter(t => t.trim()).length

  const effectiveTP = customTP || takeProfit
  const effectiveSL = customSL || stopLoss

  const dexOptions = getDexOptions(chain)
  const accent = botMode === 'arbitrage' ? BLUE : GREEN

  async function handleScanArb() {
    setArbScanning(true)
    setArbResults([])
    try {
      const tokens = tokenSource === 'manual' ? manualTokens.filter(t => t.trim()) : undefined
      const res = await scanArbOpportunities({ chain, tokens, dexA, dexB })
      setArbResults(res.results || [])
      if (!res.results?.length) {
        showToast({ type: 'info', message: 'No arbitrage opportunities found' })
      }
    } catch {
      showToast({ type: 'error', message: 'Failed to scan for opportunities' })
    }
    setArbScanning(false)
  }

  function toggleArbToken(address: string) {
    setArbSelected(prev => {
      const next = new Set(prev)
      if (next.has(address)) next.delete(address)
      else next.add(address)
      return next
    })
  }

  async function handleDeploy() {
    if (tokenCount === 0) {
      showToast({ type: 'error', message: 'Add at least one token' })
      return
    }
    setDeploying(true)
    try {
      const ir = {
        name: `Scalp Bot — ${tokenCount} tokens on ${chain}`,
        description: `Multi-token scalp bot: +${effectiveTP}% TP, -${effectiveSL}% SL, ${runDuration} runtime`,
        chain,
        version: 2,
        groups: [{
          id: 'g1', logic: 'ALL',
          conditions: [{ signal: entrySignal, ...getSignalParams(entrySignal) }],
        }],
        actions: [{ type: 'market_buy', amount: buyAmount }],
        position_management: {
          profitTargets: [{ target: Number(effectiveTP), sellPercent: 100 }],
        },
        risk_guard: {
          stopLoss: Number(effectiveSL),
          maxDailyLoss: Number(maxDailyLoss),
        },
        loop: loopEnabled ? { enabled: true, maxCount: Number(maxTradesPerToken) * tokenCount } : undefined,
        scalp_config: {
          tokenSource,
          listId: selectedList?.id,
          tokens: tokenSource === 'manual' ? manualTokens.filter(t => t.trim()) : [],
          maxTradesPerToken: Number(maxTradesPerToken),
          cooldownSeconds: Number(cooldownSeconds),
          runDuration,
        },
        multiToken: {
          enabled: true,
          count: tokenCount,
        },
      }
      await createStrategy(ir)
      setDeployed(true)
    } catch {
      showToast({ type: 'error', message: 'Failed to deploy bot' })
    }
    setDeploying(false)
  }

  async function handleDeployArbitrage() {
    const arbTokenCount = arbSelected.size || tokenCount
    if (arbTokenCount === 0) {
      showToast({ type: 'error', message: 'Add at least one token or scan and select opportunities' })
      return
    }
    setDeploying(true)
    try {
      const selectedTokens = arbResults.filter(r => arbSelected.has(r.address)).map(r => r.address)
      const manualList = tokenSource === 'manual' ? manualTokens.filter(t => t.trim()) : []
      const allTokens = selectedTokens.length ? selectedTokens : manualList
      const finalCount = allTokens.length || tokenCount

      const ir = {
        name: `Arbitrage Bot — ${finalCount} tokens on ${chain}`,
        description: `Cross-DEX arbitrage: ${dexA} → ${dexB}, min ${minSpread}% spread`,
        chain,
        version: 2,
        groups: [{
          id: 'g1', logic: 'ALL',
          conditions: [{ signal: 'cross_dex_spread', dexA, dexB, minSpread: Number(minSpread) }],
        }],
        actions: [{ type: 'arbitrage_swap', amount: arbAmount, dexA, dexB }],
        risk_guard: {
          maxDailyLoss: Number(maxDailyLoss),
        },
        loop: loopEnabled ? { enabled: true, maxCount: Number(arbMaxTrades) * finalCount } : undefined,
        arbitrage_config: {
          dexA, dexB, minSpread: Number(minSpread),
          tokenSource,
          listId: selectedList?.id,
          tokens: allTokens,
          maxTradesPerToken: Number(arbMaxTrades),
          cooldownSeconds: Number(arbCooldown),
          runDuration,
        },
      }
      await createStrategy(ir)
      setDeployed(true)
    } catch {
      showToast({ type: 'error', message: 'Failed to deploy bot' })
    }
    setDeploying(false)
  }

  if (deployed) {
    const isArb = botMode === 'arbitrage'
    const deployAccent = isArb ? BLUE : GREEN
    return (
      <div style={{ minHeight: '100vh', background: '#000000', padding: '40px 20px' }}>
        <div style={{ maxWidth: 700, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{
              width: 64, height: 64, margin: '0 auto 16px', borderRadius: '50%',
              background: deployAccent + '18', border: `2px solid ${deployAccent}40`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={deployAccent} strokeWidth="2.5"><path d="M5 13l4 4L19 7"/></svg>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: '#e2e8f0', marginBottom: 8 }}>
              {isArb ? 'Arbitrage Bot Deployed' : 'Scalp Bot Deployed'}
            </h2>
            <p style={{ fontSize: 14, color: '#888888', marginBottom: 24 }}>
              {isArb
                ? `Arbitraging ${arbSelected.size || tokenCount} tokens on ${chain}. Buy on ${dexA}, sell on ${dexB}.`
                : `Trading ${tokenCount} tokens on ${chain}. Bot will run for ${runDuration === 'infinite' ? 'until stopped' : runDuration}.`
              }
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="/bots" style={{
                padding: '10px 24px', borderRadius: 8, background: '#ffffff',
                color: '#000', fontSize: 14, fontWeight: 700, textDecoration: 'none',
              }}>View My Bots</a>
              <button onClick={() => setDeployed(false)} style={{
                padding: '10px 24px', borderRadius: 8, border: '1px solid #1a1a1a',
                background: 'transparent', color: '#e2e8f0', fontSize: 14, cursor: 'pointer', fontFamily: 'inherit',
              }}>Build Another</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Shared token section renderer
  function renderTokenSection() {
    return (
      <div style={card}>
        <div style={sectionLabel}>Your Tokens</div>

        {/* Chain selector */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Chain</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {chainOptions.map(c => (
              <button key={c} onClick={() => setChain(c)} style={chipBtn(chain === c, accent)}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
          {botMode === 'arbitrage' && chain === 'solana' && (
            <div style={{ fontSize: 11, color: '#555555', marginTop: 6 }}>
              Arbitrage works best on Solana -- fast and cheap
            </div>
          )}
        </div>

        {/* Token source toggle */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Token source</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setTokenSource('list')} style={chipBtn(tokenSource === 'list', accent)}>Import List</button>
            <button onClick={() => setTokenSource('manual')} style={chipBtn(tokenSource === 'manual', accent)}>Enter Manually</button>
          </div>
        </div>

        {tokenSource === 'list' ? (
          <div style={{ background: '#000000', border: '1px solid #1a1a1a', borderRadius: 10, padding: 14 }}>
            {savedLists.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: '#555555', marginBottom: 6 }}>Select a list:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {savedLists.map(l => (
                    <button key={l.id} onClick={() => { setSelectedList(l); setChain(l.chains?.[0] || chain) }} style={chipBtn(selectedList?.id === l.id, accent)}>
                      {l.name} ({l.item_count})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedList ? (
              <div style={{ fontSize: 12, color: accent, marginBottom: 8 }}>
                {selectedList.name} loaded — {selectedList.item_count || selectedList.count || 0} tokens
              </div>
            ) : (
              <div style={{ fontSize: 12, color: '#555555', marginBottom: 8 }}>No list selected</div>
            )}

            <a href="/token-lists" style={{ fontSize: 11, color: '#888888', textDecoration: 'none' }}>
              Go to Token Lists to manage &rarr;
            </a>
          </div>
        ) : (
          <div style={{ background: '#000000', border: '1px solid #1a1a1a', borderRadius: 10, padding: 14 }}>
            {manualTokens.map((t, i) => (
              <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                <input
                  value={t}
                  onChange={e => {
                    const next = [...manualTokens]
                    next[i] = e.target.value
                    setManualTokens(next)
                  }}
                  placeholder="Token symbol or address"
                  style={{ ...inputStyle, flex: 1 }}
                />
                {manualTokens.length > 1 && (
                  <button onClick={() => setManualTokens(manualTokens.filter((_, j) => j !== i))} style={{
                    background: 'none', border: 'none', color: '#555555', fontSize: 16, cursor: 'pointer', padding: '4px 8px', fontFamily: 'inherit',
                  }}>&times;</button>
                )}
              </div>
            ))}
            <button onClick={() => setManualTokens([...manualTokens, ''])} style={{
              background: 'none', border: 'none', color: accent, fontSize: 12, cursor: 'pointer', padding: '4px 0', fontFamily: 'inherit',
            }}>+ Add Token</button>
            <div style={{ fontSize: 11, color: '#555555', marginTop: 6 }}>
              {manualTokens.filter(t => t.trim()).length} tokens entered
            </div>
          </div>
        )}
      </div>
    )
  }

  // Arbitrage-specific sections
  function renderArbDexPairs() {
    return (
      <div style={card}>
        <div style={sectionLabel}>DEX Pairs</div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Buy on</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {dexOptions.map(d => (
              <button
                key={d.id}
                onClick={() => setDexA(d.id)}
                style={chipBtn(dexA === d.id, BLUE)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Sell on</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {dexOptions.map(d => (
              <button
                key={d.id}
                onClick={() => setDexB(d.id)}
                style={chipBtn(dexB === d.id, BLUE)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Min spread to trade</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              value={minSpread}
              onChange={e => setMinSpread(e.target.value.replace(/[^0-9.]/g, ''))}
              style={{ ...inputStyle, width: 80 }}
            />
            <span style={{ fontSize: 12, color: '#888888' }}>%</span>
          </div>
        </div>

        {/* Scan button */}
        <button
          onClick={handleScanArb}
          disabled={arbScanning}
          style={{
            width: '100%',
            padding: '12px 0',
            borderRadius: 10,
            border: `1px solid ${BLUE}60`,
            background: BLUE + '18',
            color: BLUE,
            fontSize: 13,
            fontWeight: 700,
            cursor: arbScanning ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
            opacity: arbScanning ? 0.6 : 1,
            marginBottom: arbResults.length ? 16 : 0,
          }}
        >
          {arbScanning ? 'Scanning...' : 'Scan for Opportunities'}
        </button>

        {/* Results table */}
        {arbResults.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1a1a1a' }}>
                  <th style={{ textAlign: 'left', padding: '8px 6px', color: '#555555', fontWeight: 600 }}>Token</th>
                  <th style={{ textAlign: 'right', padding: '8px 6px', color: '#555555', fontWeight: 600 }}>
                    {dexOptions.find(d => d.id === dexA)?.label || dexA}
                  </th>
                  <th style={{ textAlign: 'right', padding: '8px 6px', color: '#555555', fontWeight: 600 }}>
                    {dexOptions.find(d => d.id === dexB)?.label || dexB}
                  </th>
                  <th style={{ textAlign: 'right', padding: '8px 6px', color: '#555555', fontWeight: 600 }}>Spread</th>
                  <th style={{ textAlign: 'center', padding: '8px 6px', color: '#555555', fontWeight: 600 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {arbResults.map(r => {
                  const selected = arbSelected.has(r.address)
                  const spreadColor = Math.abs(r.spread) >= Number(minSpread) ? GREEN : '#888888'
                  return (
                    <tr key={r.address} style={{ borderBottom: '1px solid #0f0f0f' }}>
                      <td style={{ padding: '8px 6px', color: '#e2e8f0', fontWeight: 600 }}>{r.token}</td>
                      <td style={{ padding: '8px 6px', color: '#888888', textAlign: 'right', fontFamily: 'monospace' }}>
                        ${r.priceA < 0.01 ? r.priceA.toFixed(5) : r.priceA.toFixed(4)}
                      </td>
                      <td style={{ padding: '8px 6px', color: '#888888', textAlign: 'right', fontFamily: 'monospace' }}>
                        ${r.priceB < 0.01 ? r.priceB.toFixed(5) : r.priceB.toFixed(4)}
                      </td>
                      <td style={{ padding: '8px 6px', textAlign: 'right', fontFamily: 'monospace', color: spreadColor, fontWeight: 600 }}>
                        {r.spread > 0 ? '+' : ''}{r.spread}%
                      </td>
                      <td style={{ padding: '8px 6px', textAlign: 'center' }}>
                        <button
                          onClick={() => toggleArbToken(r.address)}
                          style={{
                            padding: '4px 12px',
                            borderRadius: 6,
                            border: `1px solid ${selected ? BLUE + '60' : '#1a1a1a'}`,
                            background: selected ? BLUE + '18' : 'transparent',
                            color: selected ? BLUE : '#888888',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                          }}
                        >
                          {selected ? 'Added' : 'Add'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {arbSelected.size > 0 && (
              <div style={{ fontSize: 11, color: BLUE, marginTop: 8 }}>
                {arbSelected.size} token{arbSelected.size !== 1 ? 's' : ''} selected for arbitrage
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  function renderArbExecution() {
    return (
      <div style={card}>
        <div style={sectionLabel}>Execution Settings</div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <div style={{ fontSize: 12, color: '#888888', marginBottom: 6 }}>Amount per trade</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 14, color: '#e2e8f0' }}>$</span>
              <input
                value={arbAmount}
                onChange={e => setArbAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                style={{ ...inputStyle, width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
              {amountOptions.map(a => (
                <button key={a} onClick={() => setArbAmount(a)} style={chipBtn(arbAmount === a, BLUE)}>
                  ${a}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#888888', marginBottom: 6 }}>Max trades per token</div>
            <input
              value={arbMaxTrades}
              onChange={e => setArbMaxTrades(e.target.value.replace(/\D/g, ''))}
              style={inputStyle}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
          <div>
            <div style={{ fontSize: 12, color: '#888888', marginBottom: 6 }}>Cooldown (seconds)</div>
            <input
              value={arbCooldown}
              onChange={e => setArbCooldown(e.target.value.replace(/\D/g, ''))}
              style={inputStyle}
            />
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#888888', marginBottom: 6 }}>Min spread (won't trade below)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                value={minSpread}
                onChange={e => setMinSpread(e.target.value.replace(/[^0-9.]/g, ''))}
                style={{ ...inputStyle, width: '100%' }}
              />
              <span style={{ fontSize: 12, color: '#888888' }}>%</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  function renderArbControls() {
    return (
      <div style={card}>
        <div style={sectionLabel}>Bot Controls</div>

        <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Loop (scan, swap, repeat)</div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
          <button onClick={() => setLoopEnabled(true)} style={chipBtn(loopEnabled, BLUE)}>Yes</button>
          <button onClick={() => setLoopEnabled(false)} style={chipBtn(!loopEnabled, BLUE)}>No</button>
        </div>

        <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Run for</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
          {durationOptions.map(d => (
            <button key={d.id} onClick={() => setRunDuration(d.id)} style={chipBtn(runDuration === d.id, BLUE)}>
              {d.label}
            </button>
          ))}
        </div>

        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 12, color: '#888888', marginBottom: 6 }}>Max daily loss (bot stops if hit)</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 14, color: '#e2e8f0' }}>$</span>
            <input value={maxDailyLoss} onChange={e => setMaxDailyLoss(e.target.value.replace(/[^0-9.]/g, ''))} style={{ ...inputStyle, width: 120 }} />
          </div>
        </div>
      </div>
    )
  }

  function renderArbReview() {
    const arbTokenCount = arbSelected.size || tokenCount
    const buyDexLabel = dexOptions.find(d => d.id === dexA)?.label || dexA
    const sellDexLabel = dexOptions.find(d => d.id === dexB)?.label || dexB
    return (
      <div style={card}>
        <div style={sectionLabel}>Review</div>

        <div style={{
          background: '#000000', border: `1px solid ${BLUE}30`, borderRadius: 10, padding: 16, marginBottom: 16,
          fontSize: 13, color: '#e2e8f0', lineHeight: 1.8,
        }}>
          <div style={{ fontWeight: 700, color: BLUE, marginBottom: 4 }}>ARBITRAGE BOT</div>
          <div>{arbTokenCount} token{arbTokenCount !== 1 ? 's' : ''} on {chain.charAt(0).toUpperCase() + chain.slice(1)}</div>
          <div>Buy on {buyDexLabel} &rarr; Sell on {sellDexLabel}</div>
          <div>Min spread: {minSpread}% &bull; ${arbAmount}/trade</div>
          <div>Loop for {durationOptions.find(d => d.id === runDuration)?.label?.toLowerCase() || runDuration} &bull; Max {arbMaxTrades} trades/token</div>
          <div>Max daily loss: ${maxDailyLoss}</div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <button
            onClick={handleDeployArbitrage}
            disabled={deploying || arbTokenCount === 0}
            style={{
              padding: '12px 40px',
              borderRadius: 10,
              border: 'none',
              background: arbTokenCount === 0 ? '#1a1a1a' : `linear-gradient(135deg, ${BLUE}, #8b5cf6)`,
              color: arbTokenCount === 0 ? '#555555' : '#ffffff',
              fontSize: 15,
              fontWeight: 700,
              cursor: arbTokenCount === 0 ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit',
              opacity: deploying ? 0.6 : 1,
            }}
          >
            {deploying ? 'Deploying...' : 'Deploy Arbitrage Bot'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', padding: '40px 20px' }}>
      <div style={{ maxWidth: 700, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: '#e2e8f0', marginBottom: 4 }}>
              {botMode === 'arbitrage' ? 'Arbitrage Bot Builder' : 'Scalp Bot Builder'}
            </h1>
            <p style={{ fontSize: 13, color: '#888888', margin: 0 }}>
              {botMode === 'arbitrage' ? 'Cross-DEX price arbitrage' : 'Multi-token automated scalping'}
            </p>
          </div>
          <a href="/strategies" style={{ fontSize: 12, color: '#888888', textDecoration: 'none' }}>
            &larr; Back to Strategy Builder
          </a>
        </div>

        {/* Mode Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          <button onClick={() => setBotMode('scalp')} style={{
            flex: 1, padding: '14px 0', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer',
            border: botMode === 'scalp' ? `1px solid ${GREEN}` : '1px solid #1a1a1a',
            background: botMode === 'scalp' ? GREEN + '10' : '#0a0a0a',
            color: botMode === 'scalp' ? GREEN : '#888888',
            fontFamily: 'inherit',
          }}>
            Scalp Bot
            <div style={{ fontSize: 11, fontWeight: 400, marginTop: 2, opacity: 0.7 }}>Signal-based entry, TP/SL exit</div>
          </button>
          <button onClick={() => setBotMode('arbitrage')} style={{
            flex: 1, padding: '14px 0', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer',
            border: botMode === 'arbitrage' ? `1px solid ${BLUE}` : '1px solid #1a1a1a',
            background: botMode === 'arbitrage' ? BLUE + '10' : '#0a0a0a',
            color: botMode === 'arbitrage' ? BLUE : '#888888',
            fontFamily: 'inherit',
          }}>
            Arbitrage Bot
            <div style={{ fontSize: 11, fontWeight: 400, marginTop: 2, opacity: 0.7 }}>Cross-DEX price differences</div>
          </button>
        </div>

        {/* SECTION 1: YOUR TOKENS (shared) */}
        {renderTokenSection()}

        {botMode === 'scalp' ? (
          <>
            {/* SECTION 2: WHEN TO BUY */}
            <div style={card}>
              <div style={sectionLabel}>When to Buy</div>

              <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Buy when:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                {entryOptions.map(o => (
                  <button key={o.id} onClick={() => setEntrySignal(o.id)} style={chipBtn(entrySignal === o.id)}>
                    {o.label}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Amount per trade</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 14, color: '#e2e8f0' }}>$</span>
                <input
                  value={buyAmount}
                  onChange={e => setBuyAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                  style={{ ...inputStyle, width: 100 }}
                />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {amountOptions.map(a => (
                  <button key={a} onClick={() => setBuyAmount(a)} style={chipBtn(buyAmount === a)}>
                    ${a}
                  </button>
                ))}
              </div>
            </div>

            {/* SECTION 3: TAKE PROFIT & STOP LOSS */}
            <div style={card}>
              <div style={sectionLabel}>Take Profit & Stop Loss</div>

              <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Take profit</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                {tpOptions.map(v => (
                  <button key={v} onClick={() => { setTakeProfit(v); setCustomTP('') }} style={chipBtn(takeProfit === v && !customTP)}>
                    +{v}%
                  </button>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11, color: '#555555' }}>Custom:</span>
                  <input
                    value={customTP}
                    onChange={e => setCustomTP(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder="%"
                    style={{ ...inputStyle, width: 60 }}
                  />
                </div>
              </div>

              <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Stop loss</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {slOptions.map(v => (
                  <button key={v} onClick={() => { setStopLoss(v); setCustomSL('') }} style={chipBtn(stopLoss === v && !customSL, '#ef4444')}>
                    -{v}%
                  </button>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11, color: '#555555' }}>Custom:</span>
                  <input
                    value={customSL}
                    onChange={e => setCustomSL(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder="%"
                    style={{ ...inputStyle, width: 60 }}
                  />
                </div>
              </div>
            </div>

            {/* SECTION 4: BOT CONTROLS */}
            <div style={card}>
              <div style={sectionLabel}>Bot Controls</div>

              <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Loop (buy &rarr; sell &rarr; repeat)</div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
                <button onClick={() => setLoopEnabled(true)} style={chipBtn(loopEnabled)}>Yes</button>
                <button onClick={() => setLoopEnabled(false)} style={chipBtn(!loopEnabled)}>No</button>
              </div>

              <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Run for</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                {durationOptions.map(d => (
                  <button key={d.id} onClick={() => setRunDuration(d.id)} style={chipBtn(runDuration === d.id)}>
                    {d.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 12, color: '#888888', marginBottom: 6 }}>Max trades per token per day</div>
                  <input value={maxTradesPerToken} onChange={e => setMaxTradesPerToken(e.target.value.replace(/\D/g, ''))} style={inputStyle} />
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#888888', marginBottom: 6 }}>Cooldown between trades (sec)</div>
                  <input value={cooldownSeconds} onChange={e => setCooldownSeconds(e.target.value.replace(/\D/g, ''))} style={inputStyle} />
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, color: '#888888', marginBottom: 6 }}>Max daily loss (bot stops if hit)</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 14, color: '#e2e8f0' }}>$</span>
                  <input value={maxDailyLoss} onChange={e => setMaxDailyLoss(e.target.value.replace(/[^0-9.]/g, ''))} style={{ ...inputStyle, width: 120 }} />
                </div>
              </div>
            </div>

            {/* SECTION 5: REVIEW */}
            <div style={card}>
              <div style={sectionLabel}>Review</div>

              <div style={{
                background: '#000000', border: '1px solid #1a1a1a', borderRadius: 10, padding: 16, marginBottom: 16,
                fontSize: 13, color: '#e2e8f0', lineHeight: 1.8,
              }}>
                <div>{tokenCount} tokens on {chain.charAt(0).toUpperCase() + chain.slice(1)}</div>
                <div>Buy on {entryOptions.find(e => e.id === entrySignal)?.label?.toLowerCase() || entrySignal} &bull; ${buyAmount} per trade</div>
                <div>Take profit: +{effectiveTP}% &bull; Stop loss: -{effectiveSL}%</div>
                <div>Loop: {loopEnabled ? 'yes' : 'no'} &bull; Run for {durationOptions.find(d => d.id === runDuration)?.label?.toLowerCase() || runDuration}</div>
                <div>Max {maxTradesPerToken} trades/token &bull; {cooldownSeconds}s cooldown</div>
                <div>Max daily loss: ${maxDailyLoss}</div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <button
                  onClick={handleDeploy}
                  disabled={deploying || tokenCount === 0}
                  style={{
                    padding: '12px 40px',
                    borderRadius: 10,
                    border: 'none',
                    background: tokenCount === 0 ? '#1a1a1a' : `linear-gradient(135deg, ${GREEN}, #3b82f6)`,
                    color: tokenCount === 0 ? '#555555' : '#000000',
                    fontSize: 15,
                    fontWeight: 700,
                    cursor: tokenCount === 0 ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit',
                    opacity: deploying ? 0.6 : 1,
                  }}
                >
                  {deploying ? 'Deploying...' : 'Deploy Scalp Bot'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* ARBITRAGE SECTIONS */}
            {renderArbDexPairs()}
            {renderArbExecution()}
            {renderArbControls()}
            {renderArbReview()}
          </>
        )}

      </div>

      <style>{`
        @media (max-width: 600px) {
          div[style*="gridTemplateColumns: '1fr 1fr'"] { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}
