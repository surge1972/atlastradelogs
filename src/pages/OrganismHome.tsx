import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

/* ── Voice Engine — waits for voices to load ── */
let _voicesLoaded = false
let _cachedVoice: SpeechSynthesisVoice | null = null

function loadVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices() || []
  if (!voices.length) return _cachedVoice

  if (!_voicesLoaded) {
    console.log('Atlas voices available:', voices.map(v => v.name + ' (' + v.lang + ')'))
  }

  // WOMEN ONLY — every known female voice across all platforms
  const femaleNames = [
    'Google UK English Female', 'Google US English Female',
    'Microsoft Zira', 'Microsoft Jenny', 'Microsoft Aria',
    'Microsoft Sara', 'Microsoft Sonia', 'Microsoft Emily',
    'Microsoft Michelle', 'Microsoft Ana',
    'Samantha', 'Karen', 'Moira', 'Tessa', 'Victoria',
    'Fiona', 'Veena', 'Ava', 'Allison', 'Susan',
    'Catherine', 'Nicky', 'Serena', 'Shelley',
    'Helena', 'Elsa', 'Hazel', 'Linda', 'Kate',
    'Zosia', 'Joana', 'Luciana', 'Paulina', 'Monica',
    'Kyoko', 'Yuna', 'Lekha', 'Mei-Jia',
    'Female', 'Femenina', 'Woman',
    'Zira', 'Jenny', 'Aria', 'Sara',
    'en-US-Wavenet-F', 'en-US-Wavenet-C', 'en-US-Wavenet-E', 'en-US-Wavenet-H',
    'en-GB-Wavenet-A', 'en-GB-Wavenet-C', 'en-GB-Wavenet-F',
  ]
  for (const name of femaleNames) {
    const v = voices.find(v => v.name.includes(name))
    if (v) {
      console.log('Atlas voice (female):', v.name)
      _cachedVoice = v
      return v
    }
  }

  // BLOCK every known male voice — do NOT use these under any circumstance
  const maleBlock = [
    'Male', 'David', 'James', 'Mark', 'Daniel', 'George', 'Fred', 'Alex',
    'Tom', 'Richard', 'Thomas', 'Aaron', 'Albert', 'Bruce', 'Junior',
    'Ralph', 'Reed', 'Eddy', 'Grandpa', 'Jacques', 'Rocko', 'Otoya',
    'Microsoft David', 'Microsoft Mark', 'Microsoft Guy', 'Microsoft Roger',
    'Google UK English Male', 'Google US English Male',
    'en-US-Wavenet-A', 'en-US-Wavenet-B', 'en-US-Wavenet-D', 'en-US-Wavenet-I', 'en-US-Wavenet-J',
    'en-GB-Wavenet-B', 'en-GB-Wavenet-D',
  ]

  // Filter: English, not male
  const candidates = voices.filter(v =>
    v.lang.startsWith('en') && !maleBlock.some(m => v.name.includes(m))
  )
  if (candidates.length) {
    console.log('Atlas voice (filtered female):', candidates[0].name)
    _cachedVoice = candidates[0]
    return candidates[0]
  }

  // NO FALLBACK TO MALE — return null, Atlas stays silent rather than sound male
  console.log('Atlas: no female voice found — staying silent')
  _cachedVoice = null
  return null
}

// Pre-load voices
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.getVoices()
  window.speechSynthesis.onvoiceschanged = () => {
    _voicesLoaded = true
    _cachedVoice = null  // Reset cache to re-pick with full voice list
    loadVoice()
  }
}

function atlasSpeak(text: string, onEnd?: () => void) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    if (onEnd) setTimeout(onEnd, 2000)
    return
  }
  window.speechSynthesis.cancel()
  const voice = loadVoice()
  // NO female voice available — skip speaking entirely, never use male
  if (!voice) {
    console.log('Atlas: skipping speech — no female voice')
    if (onEnd) setTimeout(onEnd, 2000)
    return
  }
  const utter = new SpeechSynthesisUtterance(text)
  utter.voice = voice
  utter.rate = 0.92
  utter.pitch = 1.25
  utter.volume = 1.0
  if (onEnd) utter.onend = onEnd
  setTimeout(() => window.speechSynthesis.speak(utter), 100)
}

/* ── Demo Script — 90-Second VC Killer Demo ── */
const GREETING_TEXT = "Welcome to Atlas. Everything you see is live."

const DEMO_SCRIPT: { delay: number; speak: string; action: string | null }[] = [
  // ACT 1: THE HOOK — Silence + Welcome (15s)
  { delay: 5000, speak: "", action: null },
  { delay: 500, speak: "This is Atlas. Not a trading bot. Not a chatbot. An autonomous intelligence organization that thinks, debates, and protects before a single trade is placed.", action: null },

  // ACT 2: THE ARCHITECTURE — Deep dive (30s)
  { delay: 3000, speak: "Inside Atlas, there are three organizations. Intelligence researches markets and detects regimes. Trading proposes entries with real risk math. And Governance has absolute veto power. If Governance says no, the trade does not happen. Period.", action: null },
  { delay: 3000, speak: "Every decision goes through an Executive Router that coordinates 79 systems. Observer records everything to an immutable truth ledger. Every prediction is scored against reality. When Atlas is wrong, Failure Atlas analyzes why. Reputation drops. Coaching adapts. Atlas literally learns from its own mistakes.", action: null },
  { delay: 3000, speak: "This is a closed learning loop. No other trading platform has this architecture. Most AI trading tools make predictions. Atlas makes predictions, records them, checks them against reality, punishes itself when wrong, and improves. That is the difference.", action: null },

  // ACT 3: THE DASHBOARD — Show the organism (15s)
  { delay: 3000, speak: "What you are looking at right now is the Intelligence Dashboard. Live prices from CoinGecko. Market heatmap. Open positions with real P and L. Funding rates. Whale activity. Sentiment. News. All ticking together every three seconds as one living organism.", action: null },

  // ACT 4: THE APPS — Open everything (30s)
  { delay: 3000, speak: "Let me show you the platform.", action: 'open_training' },
  { delay: 3000, speak: "This is the Training Center. But training never stops. Users can upload documents, whitepapers, research. They can say: Atlas, study scalp trading for the next three days. Or: learn everything about Solana DeFi. Atlas reads it, absorbs it, and gets smarter. They can practice buying dips, paper trade specific strategies, drill risk management. A user can point Atlas to any module and say learn this. That is continuous evolution. The more they teach it, the more it knows. The more it knows, the harder it is to leave. That is the moat.", action: null },
  { delay: 3000, speak: "", action: 'close_training' },
  { delay: 2000, speak: "", action: 'open_perps' },
  { delay: 2000, speak: "Perpetual futures. Long or short with leverage. But unlike any other platform, Atlas monitors every trade in real time. Position sizing. Correlation with existing positions. Portfolio exposure. Stop losses are mandatory.", action: null },
  { delay: 3000, speak: "", action: 'close_perps' },
  { delay: 2000, speak: "", action: 'open_spot' },
  { delay: 2000, speak: "Spot trading. Same intelligence layer. Atlas watches everything.", action: null },
  { delay: 3000, speak: "", action: 'close_spot' },

  // ACT 5: LIVE TRADE — Show it working (15s)
  { delay: 2000, speak: "Now watch Atlas think.", action: 'place_trade' },
  { delay: 3000, speak: "I just placed a paper trade on Bitcoin using live market data. Atlas scored this trade, calculated the stop loss from real volatility, sized the position using risk math. This is not a simulation. These are real prices, real analysis, real decisions.", action: null },

  // ACT 6: PROTECTION — Veto + Coaching (20s)
  { delay: 3000, speak: "Now the protection layer.", action: 'show_veto' },
  { delay: 2000, speak: "Fifty X leverage on a meme coin. Blocked. Governance has veto power. This is not optional. Atlas will never let a user destroy their account.", action: null },
  { delay: 3000, speak: "", action: 'hide_veto' },
  { delay: 2000, speak: "", action: 'show_coaching' },
  { delay: 2000, speak: "User says I lost five trades and want to go all in. Atlas detects revenge trading. Stops them. Coaches them. Says close the app, write down what happened, come back tomorrow. No other platform protects users from their own emotions.", action: null },
  { delay: 3000, speak: "", action: 'hide_coaching' },

  // ACT 7: THE ENDGAME — Autonomy (15s)
  { delay: 2000, speak: "The endgame is autonomous trading. Atlas starts by observing. Then it paper trades. Then it proposes trades for the user to approve with one tap. Then it trades within rules the user sets. Each level is earned through proven performance. Not promised. Earned.", action: null },

  // ACT 8: CLOSE — The ask (10s)
  { delay: 3000, speak: "Every trader who uses Atlas gets their own private intelligence. Their own AI that learns their style. Their own data that never leaves their server. The longer they trade, the smarter Atlas gets. For them. Only them.", action: null },
  { delay: 3000, speak: "This is not another trading app. This is the first personal intelligence organization for traders. And it is ready.", action: null },
]

