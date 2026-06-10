import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

const API = import.meta.env.VITE_API_URL || 'https://surgetradeai.com'
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840'

const TOKENS = ['BTC','ETH','SOL','BNB','XRP','ADA','AVAX','LINK','DOT','DOGE','ATOM','UNI','NEAR','FET','INJ','LTC']

const analysisMessages = [
  'Connecting to your exchange...',
  'Importing trade history...',
  'Analyzing your patterns...',
  'Detecting behavioral tendencies...',
  'Calculating risk profile...',
  'Building your Digital Twin...',
  'Finalizing your profile...',
]

interface ProfileResult {
  tradingStyle?: string
  riskAppetite?: string
  riskScore?: number
  winRate?: number
  avgHoldTime?: string
  profitFactor?: number
  tradesAnalyzed?: number
  source?: string
  strengths?: string[]
  weaknesses?: string[]
  realityCheck?: string
}

interface AutopilotParams {
  tokens?: string[]
  riskPct?: number
  stopLoss?: number
  takeProfit?: number
  maxPositions?: number
  capitalUsd?: number
}

export default function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)

  // Step 1: Questionnaire
  const [tradingStyle, setTradingStyle] = useState('')
  const [tradeFrequency, setTradeFrequency] = useState('')
  const [selectedTokens, setSelectedTokens] = useState<string[]>([])
  const [goal, setGoal] = useState('')
  const [capitalRange, setCapitalRange] = useState('')
  const [experience, setExperience] = useState('')
  const [weakness, setWeakness] = useState('')

  // Step 2: Connect
  const [exchange, setExchange] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [secretKey, setSecretKey] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [chain, setChain] = useState('')
  const [walletAddress, setWalletAddress] = useState('')
  const [addedWallets, setAddedWallets] = useState<{chain: string; address: string}[]>([])
  const [connectError, setConnectError] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [skippedConnect, setSkippedConnect] = useState(false)

  // Step 3: Analysis
  const [analysisMsg, setAnalysisMsg] = useState(analysisMessages[0])
  const [analysisProgress, setAnalysisProgress] = useState(0)

  // Step 4: Name AI
  const [aiName, setAiName] = useState('')

  // Step 5: Profile
  const [profile, setProfile] = useState<ProfileResult | null>(null)
  const [autopilotParams, setAutopilotParams] = useState<AutopilotParams | null>(null)

  const analysisStarted = useRef(false)

  const toggleToken = (t: string) => {
    setSelectedTokens(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])
  }

  // Step 1 submit
  const handleQuestionnaire = async () => {
    try {
      await fetch(`${API}/api/atlas/profiler/questionnaire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: 'default',
          trading_style: tradingStyle,
          trade_frequency: tradeFrequency,
          preferred_tokens: selectedTokens,
          goal,
          capital_range: capitalRange,
          experience,
          weakness: weakness || undefined,
        }),
      })
    } catch { /* proceed anyway */ }
    setStep(2)
  }

  // Step 2 connect exchange
  const handleConnectExchange = async () => {
    setConnectError('')
    setConnecting(true)
    try {
      const res = await fetch(`${API}/api/atlas/profiler/connect/exchange`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: 'default',
          exchange,
          api_key: apiKey,
          secret_key: secretKey,
          passphrase: exchange === 'OKX' ? passphrase : undefined,
        }),
      })
      if (!res.ok) throw new Error('Connection failed')
      await fetch(`${API}/api/atlas/profiler/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: 'default' }),
      })
      setSkippedConnect(false)
      setStep(3)
    } catch {
      setConnectError('Failed to connect. Check your keys and try again.')
    } finally {
      setConnecting(false)
    }
  }

  // Step 2 add wallet to list
  const handleAddWallet = async () => {
    setConnectError('')
    setConnecting(true)
    try {
      const res = await fetch(`${API}/api/atlas/profiler/connect/wallet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: 'default',
          chain,
          wallet_address: walletAddress,
        }),
      })
      if (!res.ok) throw new Error('Connection failed')
      setAddedWallets(prev => [...prev, { chain, address: walletAddress }])
      setWalletAddress('')
      setChain('')
    } catch {
      setConnectError('Failed to connect. Check your address and try again.')
    } finally {
      setConnecting(false)
    }
  }

  // Step 2 launch analysis with all wallets
  const handleAnalyzeWallets = async () => {
    setConnecting(true)
    try {
      await fetch(`${API}/api/atlas/profiler/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: 'default' }),
      })
      setSkippedConnect(false)
      setStep(3)
    } catch {
      setConnectError('Analysis failed. Try again.')
    } finally {
      setConnecting(false)
    }
  }

  // Step 2 skip
  const handleSkipConnect = async () => {
    try {
      await fetch(`${API}/api/atlas/profiler/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: 'default' }),
      })
    } catch { /* proceed */ }
    setSkippedConnect(true)
    setStep(3)
  }

  // Step 3: Analysis polling
  useEffect(() => {
    if (step !== 3) return
    if (analysisStarted.current) return
    analysisStarted.current = true

    let msgIndex = 0
    const msgInterval = skippedConnect ? 1500 : 3000
    const msgTimer = setInterval(() => {
      msgIndex++
      if (msgIndex < analysisMessages.length) {
        setAnalysisMsg(analysisMessages[msgIndex])
      }
    }, msgInterval)

    if (skippedConnect) {
      // No exchange — run through messages and advance after 8s
      let prog = 0
      const progTimer = setInterval(() => {
        prog += 100 / (8000 / 50)
        setAnalysisProgress(Math.min(prog, 100))
      }, 50)
      const timeout = setTimeout(() => {
        clearInterval(progTimer)
        clearInterval(msgTimer)
        setAnalysisProgress(100)
        setStep(4)
      }, 8000)
      return () => { clearInterval(msgTimer); clearInterval(progTimer); clearTimeout(timeout) }
    } else {
      // Poll for status
      let prog = 0
      const progTimer = setInterval(() => {
        prog = Math.min(prog + 0.5, 90)
        setAnalysisProgress(prog)
      }, 100)

      const pollTimer = setInterval(async () => {
        try {
          const res = await fetch(`${API}/api/atlas/profiler/status?user_id=default`)
          if (res.ok) {
            const data = await res.json()
            if (data.status === 'completed') {
              clearInterval(pollTimer)
              clearInterval(progTimer)
              clearInterval(msgTimer)
              setAnalysisProgress(100)
              setTimeout(() => setStep(4), 500)
            }
          }
        } catch { /* keep polling */ }
      }, 3000)

      return () => { clearInterval(msgTimer); clearInterval(progTimer); clearInterval(pollTimer) }
    }
  }, [step, skippedConnect])

  // Step 5: Fetch profile + params
  useEffect(() => {
    if (step !== 5) return
    const fetchData = async () => {
      try {
        const [profRes, paramRes] = await Promise.all([
          fetch(`${API}/api/atlas/profiler/result?user_id=default`),
          fetch(`${API}/api/atlas/profiler/autopilot-params?user_id=default`),
        ])
        if (profRes.ok) {
          const data = await profRes.json()
          setProfile(data)
        } else {
          // Fallback from questionnaire
          setProfile({
            tradingStyle: tradingStyle || 'Unknown',
            riskAppetite: 'Moderate',
            riskScore: 50,
            winRate: 0,
            avgHoldTime: 'N/A',
            profitFactor: 0,
            tradesAnalyzed: 0,
            source: 'Based on questionnaire',
            strengths: ['Self-aware about trading style', 'Willing to learn from AI'],
            weaknesses: weakness ? [weakness] : ['Not enough data yet'],
          })
        }
        if (paramRes.ok) {
          const data = await paramRes.json()
          setAutopilotParams(data)
        } else {
          setAutopilotParams({
            tokens: selectedTokens.length > 0 ? selectedTokens.slice(0, 5) : ['BTC', 'ETH', 'SOL'],
            riskPct: 2,
            stopLoss: 5,
            takeProfit: 10,
            maxPositions: 3,
            capitalUsd: capitalRange === 'Under $1K' ? 500 : capitalRange === '$1K-$10K' ? 5000 : capitalRange === '$10K-$50K' ? 25000 : 50000,
          })
        }
      } catch {
        setProfile({
          tradingStyle: tradingStyle || 'Unknown',
          riskAppetite: 'Moderate',
          riskScore: 50,
          source: 'Based on questionnaire',
          strengths: ['Self-aware about trading style'],
          weaknesses: ['Not enough data yet'],
        })
        setAutopilotParams({ tokens: ['BTC', 'ETH', 'SOL'], riskPct: 2, stopLoss: 5, takeProfit: 10, maxPositions: 3, capitalUsd: 10000 })
      }
    }
    fetchData()
  }, [step, tradingStyle, weakness, selectedTokens, capitalRange])

  // Step 6 handlers
  const handleLaunch = (nav: string) => {
    if (autopilotParams) {
      localStorage.setItem('surgeos_autopilot_suggested', JSON.stringify(autopilotParams))
    }
    navigate(nav)
  }

  // ---- Styles ----
  const pageStyle: React.CSSProperties = {
    minHeight: '100vh',
    background: BG,
    fontFamily: 'Inter, "SF Pro Display", system-ui, sans-serif',
    color: '#fff',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '32px 16px',
    boxSizing: 'border-box',
  }

  const cardStyle: React.CSSProperties = {
    background: CD,
    border: `1px solid ${BD}`,
    borderRadius: 10,
    padding: 16,
    width: '100%',
  }

  const btnPrimary: React.CSSProperties = {
    width: '100%',
    padding: '14px 24px',
    borderRadius: 8,
    border: 'none',
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    background: B,
    color: '#fff',
    transition: 'opacity 0.2s',
  }

  const btnDisabled: React.CSSProperties = {
    ...btnPrimary,
    background: 'rgba(255,255,255,0.06)',
    color: 'rgba(255,255,255,0.2)',
    cursor: 'not-allowed',
  }

  const chipStyle = (active: boolean): React.CSSProperties => ({
    padding: '10px 16px',
    borderRadius: 8,
    border: `1px solid ${active ? B : BD}`,
    background: active ? `${B}20` : 'transparent',
    color: active ? '#fff' : 'rgba(255,255,255,0.5)',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s',
  })

  const tokenChip = (active: boolean): React.CSSProperties => ({
    padding: '8px 12px',
    borderRadius: 8,
    border: `1px solid ${active ? B : BD}`,
    background: active ? `${B}20` : 'transparent',
    color: active ? '#fff' : 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s',
  })

  const labelStyle: React.CSSProperties = {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 10,
    fontWeight: 600,
    letterSpacing: '0.5px',
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: 8,
    border: `1px solid ${BD}`,
    background: 'rgba(255,255,255,0.04)',
    color: '#fff',
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  }

  // Step indicator
  const stepBar = (
    <div style={{ display: 'flex', gap: 6, marginBottom: 28, width: '100%', maxWidth: 600 }}>
      {[1,2,3,4,5,6].map(s => (
        <div key={s} style={{
          flex: 1, height: 4, borderRadius: 2,
          background: s <= step ? B : 'rgba(255,255,255,0.08)',
          transition: 'background 0.3s',
        }} />
      ))}
    </div>
  )

  const mobileStyles = (
    <style>{`
      @media (max-width: 768px) {
        .ob-two-col { flex-direction: column !important; }
        .ob-chip-row { flex-wrap: wrap !important; }
        .ob-token-grid { grid-template-columns: repeat(4, 1fr) !important; }
        .ob-profile-cols { flex-direction: column !important; }
        .ob-connect-cards { flex-direction: column !important; }
      }
      @keyframes pulse-ring {
        0% { transform: scale(0.8); opacity: 1; }
        100% { transform: scale(1.6); opacity: 0; }
      }
      @keyframes spin-glow {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `}</style>
  )

  // ======== STEP 1: Questionnaire ========
  if (step === 1) {
    const canContinue = tradingStyle && tradeFrequency && selectedTokens.length > 0 && goal && capitalRange && experience
    return (
      <>{mobileStyles}
      <div style={pageStyle}>
        {stepBar}
        <div style={{ maxWidth: 600, width: '100%' }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4, marginTop: 0 }}>Tell Atlas About You</h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, marginTop: 0 }}>
            Help your AI understand your trading personality.
          </p>

          {/* Trading Style */}
          <div style={labelStyle}>TRADING STYLE</div>
          <div className="ob-chip-row" style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            {['Scalper','Day Trader','Swing','Position','Hodler','Not Sure'].map(s => (
              <button key={s} onClick={() => setTradingStyle(s)} style={chipStyle(tradingStyle === s)}>{s}</button>
            ))}
          </div>

          {/* Frequency */}
          <div style={labelStyle}>HOW OFTEN DO YOU TRADE</div>
          <div className="ob-chip-row" style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            {['Multiple times daily','Daily','Weekly','Monthly'].map(s => (
              <button key={s} onClick={() => setTradeFrequency(s)} style={chipStyle(tradeFrequency === s)}>{s}</button>
            ))}
          </div>

          {/* Preferred Coins */}
          <div style={labelStyle}>PREFERRED COINS</div>
          <div className="ob-token-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 6, marginBottom: 20 }}>
            {TOKENS.map(t => (
              <button key={t} onClick={() => toggleToken(t)} style={tokenChip(selectedTokens.includes(t))}>{t}</button>
            ))}
          </div>

          {/* Goal */}
          <div style={labelStyle}>WHAT&apos;S YOUR GOAL</div>
          <div className="ob-chip-row" style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            {['Generate income','Grow portfolio','Learn trading','Fun'].map(s => (
              <button key={s} onClick={() => setGoal(s)} style={chipStyle(goal === s)}>{s}</button>
            ))}
          </div>

          {/* Capital Range */}
          <div style={labelStyle}>CAPITAL RANGE</div>
          <div className="ob-chip-row" style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            {['Under $1K','$1K-$10K','$10K-$50K','$50K+'].map(s => (
              <button key={s} onClick={() => setCapitalRange(s)} style={chipStyle(capitalRange === s)}>{s}</button>
            ))}
          </div>

          {/* Experience */}
          <div style={labelStyle}>EXPERIENCE</div>
          <div className="ob-chip-row" style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            {['< 1 year','1-3 years','3+ years','Professional'].map(s => (
              <button key={s} onClick={() => setExperience(s)} style={chipStyle(experience === s)}>{s}</button>
            ))}
          </div>

          {/* Weakness (optional) */}
          <div style={labelStyle}>BIGGEST WEAKNESS <span style={{ color: 'rgba(255,255,255,0.2)' }}>(optional)</span></div>
          <div className="ob-chip-row" style={{ display: 'flex', gap: 8, marginBottom: 28, flexWrap: 'wrap' }}>
            {['Overtrading','No stop losses','FOMO','Revenge trading','Position sizing'].map(s => (
              <button key={s} onClick={() => setWeakness(weakness === s ? '' : s)} style={chipStyle(weakness === s)}>{s}</button>
            ))}
          </div>

          <button
            onClick={handleQuestionnaire}
            disabled={!canContinue}
            style={canContinue ? btnPrimary : btnDisabled}
          >
            CONTINUE
          </button>
        </div>
      </div>
      </>
    )
  }

  // ======== STEP 2: Connect History ========
  if (step === 2) {
    return (
      <>{mobileStyles}
      <div style={pageStyle}>
        {stepBar}
        <div style={{ maxWidth: 700, width: '100%' }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4, marginTop: 0 }}>Let Atlas See Your Trades</h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, marginTop: 0 }}>
            Connect an exchange or wallet so Atlas can analyze your real trading history.
          </p>

          <div className="ob-connect-cards" style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
            {/* Exchange Card */}
            <div style={{ ...cardStyle, flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Exchange API</div>

              <div style={labelStyle}>EXCHANGE</div>
              <div className="ob-chip-row" style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
                {['Binance','Bybit','OKX','Coinbase','Phemex'].map(e => (
                  <button key={e} onClick={() => setExchange(e)} style={chipStyle(exchange === e)}>{e}</button>
                ))}
              </div>

              <div style={labelStyle}>API KEY</div>
              <input
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="Enter API key..."
                style={{ ...inputStyle, marginBottom: 10 }}
              />

              <div style={labelStyle}>SECRET KEY</div>
              <input
                type="password"
                value={secretKey}
                onChange={e => setSecretKey(e.target.value)}
                placeholder="Enter secret key..."
                style={{ ...inputStyle, marginBottom: exchange === 'OKX' ? 10 : 0 }}
              />

              {exchange === 'OKX' && (
                <>
                  <div style={{ ...labelStyle, marginTop: 10 }}>PASSPHRASE</div>
                  <input
                    value={passphrase}
                    onChange={e => setPassphrase(e.target.value)}
                    placeholder="Enter passphrase..."
                    style={inputStyle}
                  />
                </>
              )}

              <div style={{
                marginTop: 14, padding: '10px 12px', borderRadius: 8,
                background: `${A}10`, border: `1px solid ${A}30`,
                fontSize: 12, color: A, lineHeight: 1.5,
              }}>
                Read-only access only. Atlas will never request trade or withdrawal permissions.
              </div>

              <button
                onClick={handleConnectExchange}
                disabled={!exchange || !apiKey || !secretKey || connecting}
                style={{
                  ...(exchange && apiKey && secretKey && !connecting ? btnPrimary : btnDisabled),
                  marginTop: 14,
                }}
              >
                {connecting ? 'CONNECTING...' : 'CONNECT'}
              </button>
            </div>

            {/* Wallet Card */}
            <div style={{ ...cardStyle, flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Wallet Addresses</div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>Add your Phantom, MetaMask, Trust Wallet — as many as you have. Atlas reads the public explorer.</div>

              {/* Added wallets list */}
              {addedWallets.length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  {addedWallets.map((w, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '8px 10px', marginBottom: 4, borderRadius: 6,
                      background: G + '11', border: `1px solid ${G}33`,
                    }}>
                      <div>
                        <span style={{ fontSize: 10, fontWeight: 700, color: G, marginRight: 8,
                          padding: '2px 6px', borderRadius: 4, background: G + '22' }}>{w.chain}</span>
                        <span style={{ fontSize: 11, color: '#e5e7eb', fontFamily: 'monospace' }}>
                          {w.address.slice(0, 6)}...{w.address.slice(-4)}
                        </span>
                      </div>
                      <button onClick={() => setAddedWallets(prev => prev.filter((_, idx) => idx !== i))}
                        style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: 14 }}>x</button>
                    </div>
                  ))}
                </div>
              )}

              <div style={labelStyle}>CHAIN</div>
              <div className="ob-chip-row" style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
                {['Solana','Ethereum','BSC','Polygon','Arbitrum','Base'].map(c => (
                  <button key={c} onClick={() => setChain(c)} style={chipStyle(chain === c)}>{c}</button>
                ))}
              </div>

              <div style={labelStyle}>WALLET ADDRESS</div>
              <input
                value={walletAddress}
                onChange={e => setWalletAddress(e.target.value)}
                placeholder={chain === 'Solana' ? 'Phantom address...' : chain === 'Ethereum' ? '0x... MetaMask / Trust Wallet' : 'Paste wallet address...'}
                style={inputStyle}
              />

              <button
                onClick={handleAddWallet}
                disabled={!chain || !walletAddress || connecting}
                style={{
                  ...(chain && walletAddress && !connecting ? btnPrimary : btnDisabled),
                  marginTop: 10,
                }}
              >
                {connecting ? 'ADDING...' : '+ ADD WALLET'}
              </button>

              {addedWallets.length > 0 && (
                <button
                  onClick={handleAnalyzeWallets}
                  disabled={connecting}
                  style={{
                    ...btnPrimary,
                    marginTop: 10,
                    background: `linear-gradient(135deg, ${B}, ${G})`,
                  }}
                >
                  ANALYZE {addedWallets.length} WALLET{addedWallets.length > 1 ? 'S' : ''}
                </button>
              )}
            </div>
          </div>

          {connectError && (
            <div style={{ fontSize: 13, color: R, textAlign: 'center', marginBottom: 12 }}>{connectError}</div>
          )}

          <div style={{ textAlign: 'center' }}>
            <button
              onClick={handleSkipConnect}
              style={{
                background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)',
                fontSize: 13, cursor: 'pointer', textDecoration: 'underline',
                padding: '8px 16px',
              }}
            >
              Skip — profile me from questionnaire only
            </button>
          </div>
        </div>
      </div>
      </>
    )
  }

  // ======== STEP 3: AI Analysis ========
  if (step === 3) {
    return (
      <>{mobileStyles}
      <div style={{
        ...pageStyle,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
      }}>
        <div style={{ textAlign: 'center', maxWidth: 400 }}>
          {/* Pulsing spinner */}
          <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto 32px' }}>
            <div style={{
              position: 'absolute', inset: 0,
              borderRadius: '50%',
              border: `3px solid ${B}`,
              borderTopColor: 'transparent',
              animation: 'spin-glow 1.2s linear infinite',
            }} />
            <div style={{
              position: 'absolute', inset: -8,
              borderRadius: '50%',
              border: `2px solid ${B}40`,
              animation: 'pulse-ring 2s ease-out infinite',
            }} />
          </div>

          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8, marginTop: 0 }}>Atlas Is Reading You</h1>
          <p style={{ fontSize: 14, color: B, marginBottom: 32, minHeight: 20, marginTop: 0, transition: 'opacity 0.3s' }}>
            {analysisMsg}
          </p>

          {/* Progress bar */}
          <div style={{
            width: '100%', height: 6, background: 'rgba(255,255,255,0.06)',
            borderRadius: 3, overflow: 'hidden',
          }}>
            <div style={{
              width: `${analysisProgress}%`, height: '100%',
              background: `linear-gradient(90deg, ${B}, #00d4ff)`,
              borderRadius: 3, transition: 'width 0.1s linear',
            }} />
          </div>
          <div style={{ marginTop: 12, fontSize: 13, color: 'rgba(255,255,255,0.2)' }}>
            {Math.round(analysisProgress)}%
          </div>
        </div>
      </div>
      </>
    )
  }

  // ======== STEP 4: Name Your AI ========
  if (step === 4) {
    const quickNames = ['Atlas', 'Nova', 'Titan', 'Athena', 'Sage', 'Oracle']
    const canContinue = aiName.trim().length > 0
    return (
      <>{mobileStyles}
      <div style={pageStyle}>
        {stepBar}
        <div style={{ maxWidth: 480, width: '100%', textAlign: 'center' }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4, marginTop: 0 }}>What should your AI be called?</h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, marginTop: 0 }}>
            Give your trading intelligence a name.
          </p>

          <input
            value={aiName}
            onChange={e => setAiName(e.target.value)}
            placeholder="Enter a name..."
            style={{ ...inputStyle, marginBottom: 16, textAlign: 'center', fontSize: 18 }}
          />

          <div className="ob-chip-row" style={{ display: 'flex', gap: 8, marginBottom: 28, justifyContent: 'center', flexWrap: 'wrap' }}>
            {quickNames.map(n => (
              <button key={n} onClick={() => setAiName(n)} style={chipStyle(aiName === n)}>{n}</button>
            ))}
          </div>

          <button
            onClick={() => {
              localStorage.setItem('surgeos_ai_name', aiName.trim())
              setStep(5)
            }}
            disabled={!canContinue}
            style={canContinue ? btnPrimary : btnDisabled}
          >
            CONTINUE
          </button>
        </div>
      </div>
      </>
    )
  }

  // ======== STEP 5: Profile Reveal ========
  if (step === 5) {
    if (!profile) {
      return (
        <>{mobileStyles}
        <div style={{ ...pageStyle, justifyContent: 'center' }}>
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14 }}>Loading your profile...</div>
        </div>
        </>
      )
    }

    const riskScore = profile.riskScore ?? 50
    const riskColor = riskScore < 35 ? G : riskScore < 65 ? A : R
    const styleColors: Record<string, string> = {
      Scalper: '#8b5cf6', 'Day Trader': B, Swing: A, Position: G, Hodler: '#06b6d4', 'Not Sure': 'rgba(255,255,255,0.3)',
    }
    const badgeColor = styleColors[profile.tradingStyle || ''] || B

    return (
      <>{mobileStyles}
      <div style={pageStyle}>
        {stepBar}
        <div style={{ maxWidth: 700, width: '100%' }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4, marginTop: 0 }}>Your Trading DNA</h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, marginTop: 0 }}>
            Here&apos;s what {aiName || 'Atlas'} learned about you.
          </p>

          <div className="ob-profile-cols" style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
            {/* Left Column - The Numbers */}
            <div style={{ ...cardStyle, flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: 'rgba(255,255,255,0.5)' }}>THE NUMBERS</div>

              {/* Trading Style Badge */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 6 }}>Trading Style</div>
                <span style={{
                  display: 'inline-block', padding: '6px 16px', borderRadius: 20,
                  background: `${badgeColor}20`, color: badgeColor, fontWeight: 700, fontSize: 14,
                  border: `1px solid ${badgeColor}40`,
                }}>
                  {profile.tradingStyle || 'Unknown'}
                </span>
              </div>

              {/* Risk Gauge */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 6 }}>Risk Appetite</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ flex: 1, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                    <div style={{
                      width: `${riskScore}%`, height: '100%', borderRadius: 4,
                      background: `linear-gradient(90deg, ${G}, ${A}, ${R})`,
                    }} />
                  </div>
                  <span style={{ fontSize: 13, color: riskColor, fontWeight: 700 }}>
                    {profile.riskAppetite || (riskScore < 35 ? 'Conservative' : riskScore < 65 ? 'Moderate' : 'Aggressive')}
                  </span>
                </div>
              </div>

              {/* Stats */}
              {[
                { label: 'Win Rate', value: profile.winRate != null ? `${profile.winRate}%` : 'N/A', color: (profile.winRate ?? 0) >= 50 ? G : R },
                { label: 'Avg Hold Time', value: profile.avgHoldTime || 'N/A', color: '#fff' },
                { label: 'Profit Factor', value: profile.profitFactor != null ? `${profile.profitFactor}` : 'N/A', color: (profile.profitFactor ?? 0) >= 1 ? G : R },
                { label: 'Trades Analyzed', value: profile.tradesAnalyzed != null ? `${profile.tradesAnalyzed}` : '0', color: '#fff' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>{label}</span>
                  <span style={{ fontSize: 18, fontWeight: 700, color }}>{value}</span>
                </div>
              ))}

              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', marginTop: 8 }}>
                {profile.source || 'Based on questionnaire'}
              </div>
            </div>

            {/* Right Column - Atlas Insights */}
            <div style={{ ...cardStyle, flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: 'rgba(255,255,255,0.5)' }}>ATLAS INSIGHTS</div>

              {/* Strengths */}
              {profile.strengths && profile.strengths.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: G, marginBottom: 8, fontWeight: 600 }}>Strengths</div>
                  {profile.strengths.map((s, i) => (
                    <div key={i} style={{
                      borderLeft: `3px solid ${G}`, paddingLeft: 12, marginBottom: 8,
                      fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5,
                    }}>
                      {s}
                    </div>
                  ))}
                </div>
              )}

              {/* Weaknesses */}
              {profile.weaknesses && profile.weaknesses.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: A, marginBottom: 8, fontWeight: 600 }}>Weaknesses</div>
                  {profile.weaknesses.map((w, i) => (
                    <div key={i} style={{
                      borderLeft: `3px solid ${A}`, paddingLeft: 12, marginBottom: 8,
                      fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5,
                    }}>
                      {w}
                    </div>
                  ))}
                </div>
              )}

              {/* Reality Check */}
              {profile.realityCheck && (
                <div style={{
                  borderLeft: `3px solid ${R}`, paddingLeft: 12,
                  padding: '12px 14px 12px 14px', borderRadius: '0 8px 8px 0',
                  background: `${R}10`, fontSize: 13, color: 'rgba(255,255,255,0.8)', lineHeight: 1.5,
                  borderLeftWidth: 3, borderLeftStyle: 'solid', borderLeftColor: R,
                }}>
                  {profile.realityCheck}
                </div>
              )}
            </div>
          </div>

          {/* Recommended Settings */}
          {autopilotParams && (
            <div style={cardStyle}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, color: 'rgba(255,255,255,0.5)' }}>RECOMMENDED SETTINGS</div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
                {autopilotParams.tokens?.map(t => (
                  <span key={t} style={{
                    padding: '4px 10px', borderRadius: 12, background: `${B}20`,
                    color: B, fontSize: 12, fontWeight: 600,
                  }}>
                    {t}
                  </span>
                ))}
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
                  Risk {autopilotParams.riskPct}%
                </span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
                  Stop {autopilotParams.stopLoss}%
                </span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
                  Target {autopilotParams.takeProfit}%
                </span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
                  Max {autopilotParams.maxPositions} positions
                </span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
                  ${autopilotParams.capitalUsd?.toLocaleString()} capital
                </span>
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>
                Personalized to your trading style with Atlas risk discipline
              </div>
            </div>
          )}

          <button
            onClick={() => setStep(6)}
            style={{ ...btnPrimary, marginTop: 20 }}
          >
            CONTINUE
          </button>
        </div>
      </div>
      </>
    )
  }

  // ======== STEP 6: Launch ========
  return (
    <>{mobileStyles}
    <div style={{
      ...pageStyle,
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
    }}>
      <div style={{ textAlign: 'center', maxWidth: 480 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>&#9889;</div>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8, marginTop: 0 }}>
          {aiName || 'Atlas'} Is Ready
        </h1>
        <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 36, marginTop: 0, lineHeight: 1.6 }}>
          Your personalized AI trading intelligence has been calibrated.
          <br />Launch AutoPilot with your recommended settings or adjust them first.
        </p>

        <button
          onClick={() => handleLaunch('/autopilot')}
          style={{
            ...btnPrimary,
            background: `linear-gradient(135deg, ${B}, ${G})`,
            marginBottom: 12,
            fontSize: 16,
          }}
        >
          ACCEPT &amp; LAUNCH AUTOPILOT
        </button>

        <button
          onClick={() => handleLaunch('/autopilot')}
          style={{
            ...btnPrimary,
            background: 'transparent',
            border: `1px solid ${BD}`,
            color: 'rgba(255,255,255,0.6)',
          }}
        >
          ADJUST SETTINGS FIRST
        </button>
      </div>
    </div>
    </>
  )
}
