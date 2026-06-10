import { useState, useEffect, useRef, useCallback, createContext, useContext, ReactNode } from 'react'

/* ══════════════════════════════════════════════════════════════════
   ATLAS CANVAS V2 — Production rewrite
   Architecture: TileRegistry + SharedHeartbeat + 6-col grid +
                 multi-screen tabs + template gallery + localStorage
   ══════════════════════════════════════════════════════════════════ */

/* ── palette ── */
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840'

/* ══════════════════════════════════════════════════════════════════
   SECTION 1: Types
   ══════════════════════════════════════════════════════════════════ */

type TileSize = 'glance' | 'standard' | 'wide' | 'hero'
type TileCategory = 'price' | 'risk' | 'flow' | 'sentiment' | 'macro' | 'portfolio' | 'atlas' | 'tools'

interface TileDef {
  type: string
  title: string
  category: TileCategory
  defaultSize: TileSize
  allowedSizes: TileSize[]
  keywords: string[]
  render: (props: { data: any; config: any; spawning: boolean; asset?: string }) => JSX.Element
}

interface Tile {
  id: string
  type: string
  title: string
  size: TileSize
  gridX: number
  gridY: number
  config: any
  data?: any
  asset?: string
  spawned?: number
  spawning?: boolean
  screenId: string
}

interface Screen {
  id: string
  name: string
}

interface Template {
  id: string
  name: string
  description: string
  tiles: { type: string; size: TileSize; config: any }[]
}

