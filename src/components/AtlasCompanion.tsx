import { useState, useRef, useEffect, useCallback } from 'react'

const B = '#1a8fff'
const G = '#22c55e'

/*
 * ATLAS COMPANION — Global Floating Intelligence
 * Mounted at app shell level. Lives above everything.
 * Draggable orb → expands to chat → context-aware coaching
 * Never disappears. Persists across route changes.
 */

interface Props {
  currentWorkspace: string
  onCommand: (cmd: string) => void
  transitioning?: boolean
}

export default function AtlasCompanion({ currentWorkspace, onCommand, transitioning }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<{ role: 'atlas' | 'user'; text: string }[]>([])
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [micOn, setMicOn] = useState(() => localStorage.getItem('atlas_mic') !== 'off')
  const [atlasState, setAtlasState] = useState<'idle' | 'centered' | 'leading' | 'alert' | 'thinking'>('idle')
  const [glowIntensity, setGlowIntensity] = useState(1)
  const [pos, setPos] = useState(() => {
    const saved = localStorage.getItem('atlas_orb_pos')
    return saved ? JSON.parse(saved) : { x: window.innerWidth - 130, y: window.innerHeight - 200 }
  })
  const [dragging, setDragging] = useState(false)
  const [centered, setCentered] = useState(false)
  const savedPos = useRef({ x: 0, y: 0 })
  const dragOffset = useRef({ x: 0, y: 0 })
  const chatEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)
  const prevWorkspace = useRef(currentWorkspace)
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  const cx = window.innerWidth / 2 - (isMobile ? 40 : 50)
  const cy = window.innerHeight / 2 - (isMobile ? 40 : 50)
  const cornerX = window.innerWidth - 130
  const cornerY = window.innerHeight - 200

  // Center orb via voice command
  const moveToCenter = () => {
    if (!centered) {
      savedPos.current = { ...pos }
      setCentered(true)
      setAtlasState('centered')
      setGlowIntensity(2)
      setPos({ x: cx, y: cy })
    }
  }

  const moveToCorner = () => {
    setCentered(false)
    setAtlasState('idle')
    setGlowIntensity(1)
    setPos(savedPos.current.x ? savedPos.current : { x: cornerX, y: cornerY })
  }

  // WORKSPACE TRANSITION — Atlas leads the way
  useEffect(() => {
    if (currentWorkspace !== prevWorkspace.current) {
      prevWorkspace.current = currentWorkspace
      if (currentWorkspace === 'atlas') {
        // Going home — Atlas returns to corner
        setAtlasState('idle')
        setGlowIntensity(1)
        return
      }
      // Opening a workspace — Atlas flies to center first, then workspace opens behind
      savedPos.current = { ...pos }
      setAtlasState('leading')
      setGlowIntensity(3)
      setPos({ x: cx, y: cy })
      // After 1 second at center, move to top-right corner of workspace
      setTimeout(() => {
        setAtlasState('idle')
        setGlowIntensity(1)
        setPos({ x: cornerX, y: cornerY })
        setCentered(false)
      }, 1200)
    }
  }, [currentWorkspace])

  // THINKING STATE — when Atlas is processing
  useEffect(() => {
    if (speaking) setAtlasState('centered')
    else if (listening) setAtlasState('centered')
  }, [speaking, listening])

  // SLEEP STATE — dim after midnight
  useEffect(() => {
    const checkTime = () => {
      const hour = new Date().getHours()
      if (hour >= 0 && hour < 6) setGlowIntensity(0.4)
    }
    checkTime()
    const iv = setInterval(checkTime, 60000)
    return () => clearInterval(iv)
  }, [])

  // Save position
  useEffect(() => { localStorage.setItem('atlas_orb_pos', JSON.stringify(pos)) }, [pos])
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  // Context-aware greeting when workspace changes
  useEffect(() => {
    if (minimized) return
    const greetings: Record<string, string[]> = {
      atlas: [],
      intelligence: [
        'Market sentiment is shifting. I see capital rotating into AI tokens.',
        'BTC dominance rising. Alts may underperform short term.',
        'Fear & Greed at 62. Getting greedy — watch your position sizes.',
        'Three whale wallets just moved BTC off exchanges. Accumulation signal.',
      ],
      alpha: [
        'I found 3 wallets outperforming the market this week.',
        'Smart money is loading SOL ecosystem tokens. Want me to scan?',
        'A wallet with 78% historical accuracy just bought. Worth watching.',
      ],
      sandbox: [
        'Strategy Builder ready. Your breakout strategy has the highest backtest Sharpe.',
        'I noticed your last strategy had no stop loss. Want me to add one?',
        'Tip: add a volume confirmation node — it filters 70% of fake breakouts.',
      ],
      trading: [
        'Asset Universe loaded. You have 30 tokens enabled.',
        'SOL and AVAX showing the strongest setups in your enabled list.',
        'Reminder: your meme coin exposure limit is set to 5%.',
      ],
      training: [
        'Training Center ready. Your weakest skill is exit management — 24%.',
        'Phase 4 shows the most improvement. Keep focusing on stop loss placement.',
        'You have 465 training pairs generated. Almost ready for a fine-tune.',
      ],
      spot: [
        'Spot trading active. BTC volume 18% above 30-day average.',
        'ETH/BTC ratio at yearly low. Contrarian buy zone for ETH.',
        'Watch the $62K level on BTC — heavy resistance there.',
      ],
      perps: [
        'Funding rates elevated on SOL at 0.045%. Careful with longs.',
        'Open interest up 22% this week. Leverage is building.',
        'BTC perps funding neutral at 0.012%. Healthier than last week.',
      ],
      vault: [
        'Vault connected. Non-custodial. Your keys, your funds.',
        'Portfolio up 2.6% this week. SOL is your best performer.',
        'Tip: keep 25-30% in stablecoins as dry powder.',
      ],
    }
    const msgs = greetings[currentWorkspace] || []
    const greeting = msgs.length > 0 ? msgs[Math.floor(Math.random() * msgs.length)] : ''
    if (greeting) {
      setMessages(prev => [...prev, { role: 'atlas', text: greeting }])
    }
  }, [currentWorkspace])

  // Drag handlers
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (expanded) return
    setDragging(true)
    dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }
    e.preventDefault()
  }, [pos, expanded])

  useEffect(() => {
    if (!dragging) return
    const onMove = (e: MouseEvent) => {
      setPos({
        x: Math.max(0, Math.min(window.innerWidth - 60, e.clientX - dragOffset.current.x)),
        y: Math.max(0, Math.min(window.innerHeight - 60, e.clientY - dragOffset.current.y)),
      })
    }
    const onUp = () => setDragging(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [dragging])

  // Touch drag for mobile
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (expanded) return
    const t = e.touches[0]
    dragOffset.current = { x: t.clientX - pos.x, y: t.clientY - pos.y }
    setDragging(true)
  }, [pos, expanded])

  useEffect(() => {
    if (!dragging) return
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0]
      setPos({
        x: Math.max(0, Math.min(window.innerWidth - 60, t.clientX - dragOffset.current.x)),
        y: Math.max(0, Math.min(window.innerHeight - 60, t.clientY - dragOffset.current.y)),
      })
    }
    const onUp = () => setDragging(false)
    window.addEventListener('touchmove', onMove)
    window.addEventListener('touchend', onUp)
    return () => { window.removeEventListener('touchmove', onMove); window.removeEventListener('touchend', onUp) }
  }, [dragging])

  // ─── LANGUAGE ATLAS ───
  const [detectedLang, setDetectedLang] = useState('en')

  // Detect language from text using character patterns
  const detectLanguage = (text: string): string => {
    if (/[\u4e00-\u9fff]/.test(text)) return 'zh'        // Chinese
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(text)) return 'ja'  // Japanese
    if (/[\uac00-\ud7af]/.test(text)) return 'ko'        // Korean
    if (/[\u0600-\u06ff]/.test(text)) return 'ar'        // Arabic
    if (/[\u0900-\u097f]/.test(text)) return 'hi'        // Hindi
    if (/[\u0e00-\u0e7f]/.test(text)) return 'th'        // Thai
    if (/[\u0400-\u04ff]/.test(text)) return 'ru'        // Russian
    // Latin-script language detection by common words
    const t = text.toLowerCase()
    if (/\b(el|la|los|las|es|está|como|que|por|para|con|una|pero)\b/.test(t)) return 'es'
    if (/\b(le|la|les|des|est|sont|avec|pour|dans|une|mais|qui)\b/.test(t)) return 'fr'
    if (/\b(der|die|das|ist|und|ein|eine|nicht|auf|mit|dem|den)\b/.test(t)) return 'de'
    if (/\b(il|la|di|che|è|un|una|per|con|non|sono|del)\b/.test(t)) return 'it'
    if (/\b(o|a|os|as|de|do|da|em|um|uma|que|não|com|para)\b/.test(t)) return 'pt'
    if (/\b(dan|yang|di|ini|itu|dengan|untuk|dari|ke|pada|adalah)\b/.test(t)) return 'id'
    if (/\b(ve|bir|bu|da|de|ile|için|olan|var|çok|ben|sen)\b/.test(t)) return 'tr'
    if (/\b(en|het|de|van|een|is|dat|op|voor|met|zijn|niet)\b/.test(t)) return 'nl'
    return 'en'
  }

  const LANG_NAMES: Record<string, string> = {
    en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian',
    pt: 'Portuguese', zh: 'Chinese', ja: 'Japanese', ko: 'Korean', ar: 'Arabic',
    hi: 'Hindi', th: 'Thai', ru: 'Russian', id: 'Indonesian', tr: 'Turkish', nl: 'Dutch',
  }

  // Get language instruction for AI prompt
  const getLangInstruction = (lang: string): string => {
    if (lang === 'en') return ''
    return `The user is speaking ${LANG_NAMES[lang] || lang}. Respond in ${LANG_NAMES[lang] || lang}. `
  }

  // Voice — multilingual recognition
  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    const r = new SR()
    r.continuous = false
    r.interimResults = false
    // Use browser language or detected language for recognition
    r.lang = detectedLang === 'en' ? (navigator.language || 'en-US') : detectedLang
    r.onresult = (e: any) => {
      const t = e.results[0][0].transcript
      const lang = detectLanguage(t)
      setDetectedLang(lang)
      setInput(t)
      setListening(false)
      setTimeout(() => sendMessage(t), 200)
    }
    r.onerror = () => setListening(false)
    r.onend = () => setListening(false)
    r.start(); setListening(true); recognitionRef.current = r
  }

  // Speak — multilingual TTS with matching voice
  const speak = (text: string) => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.rate = 1.0; u.pitch = 0.9; u.volume = 0.8
    // Find a voice matching the detected language
    const voices = window.speechSynthesis.getVoices()
    const langVoice = voices.find(v => v.lang.startsWith(detectedLang))
      || voices.find(v => v.lang.startsWith('en'))
    if (langVoice) u.voice = langVoice
    u.lang = detectedLang
    u.onstart = () => setSpeaking(true)
    u.onend = () => setSpeaking(false)
    window.speechSynthesis.speak(u)
  }

  // Preload voices
  useEffect(() => { window.speechSynthesis?.getVoices() }, [])

  // Message handling with workspace commands + language awareness
  const sendMessage = async (text?: string) => {
    const msg = (text || input).trim()
    if (!msg) return

    // Detect language from typed/spoken input
    const lang = detectLanguage(msg)
    if (lang !== detectedLang) setDetectedLang(lang)
    setMessages(p => [...p, { role: 'user', text: msg }])
    setInput('')

    const m = msg.toLowerCase()
    let reply = ''

    // Atlas center command — fuzzy matching on keywords
    const hasCenterWord = m.includes('center') || m.includes('centre') || m.includes('middle') || m.includes('come here') || m.includes('come to me') || m.includes('over here') || m.includes('move here')
    const hasAtlasWord = m.includes('atlas') || m.includes('hey') || m.includes('yo')
    const hasWakeWord = m.includes('wake') || m.includes('attention') || m.includes('listen') || m.includes('front')
    const isCenterCommand = hasCenterWord || (hasAtlasWord && (hasCenterWord || hasWakeWord)) || m === 'atlas' || m === 'hey atlas' || m === 'come here'
    if (isCenterCommand) {
      moveToCenter()
      reply = "I'm here. What do you need?"
      setTimeout(() => { setMessages(p => [...p, { role: 'atlas', text: reply }]); speak(reply) }, 300)
      return
    }

    // Atlas dismiss — send back to corner
    const dismissCommands = ['go back', 'atlas go back', 'dismiss', 'atlas dismiss', 'go away', 'atlas go away', 'return', 'atlas return', 'nevermind', 'never mind', 'go to corner', 'atlas go to corner']
    if (dismissCommands.some(cmd => m === cmd || m.includes(cmd))) {
      moveToCorner()
      reply = "I'll be right here if you need me."
      setTimeout(() => { setMessages(p => [...p, { role: 'atlas', text: reply }]); speak(reply) }, 300)
      return
    }

    // Workspace commands
    if (m.includes('open perp') || m.includes('show perp')) { onCommand('perps'); reply = 'Opening Perpetual Trading.' }
    else if (m.includes('open spot')) { onCommand('spot'); reply = 'Opening Spot Trading.' }
    else if (m.includes('open intel') || m.includes('show intel') || m.includes('heatmap')) { onCommand('intelligence'); reply = 'Opening Intelligence Center.' }
    else if (m.includes('open alpha') || m.includes('find alpha')) { onCommand('alpha'); reply = 'Opening Alpha Finder.' }
    else if (m.includes('open train') || m.includes('train atlas')) { onCommand('training'); reply = 'Opening Training Center.' }
    else if (m.includes('open sandbox') || m.includes('strategy builder')) { onCommand('sandbox'); reply = 'Opening Strategy Builder.' }
    else if (m.includes('open trad') || m.includes('asset universe')) { onCommand('trading'); reply = 'Opening Asset Universe.' }
    else if (m.includes('open vault') || m.includes('wallet')) { onCommand('vault'); reply = 'Opening Vault.' }
    else if (m.includes('go home') || m.includes('close') || m.includes('back')) { onCommand('atlas'); reply = 'Returning home.' }
    // Context-aware responses
    else if (m.includes('risk')) { reply = 'Current risk: 3 open positions. Total exposure 42%. BTC/SOL correlation at 0.78 — consider reducing one. Max drawdown this week: -4.2%. All stops active.' }
    else if (m.includes('what should i') || m.includes('recommend') || m.includes('idea')) { reply = 'Based on current regime (bull high-vol): SOL has the cleanest setup. Entry $182-185 on pullback, stop $172, target $215. Risk/reward 2.8:1. Keep position size under 5%.' }
    else if (m.includes('how am i') || m.includes('performance') || m.includes('pnl')) { reply = 'This week: +$3,241 (+4.8%). Win rate: 62% across 18 trades. Your best performer: SOL +12.3%. Weakness: you\'re exiting winners too early. Average exit at +3.2% when the move continued to +8.1%.' }
    else if (m.includes('btc') || m.includes('bitcoin')) { reply = 'BTC at $61,813. Bull regime intact. Support at $59,500 (21 EMA). Resistance at $63,200. RSI 58 — healthy. Volume declining 5 days — watch for breakout or breakdown. Smart money accumulating.' }
    else if (m.includes('hello') || m.includes('hi') || m.includes('hey')) { reply = 'Hey. I\'m watching the markets. What do you need?' }
    else {
      try {
        const langPrompt = getLangInstruction(lang)
        const res = await fetch('/api/ai/copilot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: langPrompt + msg }) })
        if (res.ok) { const d = await res.json(); reply = d.response }
        else reply = 'Ask me about markets, risk, your positions, or tell me to open any workspace.'
      } catch { reply = 'Ask me about markets, risk, your positions, or tell me to open any workspace.' }
    }

    setTimeout(() => {
      setMessages(p => [...p, { role: 'atlas', text: reply }])
      speak(reply)
    }, 300)
  }

  if (minimized) {
    return (
      <div onClick={() => setMinimized(false)} style={{
        position: 'fixed', left: pos.x, top: pos.y, zIndex: 999999,
        width: 20, height: 20, borderRadius: '50%',
        background: `radial-gradient(circle, ${B}, ${B}40)`,
        boxShadow: `0 0 10px ${B}40`,
        cursor: 'pointer', opacity: 0.6,
        transition: 'opacity 0.2s',
      }}
        onMouseEnter={e => e.currentTarget.style.opacity = '1'}
        onMouseLeave={e => e.currentTarget.style.opacity = '0.6'}
      />
    )
  }

  return (
    <>
      <style>{`
        @keyframes ac-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.04); } }
        @keyframes ac-speak { 0% { transform: scale(1); } 15% { transform: scale(1.12); } 30% { transform: scale(0.96); } 50% { transform: scale(1.08); } 70% { transform: scale(0.97); } 100% { transform: scale(1); } }
        @keyframes ac-ring { 0%,100% { transform: scale(1); opacity: 0.15; } 50% { transform: scale(1.5); opacity: 0; } }
        @keyframes ac-fade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes ac-float { 0% { transform: translate(0, 0); } 20% { transform: translate(4px, -6px); } 40% { transform: translate(-3px, -10px); } 60% { transform: translate(5px, -4px); } 80% { transform: translate(-4px, -8px); } 100% { transform: translate(0, 0); } }
        @keyframes ac-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      {/* Expanded chat panel */}
      {expanded && (
        <div style={{
          position: 'fixed', zIndex: 999998,
          ...(isMobile
            ? { top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', borderRadius: 0 }
            : { right: 20, bottom: 80, width: 360, height: 440, borderRadius: 16 }),
          background: '#0a0f1a', border: isMobile ? 'none' : '1px solid #1a2538',
          boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          animation: 'ac-fade 0.3s ease',
        }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #1a2538' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: `radial-gradient(circle, ${B}, ${B}30)`, boxShadow: `0 0 8px ${B}30` }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>Atlas</span>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: G }} />
              {detectedLang !== 'en' && <span style={{ fontSize: 9, color: B, fontWeight: 600, padding: '1px 6px', borderRadius: 4, background: `${B}15` }}>{LANG_NAMES[detectedLang] || detectedLang}</span>}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => setMinimized(true)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 18, fontWeight: 700, padding: '2px 6px' }}>−</button>
              <button onClick={() => setExpanded(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 16, fontWeight: 700, padding: '2px 6px' }}>✕</button>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflow: 'auto', padding: 12, scrollbarWidth: 'none' }}>
            {messages.length === 0 && (
              <div style={{ textAlign: 'center', padding: 20, color: 'rgba(255,255,255,0.1)', fontSize: 12 }}>
                Atlas is here. Ask anything or give a command.
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} style={{ marginBottom: 8, animation: 'ac-fade 0.3s ease' }}>
                {m.role === 'user' ? (
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <div style={{ background: `${B}12`, border: `1px solid ${B}15`, borderRadius: '10px 10px 4px 10px', padding: '8px 12px', maxWidth: '85%' }}>
                      <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>{m.text}</div>
                    </div>
                  </div>
                ) : (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '4px 10px 10px 10px', padding: '8px 12px' }}>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', lineHeight: 1.6 }}>{m.text}</div>
                  </div>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input — voice + text */}
          <div style={{ padding: '8px 12px', borderTop: '1px solid #1a2538' }}>
            {listening && <div style={{ fontSize: 11, color: '#ef4444', textAlign: 'center', marginBottom: 6, fontWeight: 600 }}>🎙 Listening... speak now</div>}
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button onClick={listening ? () => { recognitionRef.current?.stop(); setListening(false) } : startVoice} style={{
                width: 38, height: 38, borderRadius: '50%', border: 'none', flexShrink: 0,
                background: listening ? '#ef4444' : `${B}15`,
                color: listening ? '#fff' : B, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: listening ? '0 0 12px rgba(239,68,68,0.4)' : 'none',
                transition: 'all 0.2s',
              }}>
                <svg width="16" height="16" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="4.5" y="1" width="5" height="8" rx="2.5"/><path d="M2 6.5a5 5 0 0010 0M7 11.5v2"/></svg>
              </button>
              <input
                value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder={listening ? 'Listening...' : 'Type or tap mic to speak...'}
                style={{ flex: 1, padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid #1a2538', color: '#fff', fontSize: 13, outline: 'none', fontFamily: 'inherit' }}
              />
              {input.trim() ? (
                <button onClick={() => sendMessage()} style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: B, color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Send</button>
              ) : (
                <button onClick={listening ? () => { recognitionRef.current?.stop(); setListening(false) } : startVoice} style={{
                  padding: '10px 16px', borderRadius: 8, border: `1px solid ${B}30`,
                  background: `${B}10`, color: B, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                }}>Voice</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Mic Button — bottom left corner */}
      <button
        onClick={() => {
          const next = !micOn
          setMicOn(next)
          localStorage.setItem('atlas_mic', next ? 'on' : 'off')
          if (next && !listening) startVoice()
          if (!next && listening) { recognitionRef.current?.stop(); setListening(false) }
        }}
        style={{
          position: 'fixed', left: isMobile ? 12 : 20, bottom: isMobile ? 12 : 20, zIndex: 999999,
          width: isMobile ? 48 : 56, height: isMobile ? 48 : 56, borderRadius: '50%',
          border: 'none',
          background: micOn
            ? listening ? '#ef4444' : `${B}`
            : 'rgba(255,255,255,0.06)',
          color: micOn ? '#fff' : 'rgba(255,255,255,0.2)',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: micOn
            ? listening ? '0 0 20px rgba(239,68,68,0.4)' : `0 0 16px ${B}40`
            : 'none',
          transition: 'all 0.3s',
        }}
      >
        {micOn ? (
          <svg width="22" height="22" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="4.5" y="1" width="5" height="8" rx="2.5"/>
            <path d="M2 6.5a5 5 0 0010 0M7 11.5v2"/>
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="4.5" y="1" width="5" height="8" rx="2.5"/>
            <path d="M2 6.5a5 5 0 0010 0M7 11.5v2"/>
            <line x1="1" y1="1" x2="13" y2="13" stroke="currentColor" strokeWidth="2"/>
          </svg>
        )}
      </button>
      {micOn && listening && (
        <div style={{
          position: 'fixed', left: isMobile ? 12 : 20, bottom: isMobile ? 66 : 82, zIndex: 999999,
          fontSize: 10, color: '#ef4444', fontWeight: 600, textAlign: 'center',
          width: isMobile ? 48 : 56,
        }}>Listening</div>
      )}
      {!micOn && (
        <div style={{
          position: 'fixed', left: isMobile ? 12 : 20, bottom: isMobile ? 66 : 82, zIndex: 999999,
          fontSize: 9, color: 'rgba(255,255,255,0.1)', textAlign: 'center',
          width: isMobile ? 48 : 56,
        }}>Mic Off</div>
      )}

      {/* Floating Orb */}
      {!expanded && (
        <div
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
          onDoubleClick={() => setExpanded(true)}
          onClick={() => { if (!dragging) setExpanded(true) }}
          style={{
            position: 'fixed', left: pos.x, top: pos.y, zIndex: 999999,
            cursor: dragging ? 'grabbing' : 'pointer',
            userSelect: 'none', touchAction: 'none',
            animation: dragging || centered ? 'none' : 'ac-float 8s ease-in-out infinite',
            transition: centered || !dragging ? 'left 0.8s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)' : 'none',
          }}
        >
          {/* Pulse rings — respond to state */}
          <div style={{ position: 'absolute', inset: -12, borderRadius: '50%', border: `${glowIntensity > 1 ? 2 : 1.5}px solid ${B}`, opacity: glowIntensity * 0.5, animation: atlasState === 'leading' ? 'ac-ring 0.4s ease infinite' : speaking ? 'ac-ring 0.7s ease infinite' : 'ac-ring 3.5s ease infinite', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', inset: -24, borderRadius: '50%', border: `1px solid ${B}`, opacity: glowIntensity * 0.3, animation: atlasState === 'leading' ? 'ac-ring 0.6s ease infinite 0.1s' : speaking ? 'ac-ring 0.9s ease infinite 0.2s' : 'ac-ring 5s ease infinite 1s', pointerEvents: 'none' }} />
          {(speaking || atlasState === 'leading' || atlasState === 'alert') && <div style={{ position: 'absolute', inset: -36, borderRadius: '50%', border: `1px solid ${B}`, opacity: glowIntensity * 0.2, animation: 'ac-ring 0.8s ease infinite 0.3s', pointerEvents: 'none' }} />}
          {atlasState === 'leading' && <div style={{ position: 'absolute', inset: -48, borderRadius: '50%', border: `1px solid ${B}`, opacity: 0.1, animation: 'ac-ring 1s ease infinite 0.4s', pointerEvents: 'none' }} />}

          {/* Orb — size and glow respond to state */}
          <div style={{
            width: isMobile ? 80 : 100, height: isMobile ? 80 : 100, borderRadius: '50%',
            background: `radial-gradient(circle at 38% 32%, ${B}ee, ${B}50 60%, rgba(139,92,246,${atlasState === 'leading' ? 0.3 : 0.15}))`,
            boxShadow: atlasState === 'leading'
              ? `0 0 50px ${B}60, 0 0 100px ${B}30, 0 0 150px ${B}10`
              : atlasState === 'alert'
              ? `0 0 40px #ef444450, 0 0 80px #ef444420`
              : speaking
              ? `0 0 30px ${B}50, 0 0 60px ${B}20`
              : `0 0 ${16 * glowIntensity}px ${B}30, 0 0 ${40 * glowIntensity}px ${B}10`,
            animation: atlasState === 'leading' ? 'ac-speak 0.3s ease-in-out infinite' : atlasState === 'thinking' ? 'ac-spin 2s linear infinite' : speaking ? 'ac-speak 0.5s ease-in-out infinite' : 'ac-breathe 4s ease-in-out infinite',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'box-shadow 0.5s',
            opacity: glowIntensity,
          }}>
            <div style={{
              width: atlasState === 'leading' ? 32 : speaking ? 28 : 18,
              height: atlasState === 'leading' ? 32 : speaking ? 28 : 18,
              borderRadius: '50%',
              background: atlasState === 'alert'
                ? 'radial-gradient(circle, rgba(239,68,68,0.8), rgba(239,68,68,0.3))'
                : 'radial-gradient(circle, rgba(255,255,255,0.8), rgba(26,143,255,0.3))',
              transition: 'all 0.3s',
              filter: atlasState === 'leading' ? 'blur(3px)' : speaking ? 'blur(2px)' : 'blur(1px)',
            }} />
          </div>

          {/* Workspace label */}
          {currentWorkspace !== 'atlas' && (
            <div style={{
              position: 'absolute', top: -18, left: '50%', transform: 'translateX(-50%)',
              fontSize: 9, color: `${B}80`, whiteSpace: 'nowrap', pointerEvents: 'none',
            }}>
              {currentWorkspace}
            </div>
          )}
        </div>
      )}
    </>
  )
}