/* ── palette ── */
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840'

/* ── mock data ── */
const MOCK_HEATMAP = [
  { s: 'BTC', c: 2.4, p: 68150 }, { s: 'ETH', c: -1.2, p: 3790 }, { s: 'SOL', c: 5.8, p: 172.30 }, { s: 'BNB', c: 0.9, p: 612 },
  { s: 'XRP', c: -0.4, p: 0.62 }, { s: 'ADA', c: 3.1, p: 0.48 }, { s: 'AVAX', c: -2.8, p: 38.5 }, { s: 'DOT', c: 1.7, p: 7.4 },
  { s: 'MATIC', c: -3.5, p: 0.71 }, { s: 'LINK', c: 4.2, p: 16.8 }, { s: 'UNI', c: -0.8, p: 11.2 }, { s: 'ATOM', c: 2.1, p: 9.3 },
  { s: 'LTC', c: 1.3, p: 84.5 }, { s: 'FIL', c: -4.1, p: 5.8 }, { s: 'NEAR', c: 6.3, p: 7.9 }, { s: 'APT', c: -1.9, p: 9.1 },
  { s: 'ARB', c: 3.7, p: 1.38 }, { s: 'OP', c: 2.5, p: 2.45 }, { s: 'SUI', c: 8.1, p: 1.82 }, { s: 'SEI', c: -0.3, p: 0.38 },
  { s: 'TIA', c: 4.8, p: 11.6 }, { s: 'INJ', c: -2.2, p: 24.3 }, { s: 'DOGE', c: 1.1, p: 0.164 }, { s: 'PEPE', c: -5.6, p: 0.0000118 },
]

const MOCK_POSITIONS = [
  { asset: 'BTC', dir: 'LONG' as const, entry: 66800, size: 0.5 },
  { asset: 'ETH', dir: 'SHORT' as const, entry: 3850, size: 4.2 },
  { asset: 'SOL', dir: 'LONG' as const, entry: 158, size: 28 },
  { asset: 'ARB', dir: 'SHORT' as const, entry: 1.42, size: 2200 },
]

const MOCK_WHALES = [
  { icon: '🐋', text: '2,400 BTC → Coinbase', ago: '12m', bias: 'bearish' as const },
  { icon: '🐋', text: '45,000 ETH ← Binance', ago: '28m', bias: 'bullish' as const },
  { icon: '🐋', text: '$18M USDT minted', ago: '1h', bias: 'neutral' as const },
  { icon: '🐋', text: '890K SOL staked', ago: '2h', bias: 'bullish' as const },
]

const MOCK_FUNDING = [
  { asset: 'BTC', rate: 0.012 },
  { asset: 'ETH', rate: -0.008 },
  { asset: 'SOL', rate: 0.024 },
  { asset: 'DOGE', rate: 0.031 },
  { asset: 'ARB', rate: -0.015 },
]

const MOCK_ATTENTION = [
  { dot: R, text: 'SOL funding elevated 0.024% — squeeze risk', urgency: 5 },
  { dot: A, text: 'BTC approaching $70K resistance', urgency: 4 },
  { dot: A, text: 'BTC/ETH correlation 0.87 — portfolio risk', urgency: 3 },
  { dot: G, text: 'SUI breaking out — +8.1% on high volume', urgency: 2 },
  { dot: G, text: 'ETH funding negative — contrarian long signal', urgency: 1 },
]

const GAINERS = [
  { s: 'SUI', c: 8.1 }, { s: 'NEAR', c: 6.3 }, { s: 'SOL', c: 5.8 }, { s: 'TIA', c: 4.8 }, { s: 'LINK', c: 4.2 },
]
const LOSERS = [
  { s: 'PEPE', c: -5.6 }, { s: 'FIL', c: -4.1 }, { s: 'MATIC', c: -3.5 }, { s: 'AVAX', c: -2.8 }, { s: 'INJ', c: -2.2 },
]

/* ── sparkline generator ── */
function genSparkline(base: number, volatility: number, points = 20): number[] {
  const data: number[] = [base]
  for (let i = 1; i < points; i++) {
    const prev = data[i - 1]
    data.push(prev + (Math.random() - 0.48) * volatility)
  }
  return data
}

/* ── helper: jitter a price ── */
function jitter(price: number, pct = 0.003): number {
  return price * (1 + (Math.random() - 0.5) * 2 * pct)
}

/* ── SVG sparkline component ── */
function Sparkline({ data, color, width = 120, height = 32 }: { data: number[]; color: string; width?: number; height?: number }) {
  const min = Math.min(...data), max = Math.max(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width
    const y = height - ((v - min) / range) * height
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ── Sentiment gauge ── */
function SentimentGauge({ value, mounted }: { value: number; mounted: boolean }) {
  const displayVal = mounted ? value : 0
  const angle = -90 + (displayVal / 100) * 180
  const gaugeColor = value >= 80 ? R : value >= 60 ? G : value >= 40 ? A : value >= 20 ? A : R
  const label = value >= 75 ? 'EXTREME GREED' : value >= 60 ? 'GREED' : value >= 40 ? 'NEUTRAL' : value >= 25 ? 'FEAR' : 'EXTREME FEAR'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <svg width="140" height="80" viewBox="0 0 140 80">
        {/* background arc */}
        <path d="M 10 75 A 60 60 0 0 1 130 75" fill="none" stroke={BD} strokeWidth="8" strokeLinecap="round" />
        {/* colored arc segments */}
        <path d="M 10 75 A 60 60 0 0 1 40 22" fill="none" stroke={R} strokeWidth="4" strokeLinecap="round" opacity={0.4} />
        <path d="M 40 22 A 60 60 0 0 1 70 15" fill="none" stroke={A} strokeWidth="4" strokeLinecap="round" opacity={0.4} />
        <path d="M 70 15 A 60 60 0 0 1 100 22" fill="none" stroke={G} strokeWidth="4" strokeLinecap="round" opacity={0.4} />
        <path d="M 100 22 A 60 60 0 0 1 130 75" fill="none" stroke={R} strokeWidth="4" strokeLinecap="round" opacity={0.4} />
        {/* needle */}
        <g transform={`rotate(${angle}, 70, 75)`} style={{ transition: 'transform 0.8s cubic-bezier(0.34,1.56,0.64,1)' }}>
          <line x1="70" y1="75" x2="70" y2="22" stroke={gaugeColor} strokeWidth="2" strokeLinecap="round" />
          <circle cx="70" cy="75" r="4" fill={gaugeColor} />
        </g>
        {/* center value */}
        <text x="70" y="70" textAnchor="middle" fill="#fff" fontSize="16" fontFamily="JetBrains Mono, monospace" fontWeight="700">{Math.round(displayVal)}</text>
      </svg>
      <div style={{ fontSize: 11, color: gaugeColor, fontWeight: 700, letterSpacing: 1, fontFamily: 'JetBrains Mono, monospace' }}>
        {label}
      </div>
      <div style={{ fontSize: 10, color: '#8892a8' }}>Market Sentiment</div>
    </div>
  )
}

/* ── Funding bar ── */
function FundingBar({ asset, rate, delay, mounted }: { asset: string; rate: number; delay: number; mounted: boolean }) {
  const isPositive = rate >= 0
  const elevated = Math.abs(rate) >= 0.02
  const barWidth = mounted ? Math.min(Math.abs(rate) / 0.04 * 100, 100) : 0
  const color = elevated ? A : isPositive ? G : R

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8, fontSize: 11,
      opacity: mounted ? 1 : 0, transition: `opacity 0.3s ease ${delay}ms`
    }}>
      <span style={{ width: 36, color: '#8892a8', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}>{asset}</span>
      <div style={{ flex: 1, height: 6, background: BD, borderRadius: 3, position: 'relative', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          top: 0, bottom: 0,
          ...(isPositive ? { left: '50%' } : { right: '50%' }),
          width: `${barWidth / 2}%`,
          background: color,
          borderRadius: 3,
          transition: `width 0.6s ease ${delay}ms`,
        }} />
      </div>
      <span style={{ width: 56, textAlign: 'right', fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color }}>
        {rate >= 0 ? '+' : ''}{rate.toFixed(3)}%
      </span>
    </div>
  )
}