interface HeartbeatStore {
  prices: Record<string, number>
  changes: Record<string, number>
  lastTick: number
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 2: Grid constants
   ══════════════════════════════════════════════════════════════════ */

const GRID_COLS = 6
const ROW_H = 200
const GRID_GAP = 12
const GRID_PAD = 20

const SIZE_GRID: Record<TileSize, { w: number; h: number }> = {
  glance:   { w: 2, h: 2 },
  standard: { w: 3, h: 3 },
  wide:     { w: 4, h: 3 },
  hero:     { w: 6, h: 4 },
}

function colWidth() {
  return Math.floor((window.innerWidth - GRID_PAD * 2 - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS)
}

function tilePixelPos(gridX: number, gridY: number): { left: number; top: number } {
  return {
    left: GRID_PAD + gridX * (colWidth() + GRID_GAP),
    top: GRID_PAD + gridY * (ROW_H + GRID_GAP),
  }
}

function tilePixelSize(size: TileSize): { width: number; height: number } {
  const cw = colWidth()
  const sg = SIZE_GRID[size]
  return {
    width: sg.w * cw + (sg.w - 1) * GRID_GAP,
    height: sg.h * ROW_H + (sg.h - 1) * GRID_GAP,
  }
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 3: Mock data (preserved from v1)
   ══════════════════════════════════════════════════════════════════ */

const MOCK_HEATMAP = [
  { s: 'BTC', c: 2.4 }, { s: 'ETH', c: -1.2 }, { s: 'SOL', c: 5.8 }, { s: 'BNB', c: 0.9 },
  { s: 'XRP', c: -0.4 }, { s: 'ADA', c: 3.1 }, { s: 'AVAX', c: -2.8 }, { s: 'DOT', c: 1.7 },
  { s: 'MATIC', c: -3.5 }, { s: 'LINK', c: 4.2 }, { s: 'UNI', c: -0.8 }, { s: 'ATOM', c: 2.1 },
  { s: 'LTC', c: 1.3 }, { s: 'FIL', c: -4.1 }, { s: 'NEAR', c: 6.3 }, { s: 'APT', c: -1.9 },
  { s: 'ARB', c: 3.7 }, { s: 'OP', c: 2.5 }, { s: 'SUI', c: 8.1 }, { s: 'SEI', c: -0.3 },
  { s: 'TIA', c: 4.8 }, { s: 'INJ', c: -2.2 }, { s: 'DOGE', c: 1.1 }, { s: 'PEPE', c: -5.6 },
]

const MOCK_POSITIONS = [
  { asset: 'BTC', dir: 'LONG', entry: 66800, current: 68150, size: 0.5 },
  { asset: 'ETH', dir: 'SHORT', entry: 3850, current: 3790, size: 4.2 },
  { asset: 'SOL', dir: 'LONG', entry: 158, current: 172.3, size: 28 },
  { asset: 'ARB', dir: 'SHORT', entry: 1.42, current: 1.38, size: 2200 },
]

const MOCK_WHALES = [
  { emoji: '\u{1F433}', amount: '2,400 BTC', dir: 'moved to Coinbase', ago: '12m' },
  { emoji: '\u{1F40B}', amount: '45,000 ETH', dir: 'withdrawn from Binance', ago: '28m' },
  { emoji: '\u{1F988}', amount: '$18M USDT', dir: 'minted on Tron', ago: '1h' },
  { emoji: '\u{1F433}', amount: '890K SOL', dir: 'staked on Marinade', ago: '2h' },
  { emoji: '\u{1F40B}', amount: '12,000 BTC', dir: 'moved to cold wallet', ago: '3h' },
]

const MOCK_NEWS = [
  { headline: 'SEC approves spot Ethereum ETF options trading', time: '2m', sentiment: 'positive' },
  { headline: 'Bitcoin hash rate hits new all-time high at 840 EH/s', time: '18m', sentiment: 'positive' },
  { headline: 'Tether treasury mints 1B USDT on Ethereum', time: '45m', sentiment: 'neutral' },
  { headline: 'Major exchange reports security incident', time: '1h', sentiment: 'negative' },
  { headline: 'Solana DEX volume surpasses Ethereum for third week', time: '2h', sentiment: 'positive' },
]

const MOCK_FUNDING = [
  { asset: 'BTC', rate: 0.012 }, { asset: 'ETH', rate: -0.008 },
  { asset: 'SOL', rate: 0.024 }, { asset: 'DOGE', rate: 0.031 },
  { asset: 'ARB', rate: -0.015 },
]

const MOCK_PNL = [
  { day: 'Mon', pnl: 340 }, { day: 'Tue', pnl: -120 }, { day: 'Wed', pnl: 580 },
  { day: 'Thu', pnl: 210 }, { day: 'Fri', pnl: -80 }, { day: 'Sat', pnl: 450 },
  { day: 'Sun', pnl: 190 },
]

const MOCK_GOALS = [
  { label: 'Weekly P&L Target', progress: 72, target: '$2,000' },
  { label: 'Win Rate Above 60%', progress: 64, target: '60%' },
  { label: 'Complete Risk Module', progress: 45, target: '10 lessons' },
]

const MOCK_CORR = [
  ['BTC', 'ETH', 'SOL', 'BNB', 'XRP'],
  [1.0, 0.87, 0.72, 0.65, 0.48],
  [0.87, 1.0, 0.78, 0.58, 0.42],
  [0.72, 0.78, 1.0, 0.51, 0.35],
  [0.65, 0.58, 0.51, 1.0, 0.55],
  [0.48, 0.42, 0.35, 0.55, 1.0],
]

const MOCK_LIQ_HEATMAP = [
  { price: 66000, longs: 120, shorts: 40, zone: '4h' },
  { price: 66500, longs: 80, shorts: 55, zone: '4h' },
  { price: 67000, longs: 200, shorts: 90, zone: '8h' },
  { price: 67500, longs: 45, shorts: 180, zone: '12h' },
  { price: 68000, longs: 30, shorts: 250, zone: '24h' },
  { price: 68500, longs: 15, shorts: 310, zone: '24h' },
  { price: 69000, longs: 10, shorts: 420, zone: '48h' },
  { price: 69500, longs: 5, shorts: 380, zone: '48h' },
]

const MOCK_OVERNIGHT = [
  { what: 'BTC broke above $68K resistance', impact: 'positive', time: '3:42 AM' },
  { what: 'ETH funding flipped negative', impact: 'neutral', time: '1:15 AM' },
  { what: 'SOL TVL hit new ATH at $8.2B', impact: 'positive', time: '11:30 PM' },
  { what: 'Major exchange hack — $14M drained', impact: 'negative', time: '2:08 AM' },
  { what: 'Fed minutes: dovish lean on rate path', impact: 'positive', time: '12:00 AM' },
]

const MOCK_ATTENTION = [
  { title: 'BTC shorts piling up at $69K', urgency: 9, category: 'liquidation' },
  { title: 'SOL/ETH ratio at 6-month high', urgency: 7, category: 'momentum' },
  { title: 'Funding divergence: DOGE vs market', urgency: 6, category: 'funding' },
  { title: 'Whale accumulation pattern on LINK', urgency: 8, category: 'flow' },
  { title: 'Unusual options activity on ETH', urgency: 7, category: 'derivatives' },
]

const MOCK_YIELDS = [
  { protocol: 'Aave V3', asset: 'USDC', apy: 8.2, risk: 'low', tvl: '$4.2B' },
  { protocol: 'Marinade', asset: 'SOL', apy: 7.8, risk: 'low', tvl: '$1.8B' },
  { protocol: 'GMX', asset: 'ETH', apy: 22.4, risk: 'medium', tvl: '$520M' },
  { protocol: 'Pendle', asset: 'stETH', apy: 15.6, risk: 'medium', tvl: '$380M' },
  { protocol: 'Drift', asset: 'SOL', apy: 34.1, risk: 'high', tvl: '$120M' },
]

/* ── asset data for asset_overview widget — all 19 assets ── */
const ASSET_DATA: Record<string, {
  price: number; change24h: number; change7d: number; volume: string;
  funding: number; oi: string; sentiment: 'bullish' | 'bearish' | 'neutral';
  miniChart: number[]; support: number; resistance: number; mcap: string;
}> = {
  BTC: { price: 68150, change24h: 2.4, change7d: 8.1, volume: '24.8B', funding: 0.012, oi: '18.2B', sentiment: 'bullish', miniChart: [64200, 65800, 66400, 65900, 67100, 67800, 68150], support: 65000, resistance: 70000, mcap: '1.34T' },
  ETH: { price: 3790, change24h: -1.2, change7d: 3.4, volume: '12.1B', funding: -0.008, oi: '8.4B', sentiment: 'neutral', miniChart: [3620, 3680, 3750, 3710, 3780, 3810, 3790], support: 3600, resistance: 3950, mcap: '456B' },
  SOL: { price: 172.30, change24h: 5.8, change7d: 12.3, volume: '4.2B', funding: 0.024, oi: '2.1B', sentiment: 'bullish', miniChart: [148, 155, 158, 162, 165, 170, 172.3], support: 155, resistance: 185, mcap: '76B' },
  BNB: { price: 612, change24h: 0.9, change7d: 2.1, volume: '1.8B', funding: 0.005, oi: '980M', sentiment: 'neutral', miniChart: [595, 598, 605, 602, 608, 610, 612], support: 580, resistance: 640, mcap: '94B' },
  XRP: { price: 0.52, change24h: -0.4, change7d: -1.8, volume: '1.2B', funding: -0.003, oi: '420M', sentiment: 'bearish', miniChart: [0.54, 0.53, 0.52, 0.53, 0.51, 0.52, 0.52], support: 0.48, resistance: 0.58, mcap: '28B' },
  ADA: { price: 0.48, change24h: 3.1, change7d: 5.6, volume: '680M', funding: 0.008, oi: '310M', sentiment: 'bullish', miniChart: [0.43, 0.44, 0.45, 0.46, 0.47, 0.47, 0.48], support: 0.42, resistance: 0.55, mcap: '17B' },
  AVAX: { price: 38.50, change24h: -2.8, change7d: -4.2, volume: '520M', funding: -0.012, oi: '280M', sentiment: 'bearish', miniChart: [41.2, 40.5, 39.8, 39.2, 38.9, 38.7, 38.5], support: 35, resistance: 42, mcap: '14B' },
  DOT: { price: 7.20, change24h: 1.7, change7d: 3.8, volume: '340M', funding: 0.004, oi: '190M', sentiment: 'neutral', miniChart: [6.8, 6.9, 7.0, 7.05, 7.1, 7.15, 7.2], support: 6.5, resistance: 8.0, mcap: '9.8B' },
  DOGE: { price: 0.162, change24h: 1.1, change7d: 4.5, volume: '890M', funding: 0.031, oi: '420M', sentiment: 'bullish', miniChart: [0.148, 0.152, 0.155, 0.158, 0.160, 0.161, 0.162], support: 0.14, resistance: 0.18, mcap: '23B' },
  LINK: { price: 18.40, change24h: 4.2, change7d: 9.1, volume: '780M', funding: 0.015, oi: '350M', sentiment: 'bullish', miniChart: [16.2, 16.8, 17.2, 17.5, 17.9, 18.2, 18.4], support: 16.0, resistance: 20.0, mcap: '10.8B' },
  MATIC: { price: 0.72, change24h: -3.5, change7d: -6.2, volume: '410M', funding: -0.018, oi: '220M', sentiment: 'bearish', miniChart: [0.78, 0.77, 0.76, 0.74, 0.73, 0.72, 0.72], support: 0.65, resistance: 0.82, mcap: '7.1B' },
  UNI: { price: 11.20, change24h: -0.8, change7d: 1.2, volume: '290M', funding: 0.002, oi: '160M', sentiment: 'neutral', miniChart: [10.8, 10.9, 11.0, 11.1, 11.15, 11.18, 11.2], support: 10.0, resistance: 12.5, mcap: '6.7B' },
  ATOM: { price: 9.80, change24h: 2.1, change7d: 4.8, volume: '260M', funding: 0.006, oi: '140M', sentiment: 'bullish', miniChart: [9.1, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8], support: 8.8, resistance: 11.0, mcap: '3.8B' },
  SUI: { price: 1.85, change24h: 8.1, change7d: 18.5, volume: '1.4B', funding: 0.035, oi: '680M', sentiment: 'bullish', miniChart: [1.42, 1.52, 1.60, 1.68, 1.75, 1.80, 1.85], support: 1.50, resistance: 2.10, mcap: '5.2B' },
  ARB: { price: 1.38, change24h: 3.7, change7d: 6.4, volume: '520M', funding: 0.009, oi: '290M', sentiment: 'bullish', miniChart: [1.25, 1.28, 1.30, 1.32, 1.35, 1.37, 1.38], support: 1.20, resistance: 1.55, mcap: '4.8B' },
  OP: { price: 2.65, change24h: 2.5, change7d: 5.2, volume: '380M', funding: 0.007, oi: '210M', sentiment: 'neutral', miniChart: [2.42, 2.48, 2.52, 2.55, 2.58, 2.62, 2.65], support: 2.30, resistance: 3.00, mcap: '3.2B' },
  NEAR: { price: 7.80, change24h: 6.3, change7d: 14.2, volume: '620M', funding: 0.022, oi: '340M', sentiment: 'bullish', miniChart: [6.4, 6.7, 7.0, 7.2, 7.4, 7.6, 7.8], support: 6.8, resistance: 9.0, mcap: '8.1B' },
  INJ: { price: 28.50, change24h: -2.2, change7d: -3.8, volume: '340M', funding: -0.010, oi: '180M', sentiment: 'bearish', miniChart: [30.2, 29.8, 29.5, 29.2, 29.0, 28.8, 28.5], support: 26.0, resistance: 32.0, mcap: '2.6B' },
  PEPE: { price: 0.0000118, change24h: -5.6, change7d: -8.2, volume: '1.1B', funding: -0.025, oi: '520M', sentiment: 'bearish', miniChart: [0.0000132, 0.0000128, 0.0000125, 0.0000122, 0.0000120, 0.0000119, 0.0000118], support: 0.0000100, resistance: 0.0000145, mcap: '4.9B' },
}

const KNOWN_ASSETS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'AVAX', 'DOT', 'DOGE', 'LINK', 'MATIC', 'UNI', 'ATOM', 'SUI', 'ARB', 'OP', 'NEAR', 'INJ', 'PEPE', 'LTC', 'FIL', 'APT', 'SEI', 'TIA']

const ASSET_ALIASES: Record<string, string> = {
  bitcoin: 'BTC', ethereum: 'ETH', solana: 'SOL', dogecoin: 'DOGE',
  chainlink: 'LINK', polygon: 'MATIC', uniswap: 'UNI', cosmos: 'ATOM',
  avalanche: 'AVAX', polkadot: 'DOT', arbitrum: 'ARB', optimism: 'OP',
  injective: 'INJ', litecoin: 'LTC', filecoin: 'FIL', aptos: 'APT',
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 4: Shared Heartbeat Context
   ══════════════════════════════════════════════════════════════════ */

const HeartbeatContext = createContext<HeartbeatStore>({
  prices: {},
  changes: {},
  lastTick: 0,
})

function HeartbeatProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<HeartbeatStore>(() => {
    const prices: Record<string, number> = {}
    const changes: Record<string, number> = {}
    for (const [sym, ad] of Object.entries(ASSET_DATA)) {
      prices[sym] = ad.price
      changes[sym] = ad.change24h
    }
    return { prices, changes, lastTick: Date.now() }
  })

  useEffect(() => {
    const iv = setInterval(() => {
      setStore(prev => {
        const np: Record<string, number> = { ...prev.prices }
        const nc: Record<string, number> = { ...prev.changes }
        for (const sym of Object.keys(np)) {
          const jitter = (Math.random() - 0.5) * 0.004 // +/- 0.2%
          np[sym] = np[sym] * (1 + jitter)
          nc[sym] = nc[sym] + (Math.random() - 0.5) * 0.1
        }
        return { prices: np, changes: nc, lastTick: Date.now() }
      })
    }, 3000)
    return () => clearInterval(iv)
  }, [])

  return (
    <HeartbeatContext.Provider value={store}>
      {children}
    </HeartbeatContext.Provider>
  )
}

function useHeartbeat() {
  return useContext(HeartbeatContext)
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 5: CountUp component (preserved from v1)
   ══════════════════════════════════════════════════════════════════ */

function CountUp({ target, prefix = '', suffix = '', decimals = 2, duration = 500 }: {
  target: number; prefix?: string; suffix?: string; decimals?: number; duration?: number
}) {
  const [display, setDisplay] = useState(0)
  const frameRef = useRef<number>(0)
  const startRef = useRef<number>(0)

  useEffect(() => {
    startRef.current = performance.now()
    const animate = (now: number) => {
      const elapsed = now - startRef.current
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(target * eased)
      if (progress < 1) frameRef.current = requestAnimationFrame(animate)
    }
    frameRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frameRef.current)
  }, [target, duration])

  const formatted = Math.abs(target) < 0.01
    ? display.toFixed(Math.max(decimals, 7))
    : display.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

  return <span>{prefix}{formatted}{suffix}</span>
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 6: Tile render functions (all widgets from v1 + new ones)
   ══════════════════════════════════════════════════════════════════ */

function RenderPriceCard({ data, spawning }: { data: any; spawning: boolean }) {
  const hb = useHeartbeat()
  const sym = data?.symbol || 'BTC'
  const price = hb.prices[sym] ?? data?.price ?? 0
  const change = hb.changes[sym] ?? data?.change ?? 0
  const up = change >= 0
  const pts = data?.prices || [0, 0, 0, 0, 0]
  const min = Math.min(...pts), max = Math.max(...pts)
  const norm = pts.map((p: number) => 30 - ((p - min) / (max - min || 1)) * 28)
  return (
    <div>
      <div style={{ fontSize: 13, color: '#8892a4', fontFamily: 'Inter', marginBottom: 4 }}>{sym}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: '#fff', fontFamily: 'JetBrains Mono, monospace' }}>
        ${price.toLocaleString(undefined, { maximumFractionDigits: price < 1 ? 6 : 0 })}
      </div>
      <div style={{ fontSize: 14, color: up ? G : R, fontWeight: 600, marginTop: 2 }}>
        {up ? '+' : ''}{change.toFixed(1)}% 24h
      </div>
      <svg width="100%" height="36" viewBox="0 0 100 36" style={{ marginTop: 8, opacity: 0.7 }}>
        {norm.map((y: number, i: number) => i > 0 ? (
          <line key={i} x1={(i - 1) * 25} y1={norm[i - 1]} x2={i * 25} y2={y}
            stroke={up ? G : R} strokeWidth={2} />
        ) : null)}
        {norm.map((y: number, i: number) => (
          <circle key={'d' + i} cx={i * 25} cy={y} r={3} fill={up ? G : R} />
        ))}
      </svg>
    </div>
  )
}

function RenderPriceChart({ data, spawning }: { data: any; spawning: boolean }) {
  const pts = data?.points || [0, 0, 0, 0, 0, 0, 0]
  const min = Math.min(...pts), max = Math.max(...pts)
  const norm = pts.map((p: number) => 120 - ((p - min) / (max - min || 1)) * 110)
  const pathD = norm.map((y: number, i: number) => `${i === 0 ? 'M' : 'L'}${i * 58},${y}`).join(' ')
  return (
    <div>
      <div style={{ fontSize: 13, color: '#8892a4', marginBottom: 6 }}>{data?.symbol || 'BTC'} -- 7 Day</div>
      <svg width="100%" height="130" viewBox="0 0 350 130" style={{ marginBottom: 8 }}>
        <defs>
          <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={B} stopOpacity="0.3" />
            <stop offset="100%" stopColor={B} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={pathD + ` L348,130 L0,130 Z`} fill="url(#cg)" />
        <path d={pathD} fill="none" stroke={B} strokeWidth={2}
          strokeDasharray={spawning ? '1000' : 'none'}
          style={spawning ? { animation: 'chartDraw 800ms ease-out forwards', animationDelay: '200ms' } : {}}
        />
        {norm.map((y: number, i: number) => (
          <circle key={i} cx={i * 58} cy={y} r={3} fill={B} />
        ))}
      </svg>
      <div style={{ display: 'flex', gap: 16, fontSize: 11, color: '#8892a4', fontFamily: 'JetBrains Mono, monospace' }}>
        <span>H <span style={{ color: G }}>${data?.high?.toLocaleString()}</span></span>
        <span>L <span style={{ color: R }}>${data?.low?.toLocaleString()}</span></span>
        <span>Vol <span style={{ color: '#fff' }}>{data?.vol}</span></span>
      </div>
    </div>
  )
}

function RenderHeatmap({ spawning }: { spawning: boolean }) {
  const hb = useHeartbeat()
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
      {MOCK_HEATMAP.map((t, index) => {
        const change = hb.changes[t.s] ?? t.c
        const bg = change > 3 ? '#166534' : change > 0 ? '#14532d80' : change > -3 ? '#7f1d1d80' : '#991b1b'
        return (
          <div key={t.s} style={{
            background: bg, borderRadius: 4, padding: '8px 4px', textAlign: 'center',
            ...(spawning ? {
              animation: `cellGrow 400ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards`,
              animationDelay: `${index * 30}ms`,
              opacity: 0,
              transform: 'scale(0)',
            } : {}),
          }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#fff' }}>{t.s}</div>
            <div style={{ fontSize: 10, color: change >= 0 ? G : R, fontWeight: 600 }}>
              {change > 0 ? '+' : ''}{change.toFixed(1)}%
            </div>
          </div>
        )
      })}
    </div>
  )
}

function RenderPortfolio() {
  const alloc = [
    { label: 'BTC', pct: 40, color: '#f7931a' },
    { label: 'ETH', pct: 15, color: '#627eea' },
    { label: 'SOL', pct: 20, color: '#9945ff' },
    { label: 'Cash', pct: 15, color: G },
    { label: 'Other', pct: 10, color: '#6b7280' },
  ]
  return (
    <div>
      <div style={{ display: 'flex', height: 18, borderRadius: 6, overflow: 'hidden', marginBottom: 12 }}>
        {alloc.map(a => <div key={a.label} style={{ width: a.pct + '%', background: a.color }} />)}
      </div>
      {alloc.map(a => (
        <div key={a.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontSize: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: a.color }} />
          <span style={{ color: '#c9d1d9' }}>{a.label}</span>
          <span style={{ marginLeft: 'auto', color: '#fff', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>{a.pct}%</span>
        </div>
      ))}
      <div style={{ marginTop: 8, fontSize: 11, color: '#8892a4' }}>Total value: <span style={{ color: '#fff', fontWeight: 600 }}>$124,580</span></div>
    </div>
  )
}

function RenderPositions() {
  const hb = useHeartbeat()
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {MOCK_POSITIONS.map((p, i) => {
        const current = hb.prices[p.asset] ?? p.current
        const pnl = p.dir === 'LONG' ? (current - p.entry) * p.size : (p.entry - current) * p.size
        const up = pnl >= 0
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', background: '#0d1320', borderRadius: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#fff', width: 40 }}>{p.asset}</span>
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
              background: p.dir === 'LONG' ? '#166534' : '#7f1d1d',
              color: p.dir === 'LONG' ? G : R,
            }}>{p.dir}</span>
            <span style={{ fontSize: 11, color: '#8892a4', fontFamily: 'JetBrains Mono, monospace' }}>${p.entry.toLocaleString()}</span>
            <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 600, color: up ? G : R, fontFamily: 'JetBrains Mono, monospace' }}>
              {up ? '+' : ''}{Math.abs(pnl) >= 1000 ? '$' + pnl.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '$' + pnl.toFixed(2)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function RenderTradeForm() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <select style={{ background: '#0d1320', border: `1px solid ${BD}`, color: '#fff', borderRadius: 6, padding: '6px 8px', fontSize: 12 }}>
        <option>BTC / USD</option><option>ETH / USD</option><option>SOL / USD</option>
      </select>
      <div style={{ display: 'flex', gap: 4 }}>
        <button style={{ flex: 1, padding: '8px', borderRadius: 6, border: 'none', background: '#166534', color: G, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>LONG</button>
        <button style={{ flex: 1, padding: '8px', borderRadius: 6, border: 'none', background: '#7f1d1d', color: R, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>SHORT</button>
      </div>
      <input placeholder="Size (USD)" style={{ background: '#0d1320', border: `1px solid ${BD}`, color: '#fff', borderRadius: 6, padding: '6px 8px', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }} />
      <button style={{ padding: '10px', borderRadius: 6, border: 'none', background: B, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Submit Order</button>
    </div>
  )
}

function RenderRiskDashboard() {
  const score = 62
  const risks = [
    { label: 'Position', value: 45, color: G },
    { label: 'Portfolio', value: 68, color: A },
    { label: 'Market', value: 55, color: B },
    { label: 'Emotional', value: 30, color: '#8b5cf6' },
  ]
  const scoreColor = score > 70 ? R : score > 40 ? A : G
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <svg width="64" height="64" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="28" fill="none" stroke={BD} strokeWidth={4} />
          <circle cx="32" cy="32" r="28" fill="none" stroke={scoreColor} strokeWidth={4}
            strokeDasharray={`${score * 1.76} 176`} strokeLinecap="round"
            transform="rotate(-90 32 32)" />
          <text x="32" y="36" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{score}</text>
        </svg>
        <div>
          <div style={{ fontSize: 13, color: '#8892a4' }}>Composite Risk</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: scoreColor }}>{score > 70 ? 'HIGH' : score > 40 ? 'MODERATE' : 'LOW'}</div>
        </div>
      </div>
      {risks.map(r => (
        <div key={r.label} style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#8892a4', marginBottom: 2 }}>
            <span>{r.label}</span><span style={{ color: r.color }}>{r.value}/100</span>
          </div>
          <div style={{ height: 4, background: BD, borderRadius: 2 }}>
            <div style={{ height: 4, width: r.value + '%', background: r.color, borderRadius: 2 }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function RenderCorrelationMatrix() {
  const labels = MOCK_CORR[0] as string[]
  const data = MOCK_CORR.slice(1) as number[][]
  const cellColor = (v: number) => v >= 0.8 ? R : v >= 0.5 ? A : G
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: `40px repeat(5, 1fr)`, gap: 2 }}>
        <div />
        {labels.map(l => <div key={l} style={{ fontSize: 10, color: '#8892a4', textAlign: 'center', fontWeight: 600 }}>{l}</div>)}
        {data.map((row, ri) => (
          <div key={ri} style={{ display: 'contents' }}>
            <div style={{ fontSize: 10, color: '#8892a4', fontWeight: 600, display: 'flex', alignItems: 'center' }}>{labels[ri]}</div>
            {row.map((v, ci) => (
              <div key={ri + '-' + ci} style={{
                background: ri === ci ? '#1a2538' : cellColor(v) + '30',
                color: ri === ci ? '#8892a4' : cellColor(v),
                fontSize: 10, fontWeight: 600, textAlign: 'center', padding: '4px 0', borderRadius: 3,
                fontFamily: 'JetBrains Mono, monospace',
              }}>{v.toFixed(2)}</div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function RenderSentimentGauge() {
  const value = 68
  const angle = -90 + (value / 100) * 180
  return (
    <div style={{ textAlign: 'center' }}>
      <svg width="200" height="110" viewBox="0 0 200 110">
        <defs>
          <linearGradient id="sg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={R} />
            <stop offset="50%" stopColor={A} />
            <stop offset="100%" stopColor={G} />
          </linearGradient>
        </defs>
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="url(#sg)" strokeWidth={10} strokeLinecap="round" />
        <line x1="100" y1="100" x2={100 + 60 * Math.cos(angle * Math.PI / 180)} y2={100 + 60 * Math.sin(angle * Math.PI / 180)}
          stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        <circle cx="100" cy="100" r="4" fill="#fff" />
        <text x="20" y="108" fontSize="9" fill={R}>Fear</text>
        <text x="91" y="80" fontSize="9" fill={A}>Neutral</text>
        <text x="165" y="108" fontSize="9" fill={G}>Greed</text>
      </svg>
      <div style={{ fontSize: 22, fontWeight: 700, color: A, fontFamily: 'JetBrains Mono, monospace', marginTop: -4 }}>{value}</div>
      <div style={{ fontSize: 11, color: '#8892a4' }}>Greed Zone</div>
    </div>
  )
}

function RenderWhaleActivity() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {MOCK_WHALES.map((w, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
          <span style={{ fontSize: 16 }}>{w.emoji}</span>
          <span style={{ color: '#fff', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>{w.amount}</span>
          <span style={{ color: '#8892a4', flex: 1 }}>{w.dir}</span>
          <span style={{ color: '#6b7280', fontSize: 10 }}>{w.ago}</span>
        </div>
      ))}
    </div>
  )
}

function RenderFundingRates() {
  const maxRate = Math.max(...MOCK_FUNDING.map(f => Math.abs(f.rate)))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {MOCK_FUNDING.map(f => {
        const pct = (Math.abs(f.rate) / maxRate) * 100
        const positive = f.rate >= 0
        return (
          <div key={f.asset}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
              <span style={{ color: '#c9d1d9', fontWeight: 600 }}>{f.asset}</span>
              <span style={{ color: positive ? G : R, fontFamily: 'JetBrains Mono, monospace' }}>
                {positive ? '+' : ''}{f.rate.toFixed(3)}%
              </span>
            </div>
            <div style={{ height: 4, background: BD, borderRadius: 2, position: 'relative' as const }}>
              <div style={{
                position: 'absolute' as const,
                height: 4, borderRadius: 2,
                background: positive ? G : R,
                width: pct + '%',
                ...(positive ? { left: '50%' } : { right: '50%' }),
              }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function RenderResearch({ data }: { data: any }) {
  return (
    <div>
      <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 8 }}>{data?.asset || 'BTC'} Research</div>
      <div style={{ fontSize: 12, color: '#c9d1d9', lineHeight: 1.6, marginBottom: 12 }}>
        Post-halving supply shock continues. Institutional demand through ETFs absorbing 10x daily issuance.
        On-chain metrics show long-term holders at all-time high conviction. Network hash rate record signals miner confidence.
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: G, fontWeight: 700, marginBottom: 4 }}>BULL CASE</div>
          <div style={{ fontSize: 11, color: '#8892a4' }}>Supply shock + ETF demand</div>
          <div style={{ fontSize: 11, color: '#8892a4' }}>Macro tailwinds (rate cuts)</div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: R, fontWeight: 700, marginBottom: 4 }}>BEAR CASE</div>
          <div style={{ fontSize: 11, color: '#8892a4' }}>Regulatory uncertainty</div>
          <div style={{ fontSize: 11, color: '#8892a4' }}>Miner capitulation risk</div>
        </div>
      </div>
      <div style={{ fontSize: 11, color: '#8892a4' }}>Confidence: <span style={{ color: G, fontWeight: 700 }}>78/100</span></div>
    </div>
  )
}

function RenderComparison({ data }: { data?: any }) {
  const hb = useHeartbeat()
  const syms = data?.assets || ['BTC', 'ETH']
  const assets = syms.map((s: string) => {
    const ad = ASSET_DATA[s]
    const price = hb.prices[s] ?? ad?.price ?? 0
    return ad
      ? { symbol: s, price, d1: hb.changes[s] ?? ad.change24h, d7: ad.change7d, mcap: ad.mcap, vol: ad.volume }
      : { symbol: s, price: 0, d1: 0, d7: 0, mcap: '--', vol: '--' }
  })
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: '4px 8px', fontSize: 12 }}>
      <div />
      {assets.map((a: any) => <div key={a.symbol} style={{ textAlign: 'center', fontWeight: 700, color: '#fff', fontSize: 14 }}>{a.symbol}</div>)}
      <div style={{ color: '#8892a4' }}>Price</div>
      {assets.map((a: any) => <div key={a.symbol} style={{ textAlign: 'center', color: '#fff', fontFamily: 'JetBrains Mono, monospace' }}>${a.price.toLocaleString(undefined, { maximumFractionDigits: a.price < 1 ? 4 : 0 })}</div>)}
      <div style={{ color: '#8892a4' }}>24h</div>
      {assets.map((a: any) => <div key={a.symbol} style={{ textAlign: 'center', color: a.d1 >= 0 ? G : R, fontWeight: 600 }}>{a.d1 > 0 ? '+' : ''}{a.d1.toFixed(1)}%</div>)}
      <div style={{ color: '#8892a4' }}>7d</div>
      {assets.map((a: any) => <div key={a.symbol} style={{ textAlign: 'center', color: a.d7 >= 0 ? G : R, fontWeight: 600 }}>{a.d7 > 0 ? '+' : ''}{a.d7}%</div>)}
      <div style={{ color: '#8892a4' }}>MCap</div>
      {assets.map((a: any) => <div key={a.symbol} style={{ textAlign: 'center', color: '#fff' }}>${a.mcap}</div>)}
      <div style={{ color: '#8892a4' }}>Volume</div>
      {assets.map((a: any) => <div key={a.symbol} style={{ textAlign: 'center', color: '#fff' }}>${a.vol}</div>)}
      <div style={{ color: A, fontWeight: 600 }}>Winner</div>
      <div style={{ textAlign: 'center', color: G, fontWeight: 700 }}>&#x2713;</div>
      <div />
    </div>
  )
}

function RenderNewsFeed() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {MOCK_NEWS.map((n, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%', marginTop: 5, flexShrink: 0,
            background: n.sentiment === 'positive' ? G : n.sentiment === 'negative' ? R : '#6b7280',
          }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: '#c9d1d9', lineHeight: 1.4 }}>{n.headline}</div>
            <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{n.time} ago</div>
          </div>
        </div>
      ))}
    </div>
  )
}

function RenderCoaching() {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: G }} />
        <span style={{ fontSize: 11, color: G, fontWeight: 600 }}>CALM & FOCUSED</span>
      </div>
      <div style={{ fontSize: 12, color: '#c9d1d9', lineHeight: 1.7 }}>
        Your recent performance shows good discipline on entries, but you are exiting winners too early.
        On trending days, consider trailing your stop instead of taking profit at the first target.
        Your average winner-to-loser ratio is 1.2:1 -- aim for 2:1 by letting runners breathe.
      </div>
      <div style={{ marginTop: 10, padding: '6px 10px', background: '#166534', borderRadius: 6, fontSize: 11, color: G }}>
        Tip: Set alerts at key levels instead of watching the chart.
      </div>
    </div>
  )
}

function RenderPnlChart() {
  const maxAbs = Math.max(...MOCK_PNL.map(d => Math.abs(d.pnl)))
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 100, marginBottom: 8 }}>
        {MOCK_PNL.map(d => {
          const h = (Math.abs(d.pnl) / maxAbs) * 80
          const positive = d.pnl >= 0
          return (
            <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ fontSize: 9, color: positive ? G : R, fontFamily: 'JetBrains Mono, monospace', marginBottom: 2 }}>
                {positive ? '+' : ''}{d.pnl}
              </div>
              <div style={{ width: '100%', height: h, borderRadius: 3, background: positive ? G : R, opacity: 0.8 }} />
            </div>
          )
        })}
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {MOCK_PNL.map(d => (
          <div key={d.day} style={{ flex: 1, textAlign: 'center', fontSize: 9, color: '#6b7280' }}>{d.day}</div>
        ))}
      </div>
      <div style={{ marginTop: 8, fontSize: 11, color: '#8892a4', textAlign: 'center' }}>
        Net: <span style={{ color: G, fontWeight: 700 }}>+$1,570</span>
      </div>
    </div>
  )
}

