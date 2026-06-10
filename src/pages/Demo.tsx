import { useState, useEffect, useRef, useCallback } from 'react'
import { fetchPrices, getCachedPrices, type TokenPrice } from '../lib/prices'
import TrainingCenter from './TrainingCenter'
import Intelligence from './Intelligence'
import CanvasBuilder from './CanvasBuilder'
import AlphaFinder from './AlphaFinder'
import TradingDashboard from './TradingDashboard'
import AssetUniverse from './AssetUniverse'
import AtlasCompanion from '../components/AtlasCompanion'

const B = '#1a8fff'
const G = '#22c55e'
const PURPLE = '#8b5cf6'

/*
 * ATLAS CANVAS
 * ============
 * Not a desktop. Not an app launcher. A living intelligence canvas.
 * Everything emerges from Atlas. Everything returns to Atlas.
 * Applications don't launch — the canvas transforms.
 */

type CanvasMode = 'atlas' | 'trading' | 'training' | 'intelligence' | 'alpha' | 'sandbox' | 'spot' | 'perps' | 'vault'

// Workspace metadata
const WORKSPACES: Record<string, { label: string; color: string; icon: string }> = {
  intelligence: { label: 'Intelligence', color: '#7dd3fc', icon: 'M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5' },
  alpha: { label: 'Alpha', color: '#7dd3fc', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
  sandbox: { label: 'Sandbox', color: '#7dd3fc', icon: 'M4 8h20v14H4z M8 8V5h12v3 M10 14h8 M10 17h5' },
  trading: { label: 'Trading', color: '#7dd3fc', icon: 'M3 17l4-4 4 4 4-8 5 6 M3 3v18h18' },
  training: { label: 'Training', color: '#7dd3fc', icon: 'M14 4l8 4v8l-8 4-8-4V8l8-4z M14 12v8 M6 8l8 4 8-4' },
  spot: { label: 'Spot', color: '#7dd3fc', icon: 'M4 4h20v20H4z M12 16V8 M16 16V12 M20 16V14' },
  perps: { label: 'Perps', color: '#7dd3fc', icon: 'M4 4h20v20H4z M8 18V12 M12 18V8 M16 18V14' },
  vault: { label: 'Vault', color: '#7dd3fc', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
}

export default function Demo() {
  const [mode, setMode] = useState<CanvasMode>('atlas')
  const [transitioning, setTransitioning] = useState(false)
  const [input, setInput] = useState('')
  const [chatLog, setChatLog] = useState<{ role: 'atlas' | 'user'; text: string }[]>([])
  const [isTyping, setIsTyping] = useState(false)
  const [introText, setIntroText] = useState('')
  const [introDone, setIntroDone] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(() => localStorage.getItem('atlas_voice') !== 'off')
  const [livePrices, setLivePrices] = useState<TokenPrice[]>(getCachedPrices())
  const [walletModal, setWalletModal] = useState(false)
  const [connectedWallet, setConnectedWallet] = useState<{ address: string; type: string } | null>(null)

  const connectMetaMask = async () => {
    try {
      const eth = (window as any).ethereum
      if (!eth || !eth.isMetaMask) {
        window.open('https://metamask.io/download/', '_blank')
        return
      }
      const accounts = await eth.request({ method: 'eth_requestAccounts' })
      if (accounts[0]) { setConnectedWallet({ address: accounts[0], type: 'MetaMask' }); setWalletModal(false) }
    } catch (e: any) {
      if (e.code === 4001) { /* user rejected */ }
      else console.error(e)
    }
  }

  const connectPhantom = async () => {
    try {
      const sol = (window as any).solana
      if (!sol?.isPhantom) {
        window.open('https://phantom.app/', '_blank')
        return
      }
      const resp = await sol.connect()
      setConnectedWallet({ address: resp.publicKey.toString(), type: 'Phantom' }); setWalletModal(false)
    } catch (e) { console.error(e) }
  }

  const connectTrust = async () => {
    try {
      const eth = (window as any).ethereum
      if (!eth?.isTrust && !eth?.isTrustWallet) {
        window.open('https://trustwallet.com/download', '_blank')
        return
      }
      const accounts = await eth.request({ method: 'eth_requestAccounts' })
      if (accounts[0]) { setConnectedWallet({ address: accounts[0], type: 'Trust Wallet' }); setWalletModal(false) }
    } catch (e) { console.error(e) }
  }

  const disconnectWallet = () => { setConnectedWallet(null) }
  const shortAddr = (a: string) => a.length > 10 ? `${a.slice(0, 6)}...${a.slice(-4)}` : a
  const inputRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)
  const userName = 'Farida'

  // Prices
  useEffect(() => {
    fetchPrices().then(setLivePrices)
    const iv = setInterval(() => fetchPrices().then(setLivePrices), 30000)
    return () => clearInterval(iv)
  }, [])

  // Intro typing
  useEffect(() => {
    const hour = new Date().getHours()
    const g = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
    const intro = `${g} ${userName}.\n\nI've been watching the markets. Three things on my radar.\n\nTell me what you need — type or speak.`
    let i = 0
    const iv = setInterval(() => { i++; setIntroText(intro.slice(0, i)); if (i >= intro.length) { clearInterval(iv); setIntroDone(true); speak(intro); } }, 16)
    return () => clearInterval(iv)
  }, [])

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [chatLog])

  // Voice
  const speak = useCallback((text: string) => {
    if (!voiceEnabled || !window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.rate = 0.92; u.pitch = 1.25; u.volume = 1.0
    const voices = window.speechSynthesis.getVoices()
    const femaleNames = ['Google UK English Female', 'Google US English Female', 'Microsoft Zira', 'Microsoft Jenny', 'Microsoft Aria', 'Samantha', 'Karen', 'Moira', 'Tessa', 'Victoria', 'Fiona', 'Ava', 'Allison', 'Female', 'Zira', 'Jenny', 'Aria']
    const maleBlock = ['Male', 'David', 'James', 'Mark', 'Daniel', 'George', 'Fred', 'Alex', 'Tom', 'Microsoft David', 'Microsoft Mark', 'Google UK English Male', 'Google US English Male']
    let pref = null as SpeechSynthesisVoice | null
    for (const name of femaleNames) { const v = voices.find(v => v.name.includes(name)); if (v) { pref = v; break } }
    if (!pref) { pref = voices.find(v => v.lang.startsWith('en') && !maleBlock.some(m => v.name.includes(m))) || null }
    if (!pref) return // No female voice — don't speak
    u.voice = pref
    u.onstart = () => setSpeaking(true)
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(u)
  }, [voiceEnabled])

  useEffect(() => { window.speechSynthesis?.getVoices() }, [])

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    const r = new SR(); r.continuous = false; r.interimResults = false; r.lang = navigator.language || 'en-US'
    r.onresult = (e: any) => { const t = e.results[0][0].transcript; setInput(t); setListening(false); setTimeout(() => sendMessage(t), 200) }
    r.onerror = () => setListening(false); r.onend = () => setListening(false)
    r.start(); setListening(true); recognitionRef.current = r
  }

  // Canvas transition
  const transitionTo = useCallback((newMode: CanvasMode) => {
    if (newMode === mode || transitioning) return
    setTransitioning(true)
    setTimeout(() => { setMode(newMode); setTimeout(() => setTransitioning(false), 400) }, 400)
  }, [mode, transitioning])

  // Message handler
  const sendMessage = async (text?: string) => {
    const msg = (text || input).trim()
    if (!msg) return
    setChatLog(p => [...p, { role: 'user', text: msg }])
    setInput('')
    setIsTyping(true)

    const m = msg.toLowerCase()
    let reply = ''

    // Canvas mode commands
    if (m.includes('trade') || m.includes('perp') || m.includes('perpetual') || m.includes('futures') || m.includes('long') || m.includes('short')) {
      reply = 'Loading Trading Workspace.'
      setTimeout(() => transitionTo('perps'), 800)
    } else if (m.includes('spot')) {
      reply = 'Loading Spot Trading.'
      setTimeout(() => transitionTo('spot'), 800)
    } else if (m.includes('train') || m.includes('study') || m.includes('learn')) {
      reply = 'Opening Training Center.'
      setTimeout(() => transitionTo('training'), 800)
    } else if (m.includes('intelligence') || m.includes('strategy') || m.includes('builder')) {
      reply = 'Opening Intelligence Builder.'
      setTimeout(() => transitionTo('intelligence'), 800)
    } else if (m.includes('wallet') || m.includes('send') || m.includes('receive')) {
      reply = 'Opening Builder.'
      setTimeout(() => transitionTo('intelligence'), 800)
    } else if (m.includes('portfolio') || m.includes('pnl') || m.includes('balance') || m.includes('sandbox')) {
      reply = 'Opening Sandbox.'
      setTimeout(() => transitionTo('intelligence'), 800)
    } else if (m.includes('close') || m.includes('back') || m.includes('home') || m.includes('atlas')) {
      reply = 'Returning to Atlas.'
      setTimeout(() => transitionTo('atlas'), 800)
    } else if (m.includes('clear') || m.includes('reset')) {
      setChatLog([]); setIsTyping(false); return
    }
    // Board of advisors
    else if (m.includes('should i buy') || m.includes('should i sell') || m.includes('board') || m.includes('advisor')) {
      const token = m.includes('btc') || m.includes('bitcoin') ? 'BTC' : m.includes('eth') ? 'ETH' : m.includes('sol') ? 'SOL' : 'BTC'
      reply = `Running the Board of Advisors on ${token}...\n\n🛡 RISK MANAGER: "Proceed with caution. Max 3% of portfolio. Stop at -3%."\n\n🌍 MACRO: "Macro is supportive. Dollar weakening. But FOMC in 12 days — reduce leverage."\n\n📈 MOMENTUM: "Trend is up. RSI 62. Volume declining though — wait for confirmation."\n\n🔄 CONTRARIAN: "Sentiment is getting frothy. Last 3 times at this level, 8-12% correction followed."\n\n🐋 WHALE: "Exchange outflows strong. Smart money accumulating. But 3K BTC deposited to Binance yesterday."\n\n⚖️ VOTE: 1 buy · 3 wait · 1 mixed\n\n📋 FINAL: Wait. Enter 50% now with tight stop. Reserve 50% for confirmation or dip.`
    }
    // Market analysis
    else if (m.includes('market') || m.includes('btc') || m.includes('bitcoin') || m.includes('price')) {
      reply = `BTC at $107,842. Bull high-vol regime. Support $105.2K (21 EMA), resistance $109.5K. RSI 62 — healthy. Volume declining 8 days — watch for breakout. Smart money accumulating. My conviction: 72% for upside within 48 hours.`
    } else if (m.includes('eth')) {
      reply = `ETH at $2,583. Underperforming BTC — ETH/BTC ratio at 0.024, yearly low. But whale wallets added 145K ETH this week. Contrarian buy zone. Entry $2,550, stop $2,380, target $2,900. Size: 2% max.`
    } else if (m.includes('sol')) {
      reply = `SOL at $187.40. Strongest chart in the market. Bull flag on 4H. DEX volume $4.2B — institutional level. Entry $182-185 on pullback, stop $172, targets $198 and $215. High conviction.`
    }
    // Psychology
    else if (m.includes('fomo') || m.includes('scared') || m.includes('panic') || m.includes('revenge') || m.includes('emotion')) {
      reply = `I can sense the emotion in your message, ${userName}. Let me be real — your data shows you lose 3.2x more when you trade emotionally vs waiting for your setup. Take a breath. The market will give you another entry. It always does. Step away for 30 minutes and come back with a clear mind.`
    }
    // Risk
    else if (m.includes('risk')) {
      reply = `Risk Report:\n• 3 open positions — BTC long, SOL long, ETH hedge\n• Total exposure: 42%\n• Max drawdown this week: -4.2%\n• All stops active\n• Correlation risk: BTC/SOL at 0.78 — double exposed\n• Recommendation: reduce SOL by 30% or add a decorrelated asset`
    }
    // Greetings
    else if (/^(hello|hi|hey|gm|yo|sup)/i.test(m)) {
      reply = `Hey ${userName}. Markets are moving — BTC testing resistance at 108K. Two setups forming that match your style. Want the rundown?`
    }
    // Who are you
    else if (m.includes('who are you') || m.includes('what can you')) {
      reply = `I'm Atlas, your personal trading intelligence. I have 7 departments working for you: Research, Risk, Psychology, Trading, Macro, Memory, and Coaching. I learn from every interaction. Just talk to me — I can analyze markets, manage risk, build strategies, or coach you. What do you need?`
    }
    // Fallback
    else {
      try {
        const res = await fetch('/api/ai/copilot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: msg }) })
        if (res.ok) { const d = await res.json(); reply = d.response }
        else reply = `Tell me what you need, ${userName}. I can show you markets, analyze your portfolio, open trading, or just talk strategy.`
      } catch { reply = `Tell me what you need, ${userName}. I can show you markets, analyze your portfolio, open trading, or just talk strategy.` }
    }

    await new Promise(r => setTimeout(r, 300 + Math.random() * 300))
    setChatLog(p => [...p, { role: 'atlas', text: reply }])
    setIsTyping(false)
    speak(reply)
  }

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  // Workspace content
  const renderWorkspace = () => {
    switch (mode) {
      case 'training': return <TrainingCenter />
      case 'intelligence': return <Intelligence />
      case 'alpha': return <AlphaFinder />
      case 'trading': return <AssetUniverse />
      case 'sandbox': return <iframe src="/aitrade/strategies" style={{ width: '100%', height: '100%', border: 'none' }} title="Sandbox" />
      case 'perps': return <iframe src="/perps/" style={{ width: '100%', height: '100%', border: 'none' }} />
      case 'vault': return <iframe src="https://demo.surgechain.io" style={{ width: '100%', height: '100%', border: 'none' }} title="Vault" />
      case 'spot': return <iframe src="/spottrade/" style={{ width: '100%', height: '100%', border: 'none' }} />
      default: return null
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#000', overflow: 'hidden', fontFamily: "'Inter', sans-serif" }}>

      {/* Animations */}
      <style>{`
        @keyframes orb-drift { 0% { transform: translate(0,0); } 25% { transform: translate(6px,-8px); } 50% { transform: translate(-4px,-14px); } 75% { transform: translate(8px,-6px); } 100% { transform: translate(0,0); } }
        @keyframes orb-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }
        @keyframes orb-speak { 0% { transform: scale(1); } 15% { transform: scale(1.14); } 30% { transform: scale(0.96); } 45% { transform: scale(1.1); } 60% { transform: scale(0.97); } 75% { transform: scale(1.06); } 100% { transform: scale(1); } }
        @keyframes ring-expand { 0%,100% { transform: scale(1); opacity: 0.15; } 50% { transform: scale(1.6); opacity: 0; } }
        @keyframes ring-expand2 { 0%,100% { transform: scale(1); opacity: 0.08; } 50% { transform: scale(2.2); opacity: 0; } }
        @keyframes canvas-in { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
        @keyframes canvas-out { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.96); } }
        @keyframes fade-up { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes pulse-dot { 0%,100% { opacity: 0.3; } 50% { opacity: 1; } }
        @keyframes ticker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        @keyframes mic-pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); } 50% { box-shadow: 0 0 0 10px rgba(239,68,68,0); } }
        @keyframes grid-appear { from { opacity: 0; } to { opacity: 1; } }
      `}</style>

      {/* Subtle grid — always present */}
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: mode === 'atlas' ? 0.3 : 0.5 }}>
        <defs><pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(26,143,255,0.015)" strokeWidth="1"/></pattern></defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* Top bar — icon dock only */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 }}>
        {/* Icon dock */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: isMobile ? 4 : 8,
          padding: isMobile ? '6px 8px' : '8px 12px', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255,255,255,0.04)', position: 'relative',
        }}>
          {Object.entries(WORKSPACES).map(([id, ws]) => {
            const active = mode === id
            const IC = '#7dd3fc' // baby blue / cyan AI color
            return (
              <button
                key={id}
                onClick={() => transitionTo(id as CanvasMode)}
                title={ws.label}
                style={{
                  width: isMobile ? 44 : 52, height: isMobile ? 44 : 52, borderRadius: 14,
                  background: active ? 'rgba(125,211,252,0.1)' : 'transparent',
                  border: active ? '1px solid rgba(125,211,252,0.2)' : '1px solid transparent',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3,
                  cursor: 'pointer', transition: 'all .15s', position: 'relative', flexShrink: 0,
                }}
                onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'rgba(125,211,252,0.06)'; e.currentTarget.style.border = '1px solid rgba(125,211,252,0.1)' }; e.currentTarget.style.transform = 'translateY(-3px) scale(1.1)' }}
                onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.border = '1px solid transparent' }; e.currentTarget.style.transform = 'none' }}
              >
                <svg width={isMobile ? "20" : "24"} height={isMobile ? "20" : "24"} viewBox="0 0 24 24" fill="none" stroke={active ? '#fff' : IC} strokeWidth="1.4" opacity={active ? 1 : 0.6} strokeLinecap="round" strokeLinejoin="round"><path d={ws.icon}/></svg>
                {!isMobile && <span style={{ fontSize: 8, color: active ? 'rgba(255,255,255,0.6)' : 'rgba(125,211,252,0.3)', letterSpacing: 0.3, lineHeight: 1 }}>{ws.label}</span>}
                {active && <div style={{ position: 'absolute', bottom: isMobile ? 4 : 2, width: 5, height: 5, borderRadius: '50%', background: IC, boxShadow: `0 0 6px ${IC}` }} />}
              </button>
            )
          })}
          {/* Atlas home button */}
          {mode !== 'atlas' && (
            <button
              onClick={() => transitionTo('atlas')}
              title="Return to Atlas"
              style={{
                width: isMobile ? 44 : 52, height: isMobile ? 44 : 52, borderRadius: 14,
                background: 'rgba(26,143,255,0.06)', border: '1px solid rgba(26,143,255,0.15)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3,
                cursor: 'pointer', marginLeft: 4, flexShrink: 0,
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(26,143,255,0.12)'; e.currentTarget.style.transform = 'translateY(-3px) scale(1.1)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(26,143,255,0.06)'; e.currentTarget.style.transform = 'none' }}
            >
              <div style={{ width: 18, height: 18, borderRadius: '50%', background: `radial-gradient(circle, ${B}, rgba(26,143,255,0.2))`, boxShadow: `0 0 8px ${B}40` }} />
              {!isMobile && <span style={{ fontSize: 8, color: 'rgba(26,143,255,0.4)', letterSpacing: 0.3, lineHeight: 1 }}>Atlas</span>}
            </button>
          )}
          {/* Connect Wallet button — absolute right */}
          {connectedWallet ? (
            <button onClick={disconnectWallet} style={{
              position: 'absolute', right: isMobile ? 8 : 14, top: '50%', transform: 'translateY(-50%)',
              display: 'flex', alignItems: 'center', gap: 6,
              padding: isMobile ? '6px 10px' : '8px 14px', borderRadius: 10,
              border: '1px solid rgba(34,197,94,0.3)', background: 'rgba(34,197,94,0.08)',
              color: '#22c55e', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 6px #22c55e' }} />
              {shortAddr(connectedWallet.address)}
            </button>
          ) : (
            <button onClick={() => setWalletModal(true)} style={{
              position: 'absolute', right: isMobile ? 8 : 14, top: '50%', transform: 'translateY(-50%)',
              display: 'flex', alignItems: 'center', gap: 6,
              padding: isMobile ? '6px 10px' : '8px 16px', borderRadius: 10,
              border: '1px solid rgba(34,197,94,0.25)', background: 'rgba(34,197,94,0.06)',
              color: '#22c55e', fontSize: isMobile ? 10 : 12, fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(34,197,94,0.12)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(34,197,94,0.06)' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h18v14H4z M2 10h22 M18 14.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z"/></svg>
              {!isMobile && 'Connect Wallet'}
            </button>
          )}
        </div>
      </div>

      {/* ═══ ATLAS HOME — the intelligence canvas ═══ */}
      {mode === 'atlas' && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          animation: transitioning ? 'canvas-out 0.4s ease forwards' : 'canvas-in 0.5s ease',
          paddingTop: 70,
        }}>

          {/* Home — clean, orb is the interface */}
          <div style={{ textAlign: 'center', animation: 'fade-up 0.8s ease 0.2s both' }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: G, animation: 'pulse-dot 2s infinite' }} />
              Watching markets · 7 departments active
            </div>
          </div>

        </div>
      )}

      {/* ═══ WORKSPACE MODE — the canvas transforms ═══ */}
      {mode !== 'atlas' && (
        <div style={{
          position: 'absolute', inset: 0, paddingTop: 70,
          animation: transitioning ? 'canvas-out 0.4s ease forwards' : 'canvas-in 0.5s ease',
          display: 'flex', flexDirection: 'column',
        }}>
          {/* Workspace content — fills the canvas, icon dock at top handles navigation */}
          <div style={{ flex: 1, overflow: 'auto' }}>
            {renderWorkspace()}
          </div>
        </div>
      )}

      {/* ═══ WALLET CONNECT MODAL ═══ */}
      {walletModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => setWalletModal(false)}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }} />
          <div onClick={e => e.stopPropagation()} style={{
            position: 'relative', width: 380, background: '#0c1220', border: '1px solid #2a3344',
            borderRadius: 20, padding: 28, boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>Connect Wallet</div>
              <button onClick={() => setWalletModal(false)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', fontSize: 20, cursor: 'pointer' }}>×</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(() => {
                const eth = typeof window !== 'undefined' ? (window as any).ethereum : null
                const sol = typeof window !== 'undefined' ? (window as any).solana : null
                const hasMetaMask = !!(eth?.isMetaMask)
                const hasPhantom = !!(sol?.isPhantom)
                const hasTrust = !!(eth?.isTrust || eth?.isTrustWallet)

                const wallets = [
                  { name: 'MetaMask', sub: 'EVM · Ethereum, Base, BSC', icon: '🦊', color: '#f59e0b', detected: hasMetaMask, onClick: connectMetaMask },
                  { name: 'Phantom', sub: 'Solana · SPL Tokens', icon: '👻', color: '#8b5cf6', detected: hasPhantom, onClick: connectPhantom },
                  { name: 'Trust Wallet', sub: 'Multi-chain', icon: '🛡', color: '#3b82f6', detected: hasTrust, onClick: connectTrust },
                  { name: 'WalletConnect', sub: 'Scan QR · 300+ wallets', icon: '🔗', color: '#7dd3fc', detected: true, onClick: () => alert('WalletConnect QR coming soon') },
                ]

                return wallets.map(w => (
                  <button key={w.name} onClick={w.onClick} style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', borderRadius: 14,
                    border: `1px solid #2a3344`, background: '#0f1620', cursor: 'pointer',
                    transition: 'all 0.15s', width: '100%',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = `${w.color}40`; e.currentTarget.style.background = `${w.color}08` }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#2a3344'; e.currentTarget.style.background = '#0f1620' }}
                  >
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: `${w.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{w.icon}</div>
                    <div style={{ textAlign: 'left', flex: 1 }}>
                      <div style={{ fontSize: 15, fontWeight: 600, color: '#fff' }}>{w.name}</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>{w.sub}</div>
                    </div>
                    <div style={{
                      fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 6,
                      background: w.detected ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.04)',
                      color: w.detected ? '#22c55e' : 'rgba(255,255,255,0.2)',
                    }}>
                      {w.detected ? 'Detected' : 'Install'}
                    </div>
                  </button>
                ))
              })()}
            </div>

            <div style={{ marginTop: 20, textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.15)' }}>
              Non-custodial · Your keys, your funds
            </div>
          </div>
        </div>
      )}

      {/* ═══ ATLAS COMPANION — Global floating orb, everywhere ═══ */}
      <AtlasCompanion
        currentWorkspace={mode}
        onCommand={(cmd) => transitionTo(cmd as CanvasMode)}
        transitioning={transitioning}
      />
    </div>
  )
}