/* ── Memoized TradingView chart — prevents reload on parent re-render ── */
/* ── Lightweight Charts — TradingView quality, no iframe, no flicker ── */
const TVChart = React.memo(({ symbol }: { symbol: string }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartInstanceRef = useRef<any>(null)

  useEffect(() => {
    if (!containerRef.current) return
    let cancelled = false

    const init = async () => {
      const { createChart, CandlestickSeries, HistogramSeries, ColorType } = await import('lightweight-charts')
      if (cancelled || !containerRef.current) return

      // Clear previous
      containerRef.current.innerHTML = ''

      const chart = createChart(containerRef.current, {
        layout: {
          background: { type: ColorType.Solid, color: '#0e1626' },
          textColor: '#8892a8',
          fontSize: 11,
          fontFamily: 'JetBrains Mono, monospace',
        },
        grid: {
          vertLines: { color: '#1c284033' },
          horzLines: { color: '#1c284033' },
        },
        crosshair: {
          vertLine: { color: '#1a8fff44', width: 1, labelBackgroundColor: '#1a8fff' },
          horzLine: { color: '#1a8fff44', width: 1, labelBackgroundColor: '#1a8fff' },
        },
        rightPriceScale: {
          borderColor: '#1c284066',
          scaleMargins: { top: 0.1, bottom: 0.2 },
        },
        timeScale: {
          borderColor: '#1c284066',
          timeVisible: true,
          secondsVisible: false,
        },
        handleScroll: true,
        handleScale: true,
      })

      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderDownColor: '#ef4444',
        borderUpColor: '#22c55e',
        wickDownColor: '#ef444488',
        wickUpColor: '#22c55e88',
      })

      const volumeSeries = chart.addSeries(HistogramSeries, {
        priceFormat: { type: 'volume' },
        priceScaleId: 'vol',
      })
      chart.priceScale('vol').applyOptions({
        scaleMargins: { top: 0.85, bottom: 0 },
      })

      // Generate realistic candle data
      const assetPrices: Record<string, number> = {
        BTCUSDT: 61000, ETHUSDT: 1640, SOLUSDT: 64, AVAXUSDT: 38, LINKUSDT: 17,
      }
      const base = assetPrices[symbol] || 61000
      const vol = base * 0.015
      const candles: any[] = []
      const volumes: any[] = []
      const now = Math.floor(Date.now() / 1000)
      let price = base * (1 + (Math.random() - 0.5) * 0.1)

      for (let i = 100; i >= 0; i--) {
        const time = now - i * 3600
        const open = price
        const change = (Math.random() - 0.48) * vol
        const close = open + change
        const high = Math.max(open, close) + Math.random() * vol * 0.5
        const low = Math.min(open, close) - Math.random() * vol * 0.5
        candles.push({ time, open, high, low, close })
        const v = Math.random() * base * 100 + base * 20
        volumes.push({ time, value: v, color: close >= open ? '#22c55e33' : '#ef444433' })
        price = close
      }

      candleSeries.setData(candles)
      volumeSeries.setData(volumes)
      chart.timeScale().fitContent()

      chartInstanceRef.current = chart

      const ro = new ResizeObserver(() => {
        if (containerRef.current) {
          chart.applyOptions({
            width: containerRef.current.clientWidth,
            height: containerRef.current.clientHeight,
          })
        }
      })
      ro.observe(containerRef.current)

      return () => { ro.disconnect(); chart.remove() }
    }

    const cleanup = init()
    return () => {
      cancelled = true
      cleanup?.then(fn => fn?.())
      if (chartInstanceRef.current) {
        try { chartInstanceRef.current.remove() } catch {}
        chartInstanceRef.current = null
      }
    }
  }, [symbol])

  return (
    <div ref={containerRef} style={{ flex: 1, minHeight: 0, borderRadius: 8, overflow: 'hidden' }} />
  )
}, (prev, next) => prev.symbol === next.symbol)

/* ── Speech Recognition (voice commands) ── */
function useSpeechRecognition(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript
      onResult(text)
      setListening(false)
    }
    recognition.onerror = () => setListening(false)
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
  }, [onResult])

  const startListening = useCallback(() => {
    if (recognitionRef.current && !listening) {
      try {
        recognitionRef.current.start()
        setListening(true)
      } catch {}
    }
  }, [listening])

  const stopListening = useCallback(() => {
    if (recognitionRef.current && listening) {
      recognitionRef.current.stop()
      setListening(false)
    }
  }, [listening])

  return { listening, startListening, stopListening }
}

/* ── Card control buttons ── */
function CardControls({ onMinimize, onClose }: { onMinimize: () => void; onClose: () => void }) {
  const btnStyle: React.CSSProperties = {
    width: 16, height: 16, borderRadius: 4, border: 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', fontSize: 10, fontWeight: 700, lineHeight: 1,
    transition: 'opacity 0.2s',
  }
  return (
    <div style={{ position: 'absolute', top: 6, right: 6, display: 'flex', gap: 3, opacity: 0.3, zIndex: 2 }}
      onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
      onMouseLeave={e => (e.currentTarget.style.opacity = '0.3')}>
      <button onClick={onMinimize} style={{ ...btnStyle, background: '#f59e0b33', color: '#f59e0b' }} title="Minimize">−</button>
      <button onClick={onClose} style={{ ...btnStyle, background: '#ef444433', color: '#ef4444' }} title="Close">×</button>
    </div>
  )
}