function RenderGoalTracker() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {MOCK_GOALS.map(g => (
        <div key={g.label}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
            <span style={{ color: '#c9d1d9' }}>{g.label}</span>
            <span style={{ color: g.progress >= 70 ? G : g.progress >= 40 ? A : R, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>{g.progress}%</span>
          </div>
          <div style={{ height: 6, background: BD, borderRadius: 3 }}>
            <div style={{
              height: 6, borderRadius: 3, transition: 'width 0.5s ease',
              width: g.progress + '%',
              background: g.progress >= 70 ? G : g.progress >= 40 ? A : R,
            }} />
          </div>
          <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>Target: {g.target}</div>
        </div>
      ))}
    </div>
  )
}

function RenderAssetOverview({ data, spawning }: { data: any; spawning: boolean; asset?: string }) {
  const hb = useHeartbeat()
  const ad = data
  if (!ad) return <div style={{ color: '#8892a4' }}>No data available</div>

  // Find symbol from asset data to get heartbeat prices
  const sym = Object.entries(ASSET_DATA).find(([_, v]) => v === ad)?.[0] || ''
  const price = hb.prices[sym] || ad.price
  const change24h = hb.changes[sym] ?? ad.change24h

  const up24 = change24h >= 0
  const up7d = ad.change7d >= 0
  const sentimentColor = ad.sentiment === 'bullish' ? G : ad.sentiment === 'bearish' ? R : A
  const pts = ad.miniChart || [0, 0, 0, 0, 0, 0, 0]
  const min = Math.min(...pts), max = Math.max(...pts)
  const norm = pts.map((p: number) => 55 - ((p - min) / (max - min || 1)) * 50)
  const pathD = norm.map((y: number, i: number) => `${i === 0 ? 'M' : 'L'}${i * 55},${y}`).join(' ')

  return (
    <div>
      <div style={{ fontSize: 32, fontWeight: 700, color: '#fff', fontFamily: 'JetBrains Mono, monospace', marginBottom: 4 }}>
        <CountUp target={price} prefix="$" decimals={price < 1 ? 4 : price < 100 ? 2 : 0} />
      </div>
      <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
        <div>
          <span style={{ fontSize: 10, color: '#6b7280' }}>24h </span>
          <span style={{ fontSize: 14, fontWeight: 600, color: up24 ? G : R }}>
            {up24 ? '+' : ''}{change24h.toFixed(1)}%
          </span>
        </div>
        <div>
          <span style={{ fontSize: 10, color: '#6b7280' }}>7d </span>
          <span style={{ fontSize: 14, fontWeight: 600, color: up7d ? G : R }}>
            {up7d ? '+' : ''}{ad.change7d}%
          </span>
        </div>
      </div>
      <svg width="100%" height="60" viewBox="0 0 330 60" style={{ marginBottom: 10 }}>
        <defs>
          <linearGradient id={`aoGrad_${sym}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={up24 ? G : R} stopOpacity="0.2" />
            <stop offset="100%" stopColor={up24 ? G : R} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={pathD + ' L330,60 L0,60 Z'} fill={`url(#aoGrad_${sym})`} />
        <path d={pathD} fill="none" stroke={up24 ? G : R} strokeWidth={2}
          strokeDasharray={spawning ? '1000' : 'none'}
          style={spawning ? { animation: 'chartDraw 800ms ease-out forwards', animationDelay: '300ms' } : {}}
        />
      </svg>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 2 }}>VOLUME</div>
          <div style={{ fontSize: 13, color: '#fff', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>${ad.volume}</div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 2 }}>OPEN INTEREST</div>
          <div style={{ fontSize: 13, color: '#fff', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>${ad.oi}</div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 2 }}>FUNDING RATE</div>
          <div style={{ fontSize: 13, color: ad.funding >= 0 ? G : R, fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
            {ad.funding >= 0 ? '+' : ''}{ad.funding.toFixed(3)}%
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 2 }}>SENTIMENT</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: sentimentColor }} />
            <span style={{ fontSize: 13, color: sentimentColor, fontWeight: 600, textTransform: 'uppercase' }}>{ad.sentiment}</span>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, padding: '8px 10px', background: '#0d1320', borderRadius: 6 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 9, color: G, fontWeight: 700, marginBottom: 2 }}>SUPPORT</div>
          <div style={{ fontSize: 12, color: '#fff', fontFamily: 'JetBrains Mono, monospace' }}>${ad.support?.toLocaleString()}</div>
        </div>
        <div style={{ width: 1, background: BD }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 9, color: R, fontWeight: 700, marginBottom: 2 }}>RESISTANCE</div>
          <div style={{ fontSize: 12, color: '#fff', fontFamily: 'JetBrains Mono, monospace' }}>${ad.resistance?.toLocaleString()}</div>
        </div>
      </div>
    </div>
  )
}