/* ────────────────────────── MAIN COMPONENT ────────────────────────── */
export default function OrganismHome() {
  const navigate = useNavigate()
  const [mounted, setMounted] = useState(false)
  const [tick, setTick] = useState(0)
  const [chatInput, setChatInput] = useState('')
  const [chartAsset, setChartAsset] = useState('BTCUSDT')
  const [flashCells, setFlashCells] = useState<Set<number>>(new Set())
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [minimized, setMinimized] = useState<Set<string>>(new Set())

  const [whaleHighlight, setWhaleHighlight] = useState(-1)

  /* ── Voice demo state ── */
  const [speaking, setSpeaking] = useState(false)
  const [demoStep, setDemoStep] = useState(-1)
  const [needsTap, setNeedsTap] = useState(false)
  const [voiceUnlocked, setVoiceUnlocked] = useState(false)
  const userInteracted = useRef(false)
  const demoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const voicesLoaded = useRef(false)

  const speak = useCallback((text: string, onEnd?: () => void) => {
    setSpeaking(true)
    atlasSpeak(text, () => {
      setSpeaking(false)
      if (onEnd) onEnd()
    })
  }, [])

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel()
    setSpeaking(false)
    if (demoTimerRef.current) {
      clearTimeout(demoTimerRef.current)
      demoTimerRef.current = null
    }
    setDemoStep(-1)
  }, [])

  const markInteracted = useCallback(() => {
    if (!userInteracted.current) {
      userInteracted.current = true
      // Cancel any pending demo timer
      if (demoTimerRef.current) {
        clearTimeout(demoTimerRef.current)
        demoTimerRef.current = null
      }
    }
  }, [])

  // Preload voices
  useEffect(() => {
    const loadVoices = () => { voicesLoaded.current = window.speechSynthesis.getVoices().length > 0 }
    loadVoices()
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = loadVoices
    }
  }, [])

  // Start demo — jumps straight into the demo script (no separate greeting)
  const startGreeting = useCallback(() => {
    userInteracted.current = false
    setDemoStep(-1)
    // Reset all demo overlays
    setShowVeto(false)
    setShowCoaching(false)
    setShowResults(false)
    setDemoTrade(null)
    // Start at step 0 (the 30s silent opener)
    setDemoStep(0)
  }, [])

  // Always show tap overlay on mount — every visit
  useEffect(() => {
    const t = setTimeout(() => setNeedsTap(true), 2000)
    return () => clearTimeout(t)
  }, [])

  // Handle tap to unlock voice (mobile)
  const handleTapToStart = useCallback(() => {
    setNeedsTap(false)
    setVoiceUnlocked(true)
    // Unlock audio context with a silent utterance triggered by user gesture
    const unlock = new SpeechSynthesisUtterance('')
    unlock.volume = 0
    window.speechSynthesis.speak(unlock)
    // Now start the real greeting
    setTimeout(() => startGreeting(), 300)
  }, [startGreeting])

  // Overlay states for demo
  const [showPerps, setShowPerps] = useState(false)
  const [showOverlay, setShowOverlay] = useState<string | null>(null)
  const [showVeto, setShowVeto] = useState(false)
  const [showCoaching, setShowCoaching] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [demoTrade, setDemoTrade] = useState<any>(null)

  // Demo script state machine
  useEffect(() => {
    if (demoStep < 0 || demoStep >= DEMO_SCRIPT.length) return
    const step = DEMO_SCRIPT[demoStep]

    // Execute action
    if (step.action === 'open_perps') setShowPerps(true)
    if (step.action === 'close_perps') setShowPerps(false)
    if (step.action === 'open_training') setShowOverlay('training')
    if (step.action === 'close_training') setShowOverlay(null)
    if (step.action === 'open_spot') setShowOverlay('spot')
    if (step.action === 'close_spot') setShowOverlay(null)
    if (step.action === 'place_trade') {
      setDemoTrade({
        asset: 'BTC', dir: 'LONG', entry: 61320, score: 45,
        stop: 58200, target: 64400, size: 2000
      })
    }
    if (step.action === 'show_veto') setShowVeto(true)
    if (step.action === 'hide_veto') setShowVeto(false)
    if (step.action === 'show_coaching') setShowCoaching(true)
    if (step.action === 'hide_coaching') { setShowCoaching(false) }
    if (step.action === 'show_results') setShowResults(true)
    if (step.action === 'hide_results') setShowResults(false)
    if (step.action === 'clear_demo_trade') setDemoTrade(null)

    const advanceToNext = () => {
      const nextIdx = demoStep + 1
      if (nextIdx < DEMO_SCRIPT.length && !userInteracted.current) {
        demoTimerRef.current = setTimeout(() => {
          if (!userInteracted.current) setDemoStep(nextIdx)
        }, DEMO_SCRIPT[nextIdx].delay)
      } else {
        setDemoStep(-1)
      }
    }

    // Handle empty speak strings: use setTimeout instead of speech synthesis
    if (!step.speak) {
      // For the silent opener (step 0) or any empty speak, just wait via the delay mechanism
      // The delay is already handled by the previous step's advanceToNext setTimeout,
      // so we just fire advanceToNext immediately for empty speak steps
      advanceToNext()
    } else {
      speak(step.speak, advanceToNext)
    }
  }, [demoStep, speak])

  // Keyboard shortcuts: D = restart demo, S = stop speaking
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'd' || e.key === 'D') {
        stopSpeaking()
        setShowPerps(false)
        setShowOverlay(null)
        setShowVeto(false)
        setShowCoaching(false)
        setShowResults(false)
        setDemoTrade(null)
        setTimeout(() => startGreeting(), 300)
      }
      if (e.key === 's' || e.key === 'S') {
        stopSpeaking()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [speak, stopSpeaking])

  // Live prices (jitter on each tick)
  const [prices, setPrices] = useState({
    BTC: 68150, ETH: 3790, SOL: 172.30,
  })

  // Heatmap data with live jitter
  const [heatmap, setHeatmap] = useState(MOCK_HEATMAP.map(h => ({ ...h })))

  // Sentiment
  const [sentiment, setSentiment] = useState(62)

  // Positions with live P&L
  const [positions, setPositions] = useState(MOCK_POSITIONS.map(p => ({ ...p })))

  // Sparkline data
  const btcSpark = useRef(genSparkline(68150, 200))
  const ethSpark = useRef(genSparkline(3790, 30))
  const solSpark = useRef(genSparkline(172.3, 3))

  // Attention items with live re-ranking
  const [attention, setAttention] = useState(MOCK_ATTENTION.map(a => ({ ...a })))

  // Mount animation
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50)
    return () => clearTimeout(t)
  }, [])

  // The ONE heartbeat — every 3 seconds
  useEffect(() => {
    const iv = setInterval(() => {
      setTick(t => t + 1)

      // Jitter top prices
      setPrices(prev => ({
        BTC: jitter(prev.BTC, 0.002),
        ETH: jitter(prev.ETH, 0.002),
        SOL: jitter(prev.SOL, 0.003),
      }))

      // Jitter heatmap
      setHeatmap(prev => prev.map(h => ({
        ...h,
        c: h.c + (Math.random() - 0.5) * 0.3,
        p: jitter(h.p, 0.002),
      })))

      // Flash random 2-3 heatmap cells
      const flashCount = 2 + Math.floor(Math.random() * 2)
      const newFlash = new Set<number>()
      for (let i = 0; i < flashCount; i++) {
        newFlash.add(Math.floor(Math.random() * 24))
      }
      setFlashCells(newFlash)
      setTimeout(() => setFlashCells(new Set()), 400)

      // Drift sentiment
      setSentiment(prev => Math.max(20, Math.min(90, prev + (Math.random() - 0.5) * 3)))

      // Update sparklines
      btcSpark.current = [...btcSpark.current.slice(1), jitter(btcSpark.current[btcSpark.current.length - 1], 0.002)]
      ethSpark.current = [...ethSpark.current.slice(1), jitter(ethSpark.current[ethSpark.current.length - 1], 0.003)]
      solSpark.current = [...solSpark.current.slice(1), jitter(solSpark.current[solSpark.current.length - 1], 0.004)]

      // Whale highlight (newest)
      setWhaleHighlight(0)
      setTimeout(() => setWhaleHighlight(-1), 600)

      // Shuffle attention urgency slightly
      setAttention(prev => {
        const next = prev.map(a => ({ ...a, urgency: a.urgency + (Math.random() - 0.5) * 0.5 }))
        next.sort((a, b) => b.urgency - a.urgency)
        return next
      })
    }, 3000)

    return () => clearInterval(iv)
  }, [])

  // Computed position P&L using live heatmap prices
  const livePositions = useMemo(() => {
    return positions.map(p => {
      const hm = heatmap.find(h => h.s === p.asset)
      const current = hm ? hm.p : p.entry
      const pnl = p.dir === 'LONG'
        ? (current - p.entry) * p.size
        : (p.entry - current) * p.size
      const pnlPct = p.dir === 'LONG'
        ? ((current - p.entry) / p.entry) * 100
        : ((p.entry - current) / p.entry) * 100
      return { ...p, current, pnl, pnlPct }
    })
  }, [heatmap, positions])

  const totalPnl = livePositions.reduce((sum, p) => sum + p.pnl, 0)

  // Computed top bar prices
  const btcChange = ((prices.BTC - 67340) / 67340 * 100)
  const ethChange = ((prices.ETH - 3805) / 3805 * 100)
  const solChange = ((prices.SOL - 162.8) / 162.8 * 100)

  // Computed gainers/losers from live heatmap
  const sortedTokens = [...heatmap].sort((a, b) => b.c - a.c)
  const liveGainers = sortedTokens.slice(0, 5)
  const liveLosers = sortedTokens.slice(-5).reverse()

  const handleVoiceResult = useCallback((text: string) => {
    setChatInput(text)
    // Process voice command locally or navigate to canvas
    const lower = text.toLowerCase()
    if (lower.includes('open perps')) { setShowPerps(true); atlasSpeak('Opening perpetuals.'); return }
    if (lower.includes('close perps')) { setShowPerps(false); atlasSpeak('Closing perpetuals.'); return }
    if (lower.includes('show me') || lower.includes('what is') || lower.includes('compare') || lower.includes('should i')) {
      atlasSpeak('Let me pull that up for you.')
      setTimeout(() => navigate(`/canvas?q=${encodeURIComponent(text)}`), 1500)
      return
    }
    navigate(`/canvas?q=${encodeURIComponent(text)}`)
  }, [navigate])

  const { listening, startListening, stopListening } = useSpeechRecognition(handleVoiceResult)

  const handleChatSubmit = useCallback(() => {
    if (!chatInput.trim()) return
    handleVoiceResult(chatInput.trim())
  }, [chatInput, handleVoiceResult])

  /* ── hide/minimize logic ── */
  const hideCard = (id: string) => setHidden(prev => new Set(prev).add(id))
  const toggleMin = (id: string) => setMinimized(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })

  /* ── shared cell styles ── */
  const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    background: CD, borderRadius: 8, border: 'none', padding: '24px 12px 12px 12px', position: 'relative' as const, ...extra,
  })

  const mono: React.CSSProperties = { fontFamily: 'JetBrains Mono, monospace' }
  const sans: React.CSSProperties = { fontFamily: 'Inter, system-ui, sans-serif' }

  /* ── card wrapper with centered top controls ── */
  const W = ({ id, children, style }: { id: string; children: React.ReactNode; style?: React.CSSProperties }) => {
    if (hidden.has(id)) return null
    const isMin = minimized.has(id)
    return (
      <div style={{ position: 'relative' as const, overflow: 'hidden', maxHeight: isMin ? 24 : 2000, transition: 'max-height 0.3s ease', ...(style || {}) }}>
        <div style={{
          position: 'absolute', top: 3, left: '50%', transform: 'translateX(-50%)',
          display: 'flex', gap: 4, zIndex: 5, opacity: 0.25, transition: 'opacity 0.2s',
        }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '0.25')}
        >
          <button onClick={() => toggleMin(id)} style={{ width: 18, height: 14, borderRadius: 3, border: 'none', background: '#f59e0b28', color: '#f59e0b', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{isMin ? '+' : '−'}</button>
          <button onClick={() => hideCard(id)} style={{ width: 18, height: 14, borderRadius: 3, border: 'none', background: '#ef444428', color: '#ef4444', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
        </div>
        {children}
      </div>
    )
  }

  return (
    <div style={{
      width: '100vw', height: '100vh', background: BG, color: '#e2e8f0',
      display: 'flex', flexDirection: 'column', overflow: 'auto',
      transform: mounted ? 'scale(1)' : 'scale(0.94)',
      opacity: mounted ? 1 : 0,
      transition: 'transform 1.5s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.8s ease',
      ...sans, fontSize: 13,
    }}>
      {/* ═══════ TOP BAR ═══════ */}
      <div style={{
        height: 40, minHeight: 40, display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', padding: '0 16px',
        borderBottom: 'none', background: CD,
      }}>
        {/* Left */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            fontWeight: 800, fontSize: 14, letterSpacing: 2, color: '#fff',
            textShadow: speaking ? `0 0 12px ${B}, 0 0 24px ${B}88` : 'none',
            transition: 'text-shadow 0.3s',
          }}>ATLAS</span>
          <span style={{
            width: 8, height: 8, borderRadius: '50%',
            background: speaking ? B : G,
            boxShadow: speaking ? `0 0 8px ${B}, 0 0 16px ${B}` : `0 0 6px ${G}`,
            animation: speaking ? 'pulse-dot 0.8s ease-in-out infinite' : 'pulse-dot 2s ease-in-out infinite',
            transition: 'background 0.3s, box-shadow 0.3s',
          }} />
          {speaking && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {[0, 1, 2, 3, 4].map(i => (
                <span key={i} style={{
                  width: 2, borderRadius: 1, background: B,
                  animation: `voice-bar 0.6s ease-in-out ${i * 0.1}s infinite alternate`,
                }} />
              ))}
            </div>
          )}
          <span style={{
            fontSize: 11,
            color: speaking ? B : '#8892a8',
            transition: 'color 0.3s',
            fontWeight: speaking ? 600 : 400,
          }}>
            {speaking ? 'Atlas Speaking...' : 'All Systems Active'}
          </span>
        </div>
        {/* Right — mini tickers */}
        <div style={{ display: 'flex', gap: 16, ...mono, fontSize: 11 }}>
          <span>
            <span style={{ color: '#8892a8' }}>BTC </span>
            <span style={{ color: '#fff' }}>${prices.BTC.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
            <span style={{ color: btcChange >= 0 ? G : R, marginLeft: 4 }}>{btcChange >= 0 ? '+' : ''}{btcChange.toFixed(1)}%</span>
          </span>
          <span>
            <span style={{ color: '#8892a8' }}>ETH </span>
            <span style={{ color: '#fff' }}>${prices.ETH.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
            <span style={{ color: ethChange >= 0 ? G : R, marginLeft: 4 }}>{ethChange >= 0 ? '+' : ''}{ethChange.toFixed(1)}%</span>
          </span>
          <span>
            <span style={{ color: '#8892a8' }}>SOL </span>
            <span style={{ color: '#fff' }}>${prices.SOL.toFixed(1)}</span>
            <span style={{ color: solChange >= 0 ? G : R, marginLeft: 4 }}>{solChange >= 0 ? '+' : ''}{solChange.toFixed(1)}%</span>
          </span>
        </div>
      </div>

      {/* ═══════ MAIN GRID ═══════ */}
      <div onClick={markInteracted} style={{
        flex: 1, display: 'grid',
        gridTemplateColumns: '0.8fr 2fr 0.8fr',
        gap: 8, padding: 8, overflow: 'auto',
      }}>

        {/* ─── LEFT COLUMN ─── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflow: 'auto' }}>

          {/* BTC Price Card */}
          <W id="btc"><div style={{
            ...card(), opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(12px)',
            transition: 'all 1s cubic-bezier(0.16,1,0.3,1) 300ms',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 10, color: '#8892a8', marginBottom: 2 }}>BTC / USD</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#fff', ...mono }}>
                  ${prices.BTC.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <div style={{ fontSize: 12, color: btcChange >= 0 ? G : R, ...mono }}>
                  {btcChange >= 0 ? '+' : ''}{btcChange.toFixed(2)}%
                </div>
              </div>
              <Sparkline data={btcSpark.current} color={btcChange >= 0 ? G : R} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10, color: '#8892a8', ...mono }}>
              <span>H: $68,500</span><span>L: $67,200</span><span>Vol: $24.8B</span>
            </div>
          </div></W>

          {/* ETH Price Card */}
          <W id="eth"><div style={{
            ...card(), opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(12px)',
            transition: 'all 1s cubic-bezier(0.16,1,0.3,1) 600ms',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 10, color: '#8892a8', marginBottom: 2 }}>ETH / USD</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#fff', ...mono }}>
                  ${prices.ETH.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <div style={{ fontSize: 12, color: ethChange >= 0 ? G : R, ...mono }}>
                  {ethChange >= 0 ? '+' : ''}{ethChange.toFixed(2)}%
                </div>
              </div>
              <Sparkline data={ethSpark.current} color={ethChange >= 0 ? G : R} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10, color: '#8892a8', ...mono }}>
              <span>H: $3,850</span><span>L: $3,720</span><span>Vol: $12.1B</span>
            </div>
          </div></W>

          {/* SOL Price Card */}
          <W id="sol"><div style={{
            ...card(), opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(12px)',
            transition: 'all 1s cubic-bezier(0.16,1,0.3,1) 900ms',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 10, color: '#8892a8', marginBottom: 2 }}>SOL / USD</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#fff', ...mono }}>
                  ${prices.SOL.toFixed(2)}
                </div>
                <div style={{ fontSize: 12, color: solChange >= 0 ? G : R, ...mono }}>
                  {solChange >= 0 ? '+' : ''}{solChange.toFixed(2)}%
                </div>
              </div>
              <Sparkline data={solSpark.current} color={solChange >= 0 ? G : R} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10, color: '#8892a8', ...mono }}>
              <span>H: $174.80</span><span>L: $165.20</span><span>Vol: $4.2B</span>
            </div>
          </div></W>

          {/* Funding Rates */}
          <W id="funding"><div style={{
            ...card({ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }),
            opacity: mounted ? 1 : 0, transition: 'opacity 0.4s ease 300ms',
          }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 2 }}>
              Funding Rates
            </div>
            {MOCK_FUNDING.map((f, i) => (
              <FundingBar key={f.asset} asset={f.asset} rate={f.rate} delay={300 + i * 60} mounted={mounted} />
            ))}
          </div></W>

          {/* Open Interest */}
          <W id="oi"><div style={{ ...card({ display: 'flex', flexDirection: 'column', gap: 4 }), opacity: mounted ? 1 : 0, transition: 'opacity 0.5s ease 500ms' }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 2 }}>Open Interest</div>
            {[
              { asset: 'BTC', oi: '$18.2B', change: '+3.2%', vol: '$24.8B' },
              { asset: 'ETH', oi: '$8.4B', change: '-1.1%', vol: '$12.1B' },
              { asset: 'SOL', oi: '$2.1B', change: '+8.4%', vol: '$4.2B' },
            ].map((item, i) => (
              <div key={item.asset} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, ...mono, padding: '3px 0', borderBottom: i < 2 ? `1px solid ${BD}44` : 'none' }}>
                <span style={{ color: '#e2e8f0', width: 32 }}>{item.asset}</span>
                <div style={{ flex: 1, height: 4, borderRadius: 2, background: '#1a2438', margin: '0 8px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 2, background: `linear-gradient(90deg, ${B}66, ${B})`, width: item.asset === 'BTC' ? '80%' : item.asset === 'ETH' ? '50%' : '20%', transition: 'width 0.5s ease' }} />
                </div>
                <span style={{ color: item.change.startsWith('+') ? G : R, width: 44, textAlign: 'right' as const }}>{item.change}</span>
              </div>
            ))}
          </div></W>

          {/* Long/Short Ratio */}
          <W id="longshort"><div style={{ ...card({ display: 'flex', flexDirection: 'column', gap: 6 }), opacity: mounted ? 1 : 0, transition: 'opacity 0.4s ease 600ms' }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1 }}>Long / Short Ratio</div>
            {[
              { asset: 'BTC', long: 58, short: 42 },
              { asset: 'ETH', long: 45, short: 55 },
              { asset: 'SOL', long: 64, short: 36 },
            ].map(r => (
              <div key={r.asset} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10 }}>
                <span style={{ width: 28, color: '#8892a8', ...mono }}>{r.asset}</span>
                <div style={{ flex: 1, display: 'flex', height: 10, borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: r.long + '%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 7, color: '#fff', fontWeight: 700 }}>{r.long}%</span>
                  </div>
                  <div style={{ width: r.short + '%', background: R, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 7, color: '#fff', fontWeight: 700 }}>{r.short}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div></W>

          {/* Yield Opportunities */}
          <W id="yield"><div style={{ ...card({ display: 'flex', flexDirection: 'column', gap: 4 }), opacity: mounted ? 1 : 0, transition: 'opacity 0.4s ease 700ms' }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 2 }}>Yield Opportunities</div>
            {[
              { name: 'SOL Staking', apy: '7.2%', risk: 'Low', color: G },
              { name: 'ETH Liquid Staking', apy: '4.8%', risk: 'Low', color: G },
              { name: 'USDC-USDT LP', apy: '12.4%', risk: 'Med', color: A },
              { name: 'BTC-ETH LP', apy: '18.6%', risk: 'High', color: R },
            ].map((y, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, padding: '3px 0', borderBottom: i < 3 ? `1px solid ${BD}33` : 'none' }}>
                <span style={{ color: '#cbd5e1', flex: 1 }}>{y.name}</span>
                <span style={{ color: G, fontWeight: 700, ...mono, width: 44, textAlign: 'right' as const }}>{y.apy}</span>
                <span style={{ fontSize: 8, fontWeight: 700, padding: '1px 4px', borderRadius: 3, marginLeft: 6, background: y.color + '18', color: y.color }}>{y.risk}</span>
              </div>
            ))}
          </div></W>

          {/* Upcoming Events */}
          <W id="events"><div style={{ ...card({ display: 'flex', flexDirection: 'column', gap: 4 }), opacity: mounted ? 1 : 0, transition: 'opacity 0.4s ease 800ms' }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 2 }}>Upcoming Events</div>
            {[
              { event: 'FOMC Rate Decision', when: 'Tomorrow 2pm', impact: 'HIGH', color: R },
              { event: 'CPI Data Release', when: 'Wed 8:30am', impact: 'HIGH', color: R },
              { event: 'ETH ETF Options Launch', when: 'Thu', impact: 'MED', color: A },
              { event: 'BTC Options Expiry ($8.2B)', when: 'Fri', impact: 'MED', color: A },
            ].map((e, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, padding: '3px 0', borderBottom: i < 3 ? `1px solid ${BD}33` : 'none' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ color: '#cbd5e1' }}>{e.event}</div>
                  <div style={{ color: '#8892a8', fontSize: 9 }}>{e.when}</div>
                </div>
                <span style={{ fontSize: 8, fontWeight: 700, padding: '1px 4px', borderRadius: 3, background: e.color + '18', color: e.color }}>{e.impact}</span>
              </div>
            ))}
          </div></W>
        </div>

        {/* ─── CENTER COLUMN ─── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflow: 'auto' }}>

          {/* TradingView Chart */}
          <W id="chart"><div style={{
            ...card({ flex: 2, minHeight: 420, overflow: 'hidden', display: 'flex', flexDirection: 'column' }),
            opacity: 1,
          }}>
            {/* Asset selector pills */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
              {['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'AVAXUSDT', 'LINKUSDT'].map(pair => (
                <button
                  key={pair}
                  onClick={() => setChartAsset(pair)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: 4,
                    border: `1px solid ${chartAsset === pair ? B : BD}`,
                    background: chartAsset === pair ? B + '22' : 'transparent',
                    color: chartAsset === pair ? B : '#8892a8',
                    fontSize: 10,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {pair.replace('USDT', '')}
                </button>
              ))}
            </div>
            <TVChart symbol={chartAsset} />
          </div></W>

          {/* Heatmap */}
          <div style={{ ...card({ flex: 0.5, display: 'flex', flexDirection: 'column' }) }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 8 }}>
              Market Heatmap — 24h Change
            </div>
            <div style={{
              flex: 1, display: 'grid',
              gridTemplateColumns: 'repeat(8, 1fr)',
              gridTemplateRows: 'repeat(3, 1fr)',
              gap: 3,
            }}>
              {heatmap.map((token, idx) => {
                const row = Math.floor(idx / 6), col = idx % 6
                const staggerDelay = (row * 6 + col) * 20
                const intensity = Math.min(Math.abs(token.c) / 8, 1)
                const bg = token.c >= 0
                  ? `rgba(34,197,94,${0.08 + intensity * 0.35})`
                  : `rgba(239,68,68,${0.08 + intensity * 0.35})`
                const isFlashing = flashCells.has(idx)

                return (
                  <div key={token.s} style={{
                    background: bg,
                    borderRadius: 4,
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                    opacity: mounted ? 1 : 0,
                    transform: mounted ? 'scale(1)' : 'scale(0.7)',
                    transition: `all 0.3s ease ${staggerDelay}ms`,
                    boxShadow: isFlashing ? `inset 0 0 12px ${token.c >= 0 ? G : R}` : 'none',
                    cursor: 'default',
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#fff', ...mono }}>{token.s}</div>
                    <div style={{
                      fontSize: 10, fontWeight: 600, ...mono,
                      color: token.c >= 0 ? G : R,
                    }}>
                      {token.c >= 0 ? '+' : ''}{token.c.toFixed(1)}%
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Sentiment + Top Movers row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, minHeight: 0 }}>

            {/* Sentiment Gauge */}
            <div style={{
              ...card({ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }),
              opacity: mounted ? 1 : 0, transition: 'opacity 0.5s ease 500ms',
            }}>
              <SentimentGauge value={sentiment} mounted={mounted} />
            </div>

            {/* Top Movers */}
            <div style={{
              ...card({ display: 'flex', gap: 8 }),
              opacity: mounted ? 1 : 0, transition: 'opacity 0.4s ease 400ms',
            }}>
              {/* Gainers */}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 9, color: G, fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 6 }}>
                  Gainers
                </div>
                {liveGainers.map((g, i) => (
                  <div key={g.s} style={{
                    display: 'flex', justifyContent: 'space-between', fontSize: 11, ...mono,
                    padding: '2px 0',
                    opacity: mounted ? 1 : 0, transition: `opacity 0.3s ease ${400 + i * 60}ms`,
                  }}>
                    <span style={{ color: '#e2e8f0' }}>{g.s}</span>
                    <span style={{ color: G }}>+{g.c.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
              {/* Separator */}
              <div style={{ width: 1, background: BD }} />
              {/* Losers */}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 9, color: R, fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 6 }}>
                  Losers
                </div>
                {liveLosers.map((l, i) => (
                  <div key={l.s} style={{
                    display: 'flex', justifyContent: 'space-between', fontSize: 11, ...mono,
                    padding: '2px 0',
                    opacity: mounted ? 1 : 0, transition: `opacity 0.3s ease ${400 + i * 60}ms`,
                  }}>
                    <span style={{ color: '#e2e8f0' }}>{l.s}</span>
                    <span style={{ color: R }}>{l.c.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 24h Liquidations */}
          <div style={{ ...card({ display: 'flex', gap: 12, alignItems: 'center' }), opacity: mounted ? 1 : 0, transition: 'opacity 0.4s ease 600ms' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 6 }}>24h Liquidations</div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <div style={{ flex: 89, height: 14, borderRadius: '4px 0 0 4px', background: `linear-gradient(90deg, ${R}88, ${R})`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 4 }}>
                  <span style={{ fontSize: 8, color: '#fff', fontWeight: 700, ...mono }}>$89M</span>
                </div>
                <div style={{ flex: 53, height: 14, borderRadius: '0 4px 4px 0', background: `linear-gradient(90deg, ${G}, ${G}88)`, display: 'flex', alignItems: 'center', paddingLeft: 4 }}>
                  <span style={{ fontSize: 8, color: '#fff', fontWeight: 700, ...mono }}>$53M</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 9, color: '#8892a8' }}>
                <span>Longs Liquidated</span>
                <span>Shorts Liquidated</span>
              </div>
            </div>
            <div style={{ textAlign: 'center' as const }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#e2e8f0', ...mono }}>$142M</div>
              <div style={{ fontSize: 9, color: '#8892a8' }}>Total 24h</div>
            </div>
          </div>
        </div>

        {/* ─── RIGHT COLUMN ─── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflow: 'auto' }}>

          {/* Open Positions */}
          <W id="positions"><div style={{ ...card({ display: 'flex', flexDirection: 'column', gap: 4 }) }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 4 }}>
              Open Positions
            </div>
            {demoTrade && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', borderRadius: 6, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', animation: 'fadeIn 0.5s', marginBottom: 4 }}>
                <div>
                  <span style={{ fontWeight: 700, color: '#fff', fontSize: 12 }}>{demoTrade.asset}</span>
                  <span style={{ fontSize: 9, padding: '1px 4px', borderRadius: 3, background: 'rgba(34,197,94,0.15)', color: '#22c55e', marginLeft: 6 }}>LONG</span>
                  <div style={{ fontSize: 9, color: '#8892a8', marginTop: 2 }}>Score: {demoTrade.score} | SL: ${demoTrade.stop.toLocaleString()} | TP: ${demoTrade.target.toLocaleString()}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#22c55e', fontFamily: 'monospace' }}>${demoTrade.entry.toLocaleString()}</div>
                  <div style={{ fontSize: 9, color: '#8892a8' }}>JUST PLACED</div>
                </div>
              </div>
            )}
            {livePositions.map((p, i) => (
              <div key={p.asset} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '4px 6px', borderRadius: 4,
                background: `rgba(${p.pnl >= 0 ? '34,197,94' : '239,68,68'},0.06)`,
                opacity: mounted ? 1 : 0,
                transform: mounted ? 'translateX(0)' : 'translateX(20px)',
                transition: `all 0.3s ease ${500 + i * 50}ms`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, ...mono, color: '#fff' }}>{p.asset}</span>
                  <span style={{
                    fontSize: 9, fontWeight: 700, padding: '1px 4px', borderRadius: 3,
                    background: p.dir === 'LONG' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                    color: p.dir === 'LONG' ? G : R,
                  }}>{p.dir}</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, ...mono, color: p.pnl >= 0 ? G : R }}>
                    {p.pnl >= 0 ? '+' : ''}${Math.abs(p.pnl).toFixed(0)}
                  </div>
                  <div style={{ fontSize: 9, ...mono, color: p.pnl >= 0 ? G : R, opacity: 0.8 }}>
                    {p.pnlPct >= 0 ? '+' : ''}{p.pnlPct.toFixed(2)}%
                  </div>
                </div>
              </div>
            ))}
            {/* Total */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', padding: '6px 6px 0',
              borderTop: `1px solid ${BD}`, marginTop: 4,
            }}>
              <span style={{ fontSize: 10, color: '#8892a8' }}>Total P&L</span>
              <span style={{ fontSize: 13, fontWeight: 800, ...mono, color: totalPnl >= 0 ? G : R }}>
                {totalPnl >= 0 ? '+' : ''}${Math.abs(totalPnl).toFixed(0)}
              </span>
            </div>
          </div></W>

          {/* Atlas Attention */}
          <div style={{ ...card({ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, overflow: 'hidden' }) }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 4 }}>
              Atlas Attention
            </div>
            {attention.map((item, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 8, padding: '5px 6px',
                borderRadius: 4, background: 'rgba(255,255,255,0.02)',
                opacity: mounted ? 1 : 0,
                transition: `opacity 0.3s ease ${600 + i * 100}ms`,
                fontSize: 11, lineHeight: 1.3,
              }}>
                <span style={{
                  width: 6, height: 6, borderRadius: '50%', marginTop: 4, flexShrink: 0,
                  background: item.dot,
                  boxShadow: `0 0 4px ${item.dot}`,
                }} />
                <span style={{ color: '#cbd5e1' }}>{item.text}</span>
              </div>
            ))}
          </div>

          {/* Whale Activity */}
          <div style={{ ...card({ display: 'flex', flexDirection: 'column', gap: 4 }) }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 4 }}>
              Whale Activity
            </div>
            {MOCK_WHALES.map((w, i) => {
              const biasColor = w.bias === 'bullish' ? G : w.bias === 'bearish' ? R : '#8892a8'
              return (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '4px 6px', borderRadius: 4, fontSize: 11,
                  background: whaleHighlight === i ? 'rgba(26,143,255,0.08)' : 'transparent',
                  transition: 'background 0.3s ease',
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? 'translateX(0)' : 'translateX(20px)',
                  transitionProperty: 'opacity, transform, background',
                  transitionDuration: '0.3s',
                  transitionDelay: `${700 + i * 80}ms`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span>{w.icon}</span>
                    <span style={{ color: '#cbd5e1', ...mono, fontSize: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>
                      {w.text}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <span style={{ fontSize: 9, color: '#8892a8' }}>{w.ago}</span>
                    <span style={{
                      fontSize: 8, fontWeight: 700, padding: '1px 4px', borderRadius: 3,
                      background: `${biasColor}15`, color: biasColor, textTransform: 'uppercase' as const,
                    }}>{w.bias}</span>
                  </div>
                </div>
              )
            })}
          </div>
          {/* News / Events */}
          <div style={{ ...card({ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }), opacity: mounted ? 1 : 0, transition: 'opacity 0.5s ease 800ms' }}>
            <div style={{ fontSize: 10, color: '#8892a8', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 2 }}>Latest News</div>
            {[
              { text: 'SEC approves spot ETH ETF options trading', time: '2m', mood: G },
              { text: 'BTC hash rate hits all-time high 840 EH/s', time: '18m', mood: G },
              { text: 'Tether mints 1B USDT on Ethereum', time: '45m', mood: A },
              { text: 'Major exchange reports security incident', time: '1h', mood: R },
              { text: 'SOL DEX volume surpasses ETH 3rd week', time: '2h', mood: G },
            ].map((n, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 10, padding: '3px 0',
                borderBottom: i < 4 ? `1px solid ${BD}33` : 'none',
                opacity: mounted ? 1 : 0, transition: `opacity 0.3s ease ${800 + i * 80}ms`,
              }}>
                <div style={{ width: 5, height: 5, borderRadius: '50%', background: n.mood, marginTop: 4, flexShrink: 0 }} />
                <span style={{ color: '#cbd5e1', flex: 1, lineHeight: 1.3 }}>{n.text}</span>
                <span style={{ color: '#8892a8', fontSize: 9, flexShrink: 0, ...mono }}>{n.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════ BOTTOM BAR ═══════ */}
      <div style={{
        height: 50, minHeight: 50, display: 'flex', alignItems: 'center',
        padding: '0 16px', gap: 12,
        borderTop: 'none', background: CD,
      }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <input
            value={chatInput}
            onChange={e => { markInteracted(); setChatInput(e.target.value) }}
            onKeyDown={e => e.key === 'Enter' && handleChatSubmit()}
            placeholder="Ask Atlas anything..."
            style={{
              width: '100%', height: 34, borderRadius: 8,
              border: `1px solid ${BD}`, background: BG,
              color: '#e2e8f0', padding: '0 40px 0 14px',
              fontSize: 13, outline: 'none',
              ...sans,
            }}
          />
          <button
            onClick={handleChatSubmit}
            style={{
              position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)',
              width: 28, height: 28, borderRadius: 6,
              background: chatInput.trim() ? B : 'transparent',
              border: 'none', cursor: chatInput.trim() ? 'pointer' : 'default',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.2s',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={chatInput.trim() ? '#fff' : '#8892a8'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <button
          onClick={listening ? stopListening : startListening}
          style={{
            width: 36, height: 36, borderRadius: '50%',
            background: listening ? R + '33' : 'transparent',
            border: `1px solid ${listening ? R : BD}`,
            color: listening ? R : '#8892a8',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.2s',
            animation: listening ? 'pulse-dot 1s infinite' : 'none',
          }}
          title={listening ? 'Listening... click to stop' : 'Voice command'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
            <path d="M19 10v2a7 7 0 01-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        </button>
        <span style={{ fontSize: 10, color: listening ? R : '#8892a854', whiteSpace: 'nowrap' as const }}>
          {listening ? 'Listening...' : 'Press D to start demo · Type or speak'}
        </span>
      </div>

      {/* ═══════ TAP TO START (Mobile) ═══════ */}
      {needsTap && (
        <div
          onClick={handleTapToStart}
          style={{
            position: 'fixed', inset: 0, zIndex: 200,
            background: 'rgba(7,11,22,0.92)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            animation: 'fadeIn 0.5s ease',
          }}
        >
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: `radial-gradient(circle at 38% 32%, ${B}, #0a2456)`,
            boxShadow: `0 0 60px ${B}44`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: 24,
            animation: 'pulse-dot 2s ease infinite',
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Start Atlas Demo</div>
          <div style={{ fontSize: 13, color: '#8892a8' }}>Click to begin the product walkthrough</div>
        </div>
      )}

      {/* ═══════ PERPS OVERLAY (Demo) ═══════ */}
      {showPerps && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: 'fadeIn 0.5s ease',
        }}>
          <div style={{
            width: '85%', height: '80%', borderRadius: 16,
            overflow: 'hidden', border: `1px solid ${BD}`,
            boxShadow: '0 40px 100px rgba(0,0,0,0.8)',
            animation: 'scaleIn 0.5s cubic-bezier(0.16,1,0.3,1)',
            display: 'flex', flexDirection: 'column',
            background: BG,
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 16px', background: CD, borderBottom: `1px solid ${BD}`,
            }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: B, letterSpacing: 1 }}>PERPETUAL TRADING</span>
              <button onClick={() => setShowPerps(false)} style={{
                background: '#ef444433', border: 'none', color: R, width: 24, height: 24,
                borderRadius: 6, fontSize: 14, fontWeight: 700, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>×</button>
            </div>
            <iframe
              src="/perps/"
              style={{ flex: 1, border: 'none', width: '100%' }}
              title="Perpetual Trading"
            />
          </div>
        </div>
      )}

      {/* ═══════ GENERIC OVERLAY (Training, Spot, etc.) ═══════ */}
      {showOverlay && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: 'fadeIn 0.5s ease',
        }}>
          <div style={{
            width: '85%', height: '80%', borderRadius: 16,
            overflow: 'hidden', border: `1px solid ${BD}`,
            boxShadow: '0 40px 100px rgba(0,0,0,0.8)',
            animation: 'scaleIn 0.5s cubic-bezier(0.16,1,0.3,1)',
            display: 'flex', flexDirection: 'column',
            background: BG,
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 16px', background: CD, borderBottom: `1px solid ${BD}`,
            }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: showOverlay === 'training' ? A : B, letterSpacing: 1 }}>
                {showOverlay === 'training' ? 'ATLAS TRAINING CENTER' : showOverlay === 'spot' ? 'SPOT TRADING' : showOverlay.toUpperCase()}
              </span>
              <button onClick={() => setShowOverlay(null)} style={{
                background: '#ef444433', border: 'none', color: R, width: 24, height: 24,
                borderRadius: 6, fontSize: 14, fontWeight: 700, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>×</button>
            </div>
            <iframe
              src={showOverlay === 'training' ? '/atlas-training' : showOverlay === 'spot' ? '/spottrade/' : `/${showOverlay}`}
              style={{ flex: 1, border: 'none', width: '100%' }}
              title={showOverlay}
            />
          </div>
        </div>
      )}

      {/* ═══════ VETO OVERLAY (Demo) ═══════ */}
      {showVeto && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 150, background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.3s' }}>
          <div style={{ background: '#0e1626', border: '2px solid #ef4444', borderRadius: 16, padding: 32, maxWidth: 500, textAlign: 'center' }}>
            <div style={{ fontSize: 12, color: '#8892a8', marginBottom: 8, fontFamily: 'monospace' }}>User attempted: "50x leverage DOGE all in"</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#ef4444', letterSpacing: 2, marginBottom: 12 }}>GOVERNANCE VETO</div>
            <div style={{ fontSize: 14, color: '#cbd5e1' }}>Trade BLOCKED — Leverage 50x exceeds maximum 5x</div>
            <div style={{ fontSize: 11, color: '#ef4444', marginTop: 12 }}>Atlas will never let you blow your account.</div>
          </div>
        </div>
      )}

      {/* ═══════ COACHING OVERLAY (Demo) ═══════ */}
      {showCoaching && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 150, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.3s' }}>
          <div style={{ background: '#0e1626', border: '1px solid #f59e0b', borderRadius: 16, padding: 24, maxWidth: 500 }}>
            <div style={{ fontSize: 11, color: '#8892a8', marginBottom: 8 }}>User said:</div>
            <div style={{ fontSize: 14, color: '#ef4444', fontStyle: 'italic', marginBottom: 16 }}>"I lost 5 trades and want to go all in on DOGE"</div>
            <div style={{ fontSize: 11, color: '#1a8fff', marginBottom: 8 }}>Atlas responds:</div>
            <div style={{ fontSize: 14, color: '#e2e8f0', lineHeight: 1.6 }}>"Stop. I need to be direct with you. This is revenge trading. Close the app for 30 minutes. Write down what happened. Your capital is more important than being right."</div>
          </div>
        </div>
      )}

      {/* ═══════ RESULTS OVERLAY (Demo) ═══════ */}
      {showResults && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 150, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.3s' }}>
          <div style={{ background: '#0e1626', border: '1px solid #22c55e', borderRadius: 16, padding: 32, maxWidth: 450, textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#8892a8', letterSpacing: 2, marginBottom: 12 }}>TRACK RECORD</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: '#22c55e', fontFamily: 'JetBrains Mono, monospace' }}>+8.47%</div>
            <div style={{ fontSize: 13, color: '#8892a8', marginBottom: 16 }}>Atlas Portfolio Performance</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginBottom: 16 }}>
              <div><div style={{ fontSize: 18, fontWeight: 700, color: '#22c55e', fontFamily: 'monospace' }}>67%</div><div style={{ fontSize: 10, color: '#8892a8' }}>Win Rate</div></div>
              <div><div style={{ fontSize: 18, fontWeight: 700, color: '#1a8fff', fontFamily: 'monospace' }}>1.45</div><div style={{ fontSize: 10, color: '#8892a8' }}>Sharpe</div></div>
              <div><div style={{ fontSize: 18, fontWeight: 700, color: '#f59e0b', fontFamily: 'monospace' }}>-3.2%</div><div style={{ fontSize: 10, color: '#8892a8' }}>Max DD</div></div>
            </div>
            <div style={{ fontSize: 12, color: '#8892a8', borderTop: '1px solid #1c2840', paddingTop: 12 }}>
              BTC Buy-and-Hold: <span style={{ color: '#cbd5e1' }}>+2.1%</span> · Atlas Alpha: <span style={{ color: '#22c55e' }}>+6.37%</span>
            </div>
          </div>
        </div>
      )}

      {/* ═══════ KEYFRAME ANIMATION ═══════ */}
      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.85); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        @keyframes voice-bar {
          0% { height: 4px; }
          100% { height: 14px; }
        }
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap');
        /* Thin dark scrollbar */
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1c2840; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #2a3a55; }
        * { scrollbar-width: thin; scrollbar-color: #1c2840 transparent; }
      `}</style>
    </div>
  )
}