/* ── NEW tile renderers ── */

function RenderLiqHeatmap({ spawning }: { spawning: boolean }) {
  const maxVal = Math.max(...MOCK_LIQ_HEATMAP.flatMap(r => [r.longs, r.shorts]))
  return (
    <div>
      <div style={{ fontSize: 11, color: '#8892a4', marginBottom: 8 }}>BTC Liquidation Clusters</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {MOCK_LIQ_HEATMAP.map((row, idx) => {
          const longPct = (row.longs / maxVal) * 100
          const shortPct = (row.shorts / maxVal) * 100
          return (
            <div key={idx} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              ...(spawning ? {
                animation: `cellGrow 400ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards`,
                animationDelay: `${idx * 50}ms`,
                opacity: 0, transform: 'scale(0)',
              } : {}),
            }}>
              <span style={{ fontSize: 10, color: '#8892a4', fontFamily: 'JetBrains Mono, monospace', width: 52, textAlign: 'right' }}>
                ${row.price.toLocaleString()}
              </span>
              <div style={{ flex: 1, display: 'flex', height: 16, gap: 2 }}>
                <div style={{
                  width: longPct + '%', height: '100%', borderRadius: 2,
                  background: `linear-gradient(90deg, ${G}20, ${G}80)`,
                }} />
                <div style={{
                  width: shortPct + '%', height: '100%', borderRadius: 2,
                  background: `linear-gradient(90deg, ${R}80, ${R}20)`,
                }} />
              </div>
              <span style={{ fontSize: 9, color: '#6b7280', width: 24, textAlign: 'right' }}>{row.zone}</span>
            </div>
          )
        })}
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 10 }}>
        <span style={{ color: G }}>Longs liquidated</span>
        <span style={{ color: R }}>Shorts liquidated</span>
      </div>
    </div>
  )
}

function RenderOvernightRecap() {
  return (
    <div>
      <div style={{ fontSize: 11, color: '#8892a4', marginBottom: 8 }}>While you were away...</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {MOCK_OVERNIGHT.map((item, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%', marginTop: 5, flexShrink: 0,
              background: item.impact === 'positive' ? G : item.impact === 'negative' ? R : A,
            }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: '#c9d1d9', lineHeight: 1.4 }}>{item.what}</div>
              <div style={{ fontSize: 10, color: '#6b7280', marginTop: 1 }}>{item.time}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function RenderAtlasAttention() {
  return (
    <div>
      <div style={{ fontSize: 11, color: '#8892a4', marginBottom: 8 }}>Ranked by urgency</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {MOCK_ATTENTION.map((item, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', background: '#0d1320', borderRadius: 6 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: item.urgency >= 8 ? R + '30' : item.urgency >= 6 ? A + '30' : B + '30',
              color: item.urgency >= 8 ? R : item.urgency >= 6 ? A : B,
              fontSize: 12, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace',
            }}>{item.urgency}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: '#c9d1d9', lineHeight: 1.3 }}>{item.title}</div>
              <div style={{ fontSize: 10, color: '#6b7280', marginTop: 1, textTransform: 'uppercase', letterSpacing: 0.5 }}>{item.category}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function RenderYieldOpportunities() {
  const riskColor = (r: string) => r === 'low' ? G : r === 'medium' ? A : R
  return (
    <div>
      <div style={{ fontSize: 11, color: '#8892a4', marginBottom: 8 }}>Sorted by risk-adjusted return</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {MOCK_YIELDS.map((y, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', background: '#0d1320', borderRadius: 6 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: '#fff', fontWeight: 600 }}>{y.protocol}</div>
              <div style={{ fontSize: 10, color: '#6b7280' }}>{y.asset} -- TVL {y.tvl}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: G, fontFamily: 'JetBrains Mono, monospace' }}>{y.apy}%</div>
              <div style={{
                fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5,
                color: riskColor(y.risk),
              }}>{y.risk} risk</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 7: TileRegistry
   ══════════════════════════════════════════════════════════════════ */

const TILE_REGISTRY: Record<string, TileDef> = {}

function registerTile(def: TileDef) {
  TILE_REGISTRY[def.type] = def
}

// Register all existing widget types as tiles
registerTile({
  type: 'price_card', title: 'Price Card', category: 'price',
  defaultSize: 'glance', allowedSizes: ['glance', 'standard'],
  keywords: ['price', 'ticker', 'quote'],
  render: (p) => <RenderPriceCard data={p.data} spawning={p.spawning} />,
})

registerTile({
  type: 'price_chart', title: 'Price Chart', category: 'price',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide', 'hero'],
  keywords: ['chart', 'graph', 'candle', 'line'],
  render: (p) => <RenderPriceChart data={p.data} spawning={p.spawning} />,
})

registerTile({
  type: 'asset_overview', title: 'Asset Overview', category: 'price',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['overview', 'detail', 'info', 'stats', 'data'],
  render: (p) => <RenderAssetOverview data={p.data} spawning={p.spawning} asset={p.asset} />,
})

registerTile({
  type: 'heatmap', title: 'Market Heatmap', category: 'macro',
  defaultSize: 'hero', allowedSizes: ['standard', 'wide', 'hero'],
  keywords: ['heatmap', 'heat', 'map', 'market', 'overview', 'all'],
  render: (p) => <RenderHeatmap spawning={p.spawning} />,
})

registerTile({
  type: 'portfolio', title: 'Portfolio', category: 'portfolio',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['portfolio', 'allocation', 'holdings', 'balance'],
  render: () => <RenderPortfolio />,
})

registerTile({
  type: 'positions', title: 'Open Positions', category: 'portfolio',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['position', 'positions', 'open', 'trades', 'active'],
  render: () => <RenderPositions />,
})

registerTile({
  type: 'trade_form', title: 'Quick Trade', category: 'tools',
  defaultSize: 'glance', allowedSizes: ['glance', 'standard'],
  keywords: ['trade', 'buy', 'sell', 'order', 'long', 'short'],
  render: () => <RenderTradeForm />,
})

registerTile({
  type: 'risk_dashboard', title: 'Risk Dashboard', category: 'risk',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['risk', 'dashboard', 'exposure', 'safety'],
  render: () => <RenderRiskDashboard />,
})

registerTile({
  type: 'correlation_matrix', title: 'Correlation Matrix', category: 'risk',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['correlation', 'matrix', 'correlated', 'diversification'],
  render: () => <RenderCorrelationMatrix />,
})

registerTile({
  type: 'sentiment_gauge', title: 'Market Sentiment', category: 'sentiment',
  defaultSize: 'glance', allowedSizes: ['glance', 'standard'],
  keywords: ['sentiment', 'fear', 'greed', 'mood', 'index'],
  render: () => <RenderSentimentGauge />,
})

registerTile({
  type: 'whale_activity', title: 'Whale Activity', category: 'flow',
  defaultSize: 'glance', allowedSizes: ['glance', 'standard'],
  keywords: ['whale', 'whales', 'big', 'large', 'movement', 'flow'],
  render: () => <RenderWhaleActivity />,
})

registerTile({
  type: 'funding_rates', title: 'Funding Rates', category: 'flow',
  defaultSize: 'glance', allowedSizes: ['glance', 'standard'],
  keywords: ['funding', 'rate', 'rates', 'perpetual', 'perp'],
  render: () => <RenderFundingRates />,
})

registerTile({
  type: 'research', title: 'Research', category: 'atlas',
  defaultSize: 'wide', allowedSizes: ['standard', 'wide'],
  keywords: ['research', 'analysis', 'deep', 'dive', 'fundamental'],
  render: (p) => <RenderResearch data={p.data} />,
})

registerTile({
  type: 'comparison', title: 'Comparison', category: 'atlas',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['compare', 'comparison', 'vs', 'versus', 'against'],
  render: (p) => <RenderComparison data={p.data} />,
})

registerTile({
  type: 'news_feed', title: 'News Feed', category: 'sentiment',
  defaultSize: 'standard', allowedSizes: ['glance', 'standard', 'wide'],
  keywords: ['news', 'headlines', 'latest', 'feed', 'articles'],
  render: () => <RenderNewsFeed />,
})

registerTile({
  type: 'coaching', title: 'Atlas Coaching', category: 'atlas',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['coach', 'coaching', 'advice', 'mentor', 'tip', 'help'],
  render: () => <RenderCoaching />,
})

registerTile({
  type: 'pnl_chart', title: 'P&L Chart', category: 'portfolio',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['pnl', 'p&l', 'profit', 'loss', 'performance', 'returns'],
  render: () => <RenderPnlChart />,
})

registerTile({
  type: 'goal_tracker', title: 'Goal Tracker', category: 'atlas',
  defaultSize: 'glance', allowedSizes: ['glance', 'standard'],
  keywords: ['goal', 'goals', 'target', 'tracker', 'progress'],
  render: () => <RenderGoalTracker />,
})

// NEW tiles
registerTile({
  type: 'liq_heatmap', title: 'Liquidation Heatmap', category: 'flow',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['liquidation', 'liq', 'liquidations', 'squeeze', 'cascade'],
  render: (p) => <RenderLiqHeatmap spawning={p.spawning} />,
})

registerTile({
  type: 'overnight_recap', title: 'Overnight Recap', category: 'atlas',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['overnight', 'recap', 'morning', 'missed', 'away', 'sleep', 'catch up'],
  render: () => <RenderOvernightRecap />,
})

registerTile({
  type: 'atlas_attention', title: 'Atlas Attention', category: 'atlas',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['attention', 'alert', 'alerts', 'watch', 'important', 'urgent', 'look'],
  render: () => <RenderAtlasAttention />,
})

registerTile({
  type: 'yield_opportunities', title: 'Yield Opportunities', category: 'macro',
  defaultSize: 'standard', allowedSizes: ['standard', 'wide'],
  keywords: ['yield', 'yields', 'apy', 'apr', 'farm', 'farming', 'defi', 'earn', 'staking'],
  render: () => <RenderYieldOpportunities />,
})

/* ══════════════════════════════════════════════════════════════════
   SECTION 8: Asset extraction + NL widget detection
   ══════════════════════════════════════════════════════════════════ */

function extractAssets(msg: string): string[] {
  const m = msg.toLowerCase()
  const found: string[] = []
  for (const [alias, symbol] of Object.entries(ASSET_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`).test(m) && !found.includes(symbol)) found.push(symbol)
  }
  for (const sym of KNOWN_ASSETS) {
    if (new RegExp(`\\b${sym.toLowerCase()}\\b`).test(m) && !found.includes(sym)) found.push(sym)
  }
  return found
}

function detectTiles(msg: string): { type: string; title: string; size: TileSize; data?: any; asset?: string }[] {
  const m = msg.toLowerCase()
  const result: { type: string; title: string; size: TileSize; data?: any; asset?: string }[] = []
  const assets = extractAssets(msg)
  const primaryAsset = assets[0] || null

  // Check for keyword matches in registry
  const hasKeyword = (keywords: string[]) => keywords.some(kw => new RegExp(`\\b${kw}\\b`).test(m))

  // Asset-specific mentions without other keywords -> asset_overview
  const otherKeywordsPresent = Object.values(TILE_REGISTRY).some(def =>
    def.type !== 'asset_overview' && def.type !== 'price_card' && hasKeyword(def.keywords)
  )

  if (assets.length > 0 && !otherKeywordsPresent) {
    for (const asset of assets) {
      const ad = ASSET_DATA[asset]
      if (ad) {
        result.push({ type: 'asset_overview', title: `${asset} OVERVIEW`, size: 'standard', asset, data: ad })
      } else {
        result.push({ type: 'price_card', title: `${asset} / USD`, size: 'glance', asset, data: { symbol: asset, price: 0, change: 0, prices: [0, 0, 0, 0, 0] } })
      }
    }
    return result
  }

  // Chart
  if (/\bchart\b/.test(m)) {
    const chartAsset = primaryAsset || 'BTC'
    const ad = ASSET_DATA[chartAsset]
    const points = ad ? ad.miniChart : [64200, 65800, 66400, 65900, 67100, 67800, 68150]
    const high = Math.max(...points)
    const low = Math.min(...points)
    result.push({ type: 'price_chart', title: `${chartAsset} CHART`, size: 'standard', asset: chartAsset, data: { symbol: chartAsset, points, high, low, vol: ad?.volume || '0' } })
  }

  // Heatmap
  if (/\bheatmap\b/.test(m) && !/\bliq/.test(m)) {
    const isMarketWide = /\b(market|all tokens|all coins|everything|overview)\b/.test(m) && assets.length === 0
    if (primaryAsset && !isMarketWide) {
      const ad = ASSET_DATA[primaryAsset]
      if (ad) result.push({ type: 'asset_overview', title: `${primaryAsset} HEAT MAP`, size: 'standard', asset: primaryAsset, data: ad })
    } else {
      result.push({ type: 'heatmap', title: 'MARKET HEATMAP', size: 'hero' })
    }
  }

  // Liquidation heatmap
  if (/\bliq/.test(m) && /\bheatmap|map|cluster/.test(m)) {
    result.push({ type: 'liq_heatmap', title: 'LIQUIDATION HEATMAP', size: 'standard' })
  }

  // Sentiment
  if (/\bsentiment\b/.test(m)) {
    if (primaryAsset) {
      const ad = ASSET_DATA[primaryAsset]
      if (ad) result.push({ type: 'asset_overview', title: `${primaryAsset} SENTIMENT`, size: 'standard', asset: primaryAsset, data: ad })
    } else {
      result.push({ type: 'sentiment_gauge', title: 'MARKET SENTIMENT', size: 'glance' })
    }
  }

  // Funding
  if (/\bfunding/.test(m)) {
    if (primaryAsset) {
      const ad = ASSET_DATA[primaryAsset]
      if (ad) result.push({ type: 'asset_overview', title: `${primaryAsset} FUNDING`, size: 'standard', asset: primaryAsset, data: ad })
    } else {
      result.push({ type: 'funding_rates', title: 'FUNDING RATES', size: 'glance' })
    }
  }

  // Research
  if (/\bresearch\b/.test(m)) {
    const researchAsset = primaryAsset || 'BTC'
    result.push({ type: 'research', title: `RESEARCH: ${researchAsset}`, size: 'wide', asset: researchAsset, data: { asset: researchAsset } })
  }

  // Comparison
  if (/\bcompar/.test(m)) {
    const a1 = assets[0] || 'BTC'
    const a2 = assets[1] || (a1 === 'BTC' ? 'ETH' : 'BTC')
    result.push({ type: 'comparison', title: `${a1} vs ${a2}`, size: 'standard', data: { assets: [a1, a2] } })
  }

  // Portfolio
  if (/\bportfolio\b/.test(m)) {
    result.push({ type: 'portfolio', title: 'PORTFOLIO', size: 'standard' })
    result.push({ type: 'positions', title: 'OPEN POSITIONS', size: 'standard' })
  }

  if (/\bposition/.test(m) && !/\bportfolio\b/.test(m))
    result.push({ type: 'positions', title: 'OPEN POSITIONS', size: 'standard' })
  if (/\brisk\b/.test(m))
    result.push({ type: 'risk_dashboard', title: 'RISK DASHBOARD', size: 'standard' })
  if (/\bcorrelation/.test(m))
    result.push({ type: 'correlation_matrix', title: 'CORRELATION MATRIX', size: 'standard' })
  if (/\bwhale/.test(m))
    result.push({ type: 'whale_activity', title: 'WHALE ACTIVITY', size: 'glance' })
  if (/\bnews\b/.test(m))
    result.push({ type: 'news_feed', title: 'NEWS FEED', size: 'standard' })
  if (/\btrade\b/.test(m) && !/training/.test(m))
    result.push({ type: 'trade_form', title: 'QUICK TRADE', size: 'glance' })
  if (/\bcoach|advice|mentor/.test(m))
    result.push({ type: 'coaching', title: 'ATLAS COACHING', size: 'standard' })
  if (/\bp&?l|profit|loss/.test(m))
    result.push({ type: 'pnl_chart', title: 'P&L -- 7 DAYS', size: 'standard' })
  if (/\bgoal/.test(m))
    result.push({ type: 'goal_tracker', title: 'GOAL TRACKER', size: 'glance' })

  // NEW tile detections
  if (/\bovernight|recap|missed|while.*away|catch.?up|morning.?brief/.test(m))
    result.push({ type: 'overnight_recap', title: 'OVERNIGHT RECAP', size: 'standard' })
  if (/\battention|alert|watch|important|urgent|look.?at/.test(m))
    result.push({ type: 'atlas_attention', title: 'ATLAS ATTENTION', size: 'standard' })
  if (/\byield|apy|apr|farm|earn|stak|defi/.test(m))
    result.push({ type: 'yield_opportunities', title: 'YIELD OPPORTUNITIES', size: 'standard' })
  if (/\bliquidat/.test(m) && !result.some(r => r.type === 'liq_heatmap'))
    result.push({ type: 'liq_heatmap', title: 'LIQUIDATION HEATMAP', size: 'standard' })

  return result
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 9: Grid bin-packing auto-layout
   ══════════════════════════════════════════════════════════════════ */

function autoPlaceGrid(existing: Tile[], size: TileSize, screenId: string): { gridX: number; gridY: number } {
  const sg = SIZE_GRID[size]
  const screenTiles = existing.filter(t => t.screenId === screenId)

  // Build occupancy grid (20 rows max)
  const maxRows = 40
  const occ: boolean[][] = Array.from({ length: maxRows }, () => Array(GRID_COLS).fill(false))

  for (const t of screenTiles) {
    const ts = SIZE_GRID[t.size]
    for (let dy = 0; dy < ts.h; dy++) {
      for (let dx = 0; dx < ts.w; dx++) {
        const gy = t.gridY + dy
        const gx = t.gridX + dx
        if (gy < maxRows && gx < GRID_COLS) occ[gy][gx] = true
      }
    }
  }

  // Scan top-left first, then right, then down
  for (let row = 0; row < maxRows - sg.h + 1; row++) {
    for (let col = 0; col <= GRID_COLS - sg.w; col++) {
      let fits = true
      outer:
      for (let dy = 0; dy < sg.h; dy++) {
        for (let dx = 0; dx < sg.w; dx++) {
          if (occ[row + dy][col + dx]) { fits = false; break outer }
        }
      }
      if (fits) return { gridX: col, gridY: row }
    }
  }

  // Fallback: next available row
  const maxY = screenTiles.reduce((m, t) => Math.max(m, t.gridY + SIZE_GRID[t.size].h), 0)
  return { gridX: 0, gridY: maxY }
}

function isBoardFull(tiles: Tile[], screenId: string): boolean {
  const screenTiles = tiles.filter(t => t.screenId === screenId)
  const occ: boolean[][] = Array.from({ length: 20 }, () => Array(GRID_COLS).fill(false))
  for (const t of screenTiles) {
    const ts = SIZE_GRID[t.size]
    for (let dy = 0; dy < ts.h; dy++) {
      for (let dx = 0; dx < ts.w; dx++) {
        const gy = t.gridY + dy
        const gx = t.gridX + dx
        if (gy < 20 && gx < GRID_COLS) occ[gy][gx] = true
      }
    }
  }
  // If we can't fit even a glance tile in first 20 rows, it's full
  const sg = SIZE_GRID['glance']
  for (let row = 0; row < 20 - sg.h + 1; row++) {
    for (let col = 0; col <= GRID_COLS - sg.w; col++) {
      let fits = true
      for (let dy = 0; dy < sg.h && fits; dy++) {
        for (let dx = 0; dx < sg.w && fits; dx++) {
          if (occ[row + dy][col + dx]) fits = false
        }
      }
      if (fits) return false
    }
  }
  return true
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 10: Templates
   ══════════════════════════════════════════════════════════════════ */

const TEMPLATES: Template[] = [
  {
    id: 'morning_brief',
    name: 'Morning Brief',
    description: 'Market overview + positions + overnight recap',
    tiles: [
      { type: 'heatmap', size: 'hero', config: {} },
      { type: 'positions', size: 'standard', config: {} },
      { type: 'overnight_recap', size: 'standard', config: {} },
      { type: 'atlas_attention', size: 'standard', config: {} },
      { type: 'news_feed', size: 'standard', config: {} },
      { type: 'funding_rates', size: 'glance', config: {} },
    ]
  },
  {
    id: 'scalper',
    name: 'Scalper',
    description: 'BTC perp + liquidations + positions + funding',
    tiles: [
      { type: 'asset_overview', size: 'wide', config: { asset: 'BTC' } },
      { type: 'liq_heatmap', size: 'standard', config: {} },
      { type: 'positions', size: 'standard', config: {} },
      { type: 'funding_rates', size: 'glance', config: {} },
      { type: 'whale_activity', size: 'glance', config: {} },
    ]
  },
  {
    id: 'researcher',
    name: 'Deep Researcher',
    description: 'Research + comparison + sentiment + news',
    tiles: [
      { type: 'research', size: 'wide', config: {} },
      { type: 'comparison', size: 'standard', config: {} },
      { type: 'sentiment_gauge', size: 'glance', config: {} },
      { type: 'news_feed', size: 'standard', config: {} },
      { type: 'correlation_matrix', size: 'standard', config: {} },
    ]
  },
  {
    id: 'risk_monitor',
    name: 'Risk Monitor',
    description: 'Portfolio risk + positions + correlation + alerts',
    tiles: [
      { type: 'risk_dashboard', size: 'wide', config: {} },
      { type: 'positions', size: 'standard', config: {} },
      { type: 'correlation_matrix', size: 'standard', config: {} },
      { type: 'portfolio', size: 'standard', config: {} },
    ]
  },
]

/* ══════════════════════════════════════════════════════════════════
   SECTION 11: Atlas response generator (preserved from v1)
   ══════════════════════════════════════════════════════════════════ */

function generateResponse(msg: string): string {
  const m = msg.toLowerCase()
  if (/btc|bitcoin/.test(m)) return 'Bitcoin is holding strong above $68K. Momentum is bullish on the daily. I have spawned the price card for you.'
  if (/eth|ethereum/.test(m)) return 'Ethereum at $3,790 -- slightly below resistance. Watch the $3,850 level. Here is your ETH card.'
  if (/sol|solana/.test(m)) return 'Solana is on fire today. +5.8% and DEX volume is surging. Card is live on your canvas.'
  if (/heatmap/.test(m)) return 'Market heatmap deployed. Green sectors dominating today -- SUI and NEAR leading alt momentum.'
  if (/portfolio/.test(m)) return 'Your portfolio and positions are now on canvas. Overall allocation looks healthy, 72% crypto exposure.'
  if (/risk/.test(m)) return 'Risk dashboard is live. Your current composite score is 62/100 -- moderate. Position sizing looks good.'
  if (/whale/.test(m)) return 'Whale tracker deployed. Large BTC move to Coinbase 12 minutes ago -- potential sell pressure. Stay alert.'
  if (/sentiment/.test(m)) return 'Sentiment gauge shows 68 -- Greed zone. Historically, readings above 75 signal potential local tops.'
  if (/funding/.test(m)) return 'Funding rates displayed. SOL and DOGE are elevated -- crowded longs. ETH funding is negative, contrarian signal.'
  if (/news/.test(m)) return 'News feed is live. SEC ETF approval is the top story. Market structure looks constructive.'
  if (/trade/.test(m)) return 'Quick trade form ready. Remember your risk rules -- max 2% per trade, always set stops.'
  if (/coach|advice/.test(m)) return 'I see your recent trades. Your win rate is solid but you are cutting winners short. Let profits run on trend days.'
  if (/correlation/.test(m)) return 'Correlation matrix deployed. BTC-ETH at 0.87 is high. Consider SOL for diversification -- lower correlation.'
  if (/research/.test(m)) return 'Research card spawned for BTC. Fundamentals remain strong post-halving. On-chain metrics are bullish.'
  if (/compar/.test(m)) return 'Comparison widget ready. BTC vs ETH -- Bitcoin leads on momentum, Ethereum on dev activity and burns.'
  if (/p&?l|profit/.test(m)) return 'Your 7-day P&L is on canvas. Net positive $1,570. Wednesday was your best day -- those FOMC trades hit.'
  if (/goal/.test(m)) return 'Goal tracker deployed. You are 72% to your weekly target. Keep the discipline and you will hit it by Friday.'
  if (/overnight|recap|morning/.test(m)) return 'Overnight recap is live. Five key events happened while you were away -- BTC broke $68K resistance.'
  if (/liquidat|liq/.test(m)) return 'Liquidation heatmap deployed. Major short cluster at $69K -- potential squeeze territory.'
  if (/yield|apy|earn|farm/.test(m)) return 'Yield opportunities loaded. Aave V3 USDC at 8.2% is the safest bet. GMX and Pendle for risk-on.'
  if (/attention|alert|watch/.test(m)) return 'Atlas attention feed is live. Highest urgency: BTC shorts at $69K and whale LINK accumulation.'
  return 'I have analyzed your request. Let me know if you want me to pull up any charts, data, or tools. Try asking about BTC, heatmap, portfolio, risk, or any asset.'
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 12: Serialize / Restore helpers
   ══════════════════════════════════════════════════════════════════ */

const STORAGE_KEY = 'atlas_canvas_v2'

interface CanvasState {
  screens: Screen[]
  tiles: Tile[]
  activeScreen: string
}

function saveCanvas(state: CanvasState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch { /* quota exceeded — silently fail */ }
}

function loadCanvas(): CanvasState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && Array.isArray(parsed.screens) && Array.isArray(parsed.tiles) && parsed.activeScreen) {
      return parsed as CanvasState
    }
  } catch { /* corrupt — ignore */ }
  return null
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 13: Template Gallery (empty-state component)
   ══════════════════════════════════════════════════════════════════ */

function TemplateGallery({ onSelect, onChat }: { onSelect: (t: Template) => void; onChat: (msg: string) => void }) {
  const [chatInput, setChatInput] = useState('')
  return (
    <div style={{
      position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', padding: 40,
    }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: '#c9d1d9', marginBottom: 8 }}>
        Choose Your Workspace
      </div>
      <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 32 }}>
        Pick a template to get started, or type anything below to build from scratch.
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center', marginBottom: 40, maxWidth: 800 }}>
        {TEMPLATES.map(t => (
          <div key={t.id} style={{
            width: 200, padding: 20, background: CD, border: `1px solid ${BD}`, borderRadius: 12,
            cursor: 'pointer', transition: 'all 0.2s',
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = B; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = BD; e.currentTarget.style.transform = 'translateY(0)' }}
            onClick={() => onSelect(t)}
          >
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 6 }}>{t.name}</div>
            <div style={{ fontSize: 12, color: '#8892a4', lineHeight: 1.5, marginBottom: 12 }}>{t.description}</div>
            <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 12 }}>{t.tiles.length} tiles</div>
            <button style={{
              width: '100%', padding: '8px 0', borderRadius: 6, border: `1px solid ${B}40`,
              background: B + '15', color: B, fontWeight: 600, fontSize: 12, cursor: 'pointer',
              transition: 'all 0.2s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = B + '30' }}
              onMouseLeave={e => { e.currentTarget.style.background = B + '15' }}
            >LOAD</button>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 12 }}>Or type anything below to start building...</div>

      <form onSubmit={(e) => { e.preventDefault(); if (chatInput.trim()) onChat(chatInput.trim()); setChatInput('') }} style={{
        display: 'flex', alignItems: 'center', width: '100%', maxWidth: 500,
        background: CD, border: `1px solid ${BD}`, borderRadius: 12, padding: '4px 4px 4px 16px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
      }}>
        <span style={{ color: B, fontSize: 14, marginRight: 8, fontFamily: 'JetBrains Mono, monospace' }}>&#x25B8;</span>
        <input
          value={chatInput}
          onChange={e => setChatInput(e.target.value)}
          placeholder="Ask Atlas anything..."
          autoFocus
          style={{
            flex: 1, background: 'transparent', border: 'none', outline: 'none',
            color: '#fff', fontSize: 14, fontFamily: 'Inter, system-ui, sans-serif', padding: '10px 0',
          }}
        />
        <button type="submit" style={{
          padding: '8px 16px', borderRadius: 8, border: 'none',
          background: chatInput.trim() ? B : BD,
          color: chatInput.trim() ? '#fff' : '#6b7280',
          fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s',
        }}>Send</button>
      </form>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 14: MAIN COMPONENT
   ══════════════════════════════════════════════════════════════════ */

function AtlasCanvasV2Inner() {
  /* ── State ── */
  const saved = useRef(loadCanvas())

  const [screens, setScreens] = useState<Screen[]>(
    saved.current?.screens || [{ id: 's1', name: 'Canvas 1' }]
  )
  const [activeScreen, setActiveScreen] = useState(
    saved.current?.activeScreen || 's1'
  )
  const [tiles, setTiles] = useState<Tile[]>(saved.current?.tiles || [])
  const [input, setInput] = useState('')
  const [atlasResponse, setAtlasResponse] = useState('')
  const [showResponse, setShowResponse] = useState(false)
  const [orbPulse, setOrbPulse] = useState<'idle' | 'thinking' | 'active'>('idle')
  const [spawnAnim, setSpawnAnim] = useState<Set<string>>(new Set())
  const [colW, setColW] = useState(colWidth)

  const inputRef = useRef<HTMLInputElement>(null)
  const responseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  /* ── Responsive col width ── */
  useEffect(() => {
    const onResize = () => setColW(colWidth())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  /* ── Serialize on every change ── */
  useEffect(() => {
    saveCanvas({ screens, tiles, activeScreen })
  }, [tiles, screens, activeScreen])

  /* ── Focus input on mount ── */
  useEffect(() => { inputRef.current?.focus() }, [])

  /* ── Visible tiles for current screen ── */
  const visibleTiles = tiles.filter(t => t.screenId === activeScreen)
  const isEmpty = tiles.length === 0

  /* ── Tile actions ── */
  const closeTile = (id: string) => setTiles(prev => prev.filter(t => t.id !== id))

  const cycleTileSize = (id: string) => {
    setTiles(prev => prev.map(t => {
      if (t.id !== id) return t
      const def = TILE_REGISTRY[t.type]
      if (!def) return t
      const allowed = def.allowedSizes
      const idx = allowed.indexOf(t.size)
      const nextSize = allowed[(idx + 1) % allowed.length]
      return { ...t, size: nextSize }
    }))
  }

  /* ── Add screen ── */
  const addScreen = () => {
    const num = screens.length + 1
    const id = 's' + Date.now()
    setScreens(prev => [...prev, { id, name: `Canvas ${num}` }])
    setActiveScreen(id)
  }

  /* ── Spawn tiles from detection ── */
  const spawnTiles = useCallback((detected: { type: string; title: string; size: TileSize; data?: any; asset?: string }[], targetScreen?: string) => {
    const screenId = targetScreen || activeScreen

    setTiles(prev => {
      const newTiles: Tile[] = []
      let working = [...prev]

      for (const d of detected) {
        // Skip duplicates on same screen
        if (working.some(t => t.screenId === screenId && t.type === d.type && t.title === d.title)) continue

        // Prepare data for asset_overview from config
        let data = d.data
        if (d.type === 'asset_overview' && !data && d.asset) {
          data = ASSET_DATA[d.asset]
        }
        if (d.type === 'asset_overview' && !data) {
          // From template config
          const ad = ASSET_DATA['BTC']
          data = ad
        }

        const pos = autoPlaceGrid(working, d.size, screenId)
        const id = d.type + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)
        const tile: Tile = {
          id, type: d.type, title: d.title, size: d.size,
          gridX: pos.gridX, gridY: pos.gridY,
          config: {}, data, asset: d.asset,
          spawned: Date.now(), spawning: true, screenId,
        }
        newTiles.push(tile)
        working.push(tile)
      }

      if (newTiles.length > 0) {
        const animIds = new Set(newTiles.map(t => t.id))
        setSpawnAnim(animIds)
        setTimeout(() => {
          setSpawnAnim(new Set())
          setTiles(p => p.map(t => animIds.has(t.id) ? { ...t, spawning: false } : t))
        }, 600)
      }

      return working
    })
  }, [activeScreen])

  /* ── Load template ── */
  const loadTemplate = useCallback((tmpl: Template) => {
    const detected = tmpl.tiles.map(t => {
      const def = TILE_REGISTRY[t.type]
      const title = def?.title?.toUpperCase() || t.type.toUpperCase()
      let asset: string | undefined
      let data: any

      if (t.config?.asset) {
        asset = t.config.asset
        data = ASSET_DATA[asset]
      }
      if (t.type === 'research' && !data) {
        asset = 'BTC'
        data = { asset: 'BTC' }
      }
      if (t.type === 'comparison' && !data) {
        data = { assets: ['BTC', 'ETH'] }
      }

      return { type: t.type, title, size: t.size, data, asset }
    })

    spawnTiles(detected, activeScreen)
  }, [activeScreen, spawnTiles])

  /* ── Submit message ── */
  const handleSubmit = useCallback(async (override?: string) => {
    const msg = (override || input).trim()
    if (!msg) return
    setInput('')
    setOrbPulse('thinking')

    const detected = detectTiles(msg)

    // Check if board is full — if so, auto-create new screen
    let targetScreen = activeScreen
    if (detected.length > 0 && isBoardFull(tiles, activeScreen)) {
      const num = screens.length + 1
      const id = 's' + Date.now()
      setScreens(prev => [...prev, { id, name: `Canvas ${num}` }])
      setActiveScreen(id)
      targetScreen = id
      setAtlasResponse(`Board full -- adding to Canvas ${num}.`)
      setShowResponse(true)
      setTimeout(() => {
        spawnTiles(detected, targetScreen)
      }, 100)
    } else {
      spawnTiles(detected, targetScreen)
    }

    // Generate response
    let responseText = generateResponse(msg)
    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      })
      if (res.ok) {
        const d = await res.json()
        if (d.response) responseText = d.response
      }
    } catch { /* use local response */ }

    setAtlasResponse(responseText)
    setShowResponse(true)
    setOrbPulse('active')

    if (responseTimer.current) clearTimeout(responseTimer.current)
    responseTimer.current = setTimeout(() => {
      setShowResponse(false)
      setOrbPulse('idle')
    }, 5000)
  }, [input, activeScreen, tiles, screens, spawnTiles])

  /* ── Compute canvas height for scroll ── */
  const canvasHeight = visibleTiles.reduce((max, t) => {
    const sg = SIZE_GRID[t.size]
    const bottom = GRID_PAD + (t.gridY + sg.h) * (ROW_H + GRID_GAP)
    return Math.max(max, bottom)
  }, 600)

  /* ── Dot-grid background ── */
  const gridDots = `radial-gradient(circle, #1c284030 1px, transparent 1px)`

  /* ═══ RENDER ═══ */
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: BG,
      backgroundImage: gridDots,
      backgroundSize: '24px 24px',
      fontFamily: 'Inter, system-ui, sans-serif',
      overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
    }}>

      {/* ── Screen Tabs (top bar) ── */}
      <div style={{
        display: 'flex', alignItems: 'center', padding: '8px 16px', gap: 4,
        borderBottom: `1px solid ${BD}`, background: BG, zIndex: 100, flexShrink: 0,
      }}>
        {screens.map(s => (
          <button key={s.id} onClick={() => setActiveScreen(s.id)} style={{
            padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer',
            background: s.id === activeScreen ? B + '20' : 'transparent',
            color: s.id === activeScreen ? B : '#6b7280',
            fontWeight: s.id === activeScreen ? 700 : 500,
            fontSize: 12, transition: 'all 0.2s', fontFamily: 'Inter, system-ui, sans-serif',
          }}
            onMouseEnter={e => { if (s.id !== activeScreen) e.currentTarget.style.color = '#8892a4' }}
            onMouseLeave={e => { if (s.id !== activeScreen) e.currentTarget.style.color = '#6b7280' }}
          >{s.name}</button>
        ))}
        <button onClick={addScreen} style={{
          width: 28, height: 28, borderRadius: 6, border: `1px solid ${BD}`, background: 'transparent',
          color: '#6b7280', fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.2s',
        }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = B; e.currentTarget.style.color = B }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = BD; e.currentTarget.style.color = '#6b7280' }}
        >+</button>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Clear canvas button */}
        {visibleTiles.length > 0 && (
          <button onClick={() => {
            setTiles(prev => prev.filter(t => t.screenId !== activeScreen))
          }} style={{
            padding: '4px 10px', borderRadius: 6, border: `1px solid ${BD}`, background: 'transparent',
            color: '#6b7280', fontSize: 10, cursor: 'pointer', transition: 'all 0.2s',
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = R; e.currentTarget.style.color = R }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = BD; e.currentTarget.style.color = '#6b7280' }}
          >Clear</button>
        )}
      </div>

      {/* ── Canvas area ── */}
      <div style={{ flex: 1, overflow: 'auto', position: 'relative', paddingBottom: 100 }}>

        {/* Template gallery when empty */}
        {isEmpty ? (
          <TemplateGallery
            onSelect={loadTemplate}
            onChat={msg => handleSubmit(msg)}
          />
        ) : visibleTiles.length === 0 ? (
          <TemplateGallery
            onSelect={loadTemplate}
            onChat={msg => handleSubmit(msg)}
          />
        ) : (
          <div style={{ minHeight: canvasHeight, position: 'relative' }}>
            {visibleTiles.map((tile) => {
              const isSpawning = spawnAnim.has(tile.id)
              const def = TILE_REGISTRY[tile.type]
              const sg = SIZE_GRID[tile.size]
              const px = tilePixelPos(tile.gridX, tile.gridY)
              const ps = tilePixelSize(tile.size)

              return (
                <div key={tile.id} style={{
                  position: 'absolute',
                  left: px.left,
                  top: px.top,
                  width: ps.width,
                  height: ps.height,
                  background: CD,
                  border: `0.5px solid ${BD}`,
                  borderRadius: isSpawning ? undefined : 12,
                  overflow: 'hidden',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                  display: 'flex', flexDirection: 'column',
                  animation: isSpawning ? 'widgetGrow 600ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards' : undefined,
                  transition: isSpawning ? 'none' : 'box-shadow 0.3s ease',
                }}>
                  {/* Tile header */}
                  <div style={{
                    display: 'flex', alignItems: 'center', padding: '8px 12px',
                    borderBottom: `0.5px solid ${BD}`, flexShrink: 0,
                  }}>
                    <span style={{ fontSize: 11, color: B, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase' }}>
                      {tile.title}
                    </span>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                      <button onClick={() => cycleTileSize(tile.id)} style={{
                        width: 20, height: 20, borderRadius: 4, border: `1px solid ${BD}`, background: 'transparent',
                        color: '#6b7280', fontSize: 9, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontFamily: 'JetBrains Mono, monospace',
                      }} title="Resize">
                        {sg.w}x{sg.h}
                      </button>
                      <button onClick={() => closeTile(tile.id)} style={{
                        width: 20, height: 20, borderRadius: 4, border: `1px solid ${BD}`, background: 'transparent',
                        color: '#6b7280', fontSize: 14, cursor: 'pointer', lineHeight: '16px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>&times;</button>
                    </div>
                  </div>

                  {/* Tile content */}
                  <div style={{ flex: 1, padding: 12, overflow: 'auto' }}>
                    {def
                      ? def.render({ data: tile.data, config: tile.config, spawning: isSpawning, asset: tile.asset })
                      : <div style={{ color: '#8892a4' }}>Unknown tile type: {tile.type}</div>
                    }
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Atlas Orb (top-right) ── */}
      <div style={{
        position: 'fixed', top: 52, right: 20,
        width: 40, height: 40, borderRadius: '50%',
        background: orbPulse === 'thinking' ? `radial-gradient(circle, ${A}, ${A}40)` :
                     orbPulse === 'active' ? `radial-gradient(circle, ${B}, ${B}40)` :
                     `radial-gradient(circle, ${BD}, ${BG})`,
        border: `2px solid ${orbPulse === 'thinking' ? A : orbPulse === 'active' ? B : BD}`,
        boxShadow: orbPulse !== 'idle'
          ? `0 0 20px ${orbPulse === 'thinking' ? A : B}40, 0 0 40px ${orbPulse === 'thinking' ? A : B}20`
          : 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.5s ease',
        animation: orbPulse === 'thinking' ? 'orbPulse 1.2s ease-in-out infinite' : undefined,
        zIndex: 200,
      }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke={orbPulse === 'thinking' ? A : orbPulse === 'active' ? '#fff' : '#6b7280'}
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      </div>

      {/* ── Atlas Response Toast ── */}
      {showResponse && (
        <div style={{
          position: 'fixed', top: 100, right: 20,
          maxWidth: 360, padding: '12px 16px',
          background: CD, border: `1px solid ${B}30`,
          borderRadius: 12, boxShadow: `0 8px 32px rgba(0,0,0,0.6), 0 0 20px ${B}10`,
          zIndex: 200,
          animation: 'fadeSlideIn 0.3s ease-out',
        }}>
          <div style={{ fontSize: 10, color: B, fontWeight: 600, letterSpacing: 1, marginBottom: 6 }}>ATLAS</div>
          <div style={{ fontSize: 13, color: '#c9d1d9', lineHeight: 1.6 }}>{atlasResponse}</div>
        </div>
      )}

      {/* ── Chat Input (bottom center) — only when tiles exist ── */}
      {!isEmpty && visibleTiles.length > 0 && (
        <div style={{
          position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          width: '90%', maxWidth: 600, zIndex: 150,
        }}>
          <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }} style={{
            display: 'flex', alignItems: 'center',
            background: CD, border: `1px solid ${BD}`,
            borderRadius: 12, padding: '4px 4px 4px 16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            backdropFilter: 'blur(16px)',
          }}>
            <span style={{ color: B, fontSize: 14, marginRight: 8, fontFamily: 'JetBrains Mono, monospace' }}>&#x25B8;</span>
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask Atlas anything..."
              style={{
                flex: 1, background: 'transparent', border: 'none', outline: 'none',
                color: '#fff', fontSize: 14, fontFamily: 'Inter, system-ui, sans-serif',
                padding: '10px 0',
              }}
            />
            <button type="submit" style={{
              padding: '8px 16px', borderRadius: 8, border: 'none',
              background: input.trim() ? B : BD,
              color: input.trim() ? '#fff' : '#6b7280',
              fontWeight: 600, fontSize: 13, cursor: 'pointer',
              transition: 'all 0.2s',
            }}>Send</button>
          </form>
        </div>
      )}

      {/* ── Animations (injected style) ── */}
      <style>{`
        @keyframes orbPulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.15); opacity: 0.85; }
        }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes widgetGrow {
          0% {
            transform: scale(0);
            opacity: 0;
            border-radius: 50%;
            max-height: 0;
          }
          30% {
            transform: scale(0.3);
            opacity: 0.3;
            border-radius: 40%;
            max-height: 40px;
          }
          60% {
            transform: scale(0.7);
            opacity: 0.7;
            border-radius: 20%;
            max-height: 150px;
          }
          80% {
            transform: scale(0.95);
            opacity: 0.95;
            border-radius: 12px;
            max-height: 400px;
          }
          100% {
            transform: scale(1);
            opacity: 1;
            border-radius: 12px;
            max-height: 1200px;
          }
        }
        @keyframes chartDraw {
          from { stroke-dashoffset: 1000; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes cellGrow {
          from { transform: scale(0); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        input::placeholder { color: #4a5568; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${BD}; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #2a3548; }
      `}</style>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════════
   SECTION 15: Export — wraps inner with HeartbeatProvider
   ══════════════════════════════════════════════════════════════════ */

export default function AtlasCanvasV2() {
  return (
    <HeartbeatProvider>
      <AtlasCanvasV2Inner />
    </HeartbeatProvider>
  )
}
