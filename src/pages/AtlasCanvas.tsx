import { useState, useEffect, useRef, useCallback } from 'react'

/* ── palette ── */
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538'

/* ── types ── */
type WidgetSize = 'small' | 'medium' | 'large'
type WidgetType =
  | 'price_card' | 'price_chart' | 'heatmap' | 'portfolio' | 'positions'
  | 'trade_form' | 'risk_dashboard' | 'correlation_matrix' | 'sentiment_gauge'
  | 'whale_activity' | 'funding_rates' | 'research' | 'comparison'
  | 'news_feed' | 'coaching' | 'pnl_chart' | 'goal_tracker'
  | 'asset_overview'

interface Widget {
  id: string
  type: WidgetType
  title: string
  size: WidgetSize
  x: number
  y: number
  data?: any
  asset?: string
  spawned?: number // timestamp for animation
  spawning?: boolean
}

const SIZE_W: Record<WidgetSize, number> = { small: 280, medium: 400, large: 580 }
const COL_GAP = 16
const ROW_GAP = 16
const GRID_START_X = 20
const GRID_START_Y = 20

/* ── mock data ── */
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

/* ── asset data for asset_overview widget ── */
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

/* ── known asset symbols for extraction ── */
const KNOWN_ASSETS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'AVAX', 'DOT', 'DOGE', 'LINK', 'MATIC', 'UNI', 'ATOM', 'SUI', 'ARB', 'OP', 'NEAR', 'INJ', 'PEPE', 'LTC', 'FIL', 'APT', 'SEI', 'TIA']

const ASSET_ALIASES: Record<string, string> = {
  bitcoin: 'BTC', ethereum: 'ETH', solana: 'SOL', dogecoin: 'DOGE',
  chainlink: 'LINK', polygon: 'MATIC', uniswap: 'UNI', cosmos: 'ATOM',
  avalanche: 'AVAX', polkadot: 'DOT', arbitrum: 'ARB', optimism: 'OP',
  injective: 'INJ', litecoin: 'LTC', filecoin: 'FIL', aptos: 'APT',
}

/** Extract specific assets mentioned in a message */
function extractAssets(msg: string): string[] {
  const m = msg.toLowerCase()
  const found: string[] = []
  // Check aliases first (full name matches)
  for (const [alias, symbol] of Object.entries(ASSET_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`).test(m) && !found.includes(symbol)) found.push(symbol)
  }
  // Check ticker symbols
  for (const sym of KNOWN_ASSETS) {
    if (new RegExp(`\\b${sym.toLowerCase()}\\b`).test(m) && !found.includes(sym)) found.push(sym)
  }
  return found
}

/* ── message -> widget mapping ── */
function detectWidgets(msg: string): { type: WidgetType; title: string; size: WidgetSize; data?: any; asset?: string }[] {
  const m = msg.toLowerCase()
  const result: { type: WidgetType; title: string; size: WidgetSize; data?: any; asset?: string }[] = []
  const assets = extractAssets(msg)
  const primaryAsset = assets[0] || null
  const isMarketWide = /\b(market|all tokens|all coins|everything|overview)\b/.test(m) && assets.length === 0

  // Asset-specific mentions without other keywords → asset_overview
  if (assets.length > 0 && !/\bchart\b/.test(m) && !/\bheatmap\b/.test(m) && !/\bcompar/.test(m) && !/\bsentiment\b/.test(m) && !/\bfunding/.test(m) && !/\bresearch\b/.test(m) && !/\bportfolio\b/.test(m) && !/\bposition/.test(m) && !/\brisk\b/.test(m) && !/\btrade\b/.test(m) && !/\bnews\b/.test(m) && !/\bwhale/.test(m) && !/\bcorrelation/.test(m) && !/\bcoach|advice|mentor/.test(m) && !/\bp&?l|profit|loss/.test(m) && !/\bgoal/.test(m)) {
    for (const asset of assets) {
      const ad = ASSET_DATA[asset]
      if (ad) {
        result.push({ type: 'asset_overview', title: `${asset} OVERVIEW`, size: 'medium', asset, data: ad })
      } else {
        result.push({ type: 'price_card', title: `${asset} / USD`, size: 'small', asset, data: { symbol: asset, price: 0, change: 0, prices: [0, 0, 0, 0, 0] } })
      }
    }
    return result
  }

  // Chart — asset-specific if asset mentioned
  if (/\bchart\b/.test(m)) {
    const chartAsset = primaryAsset || 'BTC'
    const ad = ASSET_DATA[chartAsset]
    const points = ad ? ad.miniChart : [64200, 65800, 66400, 65900, 67100, 67800, 68150]
    const high = Math.max(...points)
    const low = Math.min(...points)
    result.push({ type: 'price_chart', title: `${chartAsset} CHART`, size: 'medium', asset: chartAsset, data: { symbol: chartAsset, points, high, low, vol: ad?.volume || '0' } })
  }

  // Heatmap — asset-specific becomes asset_overview, market-wide stays heatmap
  if (/\bheatmap\b/.test(m)) {
    if (primaryAsset && !isMarketWide) {
      const ad = ASSET_DATA[primaryAsset]
      if (ad) {
        result.push({ type: 'asset_overview', title: `${primaryAsset} HEAT MAP`, size: 'medium', asset: primaryAsset, data: ad })
      }
    } else {
      result.push({ type: 'heatmap', title: 'MARKET HEATMAP', size: 'large' })
    }
  }

  // Sentiment — asset-specific if asset mentioned
  if (/\bsentiment\b/.test(m)) {
    if (primaryAsset) {
      const ad = ASSET_DATA[primaryAsset]
      if (ad) {
        result.push({ type: 'asset_overview', title: `${primaryAsset} SENTIMENT`, size: 'medium', asset: primaryAsset, data: ad })
      }
    } else {
      result.push({ type: 'sentiment_gauge', title: 'MARKET SENTIMENT', size: 'small' })
    }
  }

  // Funding — asset-specific if asset mentioned
  if (/\bfunding/.test(m)) {
    if (primaryAsset) {
      const ad = ASSET_DATA[primaryAsset]
      if (ad) {
        result.push({ type: 'asset_overview', title: `${primaryAsset} FUNDING`, size: 'medium', asset: primaryAsset, data: ad })
      }
    } else {
      result.push({ type: 'funding_rates', title: 'FUNDING RATES', size: 'small' })
    }
  }

  // Research — asset-specific
  if (/\bresearch\b/.test(m)) {
    const researchAsset = primaryAsset || 'BTC'
    result.push({ type: 'research', title: `RESEARCH: ${researchAsset}`, size: 'medium', asset: researchAsset, data: { asset: researchAsset } })
  }

  // Comparison — extract two assets or default BTC vs ETH
  if (/\bcompar/.test(m)) {
    const a1 = assets[0] || 'BTC'
    const a2 = assets[1] || (a1 === 'BTC' ? 'ETH' : 'BTC')
    result.push({ type: 'comparison', title: `${a1} vs ${a2}`, size: 'medium', data: { assets: [a1, a2] } })
  }

  // Portfolio — always generic
  if (/\bportfolio\b/.test(m)) {
    result.push({ type: 'portfolio', title: 'PORTFOLIO', size: 'medium' })
    result.push({ type: 'positions', title: 'OPEN POSITIONS', size: 'medium' })
  }

  if (/\bposition/.test(m) && !/\bportfolio\b/.test(m))
    result.push({ type: 'positions', title: 'OPEN POSITIONS', size: 'medium' })
  if (/\brisk\b/.test(m))
    result.push({ type: 'risk_dashboard', title: 'RISK DASHBOARD', size: 'medium' })
  if (/\bcorrelation/.test(m))
    result.push({ type: 'correlation_matrix', title: 'CORRELATION MATRIX', size: 'medium' })
  if (/\bwhale/.test(m))
    result.push({ type: 'whale_activity', title: 'WHALE ACTIVITY', size: 'small' })
  if (/\bnews\b/.test(m))
    result.push({ type: 'news_feed', title: 'NEWS FEED', size: 'small' })
  if (/\btrade\b/.test(m) && !/training/.test(m))
    result.push({ type: 'trade_form', title: 'QUICK TRADE', size: 'small' })
  if (/\bcoach|advice|mentor/.test(m))
    result.push({ type: 'coaching', title: 'ATLAS COACHING', size: 'small' })
  if (/\bp&?l|profit|loss/.test(m))
    result.push({ type: 'pnl_chart', title: 'P&L — 7 DAYS', size: 'medium' })
  if (/\bgoal/.test(m))
    result.push({ type: 'goal_tracker', title: 'GOAL TRACKER', size: 'small' })

  return result
}

/* ── auto-placement — pixel-based grid with no overlap ── */
const ROW_H = 280
function autoPlace(existing: Widget[], size: WidgetSize): { x: number; y: number } {
  const w = SIZE_W[size]
  const step = SIZE_W.small + COL_GAP  // 296px grid step

  for (let row = 0; row < 20; row++) {
    const y = GRID_START_Y + row * ROW_H
    for (let px = GRID_START_X; px + w < 1800; px += step) {
      const x = px
      // Check overlap against ALL existing widgets
      const hit = existing.some(ew => {
        const ewW = SIZE_W[ew.size]
        const ewH = ROW_H - 16
        return !(x + w + COL_GAP <= ew.x || x >= ew.x + ewW + COL_GAP ||
                 y + ewH <= ew.y || y >= ew.y + ewH)
      })
      if (!hit) return { x, y }
    }
  }
  return { x: GRID_START_X, y: GRID_START_Y + existing.length * ROW_H }
}

/* ── Atlas response generator ── */
function generateResponse(msg: string): string {
  const m = msg.toLowerCase()
  if (/btc|bitcoin/.test(m)) return 'Bitcoin is holding strong above $68K. Momentum is bullish on the daily. I have spawned the price card for you.'
  if (/eth|ethereum/.test(m)) return 'Ethereum at $3,790 — slightly below resistance. Watch the $3,850 level. Here is your ETH card.'
  if (/sol|solana/.test(m)) return 'Solana is on fire today. +5.8% and DEX volume is surging. Card is live on your canvas.'
  if (/heatmap/.test(m)) return 'Market heatmap deployed. Green sectors dominating today — SUI and NEAR leading alt momentum.'
  if (/portfolio/.test(m)) return 'Your portfolio and positions are now on canvas. Overall allocation looks healthy, 72% crypto exposure.'
  if (/risk/.test(m)) return 'Risk dashboard is live. Your current composite score is 62/100 — moderate. Position sizing looks good.'
  if (/whale/.test(m)) return 'Whale tracker deployed. Large BTC move to Coinbase 12 minutes ago — potential sell pressure. Stay alert.'
  if (/sentiment/.test(m)) return 'Sentiment gauge shows 68 — Greed zone. Historically, readings above 75 signal potential local tops.'
  if (/funding/.test(m)) return 'Funding rates displayed. SOL and DOGE are elevated — crowded longs. ETH funding is negative, contrarian signal.'
  if (/news/.test(m)) return 'News feed is live. SEC ETF approval is the top story. Market structure looks constructive.'
  if (/trade/.test(m)) return 'Quick trade form ready. Remember your risk rules — max 2% per trade, always set stops.'
  if (/coach|advice/.test(m)) return 'I see your recent trades. Your win rate is solid but you are cutting winners short. Let profits run on trend days.'
  if (/correlation/.test(m)) return 'Correlation matrix deployed. BTC-ETH at 0.87 is high. Consider SOL for diversification — lower correlation.'
  if (/research/.test(m)) return 'Research card spawned for BTC. Fundamentals remain strong post-halving. On-chain metrics are bullish.'
  if (/compar/.test(m)) return 'Comparison widget ready. BTC vs ETH — Bitcoin leads on momentum, Ethereum on dev activity and burns.'
  if (/p&?l|profit/.test(m)) return 'Your 7-day P&L is on canvas. Net positive $1,570. Wednesday was your best day — those FOMC trades hit.'
  if (/goal/.test(m)) return 'Goal tracker deployed. You are 72% to your weekly target. Keep the discipline and you will hit it by Friday.'
  return 'I have analyzed your request. Let me know if you want me to pull up any charts, data, or tools. Try asking about BTC, heatmap, portfolio, risk, or any asset.'
}

/* ── widget renderers ── */
function RenderPriceCard({ data }: { data: any }) {
  const up = data.change >= 0
  const pts = data.prices || [0, 0, 0, 0, 0]
  const min = Math.min(...pts), max = Math.max(...pts)
  const norm = pts.map((p: number) => 30 - ((p - min) / (max - min || 1)) * 28)
  return (
    <div>
      <div style={{ fontSize: 13, color: '#8892a4', fontFamily: 'Inter', marginBottom: 4 }}>{data.symbol}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: '#fff', fontFamily: 'JetBrains Mono, monospace' }}>
        ${data.price.toLocaleString()}
      </div>
      <div style={{ fontSize: 14, color: up ? G : R, fontWeight: 600, marginTop: 2 }}>
        {up ? '+' : ''}{data.change}% 24h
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

function RenderPriceChart({ data, spawning }: { data: any; spawning?: boolean }) {
  const pts = data.points || [0, 0, 0, 0, 0, 0, 0]
  const min = Math.min(...pts), max = Math.max(...pts)
  const norm = pts.map((p: number) => 120 - ((p - min) / (max - min || 1)) * 110)
  const pathD = norm.map((y: number, i: number) => `${i === 0 ? 'M' : 'L'}${i * 58},${y}`).join(' ')
  return (
    <div>
      <div style={{ fontSize: 13, color: '#8892a4', marginBottom: 6 }}>{data.symbol} — 7 Day</div>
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
        <span>H <span style={{ color: G }}>${data.high?.toLocaleString()}</span></span>
        <span>L <span style={{ color: R }}>${data.low?.toLocaleString()}</span></span>
        <span>Vol <span style={{ color: '#fff' }}>{data.vol}</span></span>
      </div>
    </div>
  )
}

function RenderHeatmap({ spawning }: { spawning?: boolean }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
      {MOCK_HEATMAP.map((t, index) => {
        const bg = t.c > 3 ? '#166534' : t.c > 0 ? '#14532d80' : t.c > -3 ? '#7f1d1d80' : '#991b1b'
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
            <div style={{ fontSize: 10, color: t.c >= 0 ? G : R, fontWeight: 600 }}>
              {t.c > 0 ? '+' : ''}{t.c}%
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
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {MOCK_POSITIONS.map((p, i) => {
        const pnl = p.dir === 'LONG' ? (p.current - p.entry) * p.size : (p.entry - p.current) * p.size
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
              {up ? '+' : ''}{pnl >= 1000 || pnl <= -1000 ? '$' + pnl.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '$' + pnl.toFixed(2)}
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
          <>
            <div key={'l' + ri} style={{ fontSize: 10, color: '#8892a4', fontWeight: 600, display: 'flex', alignItems: 'center' }}>{labels[ri]}</div>
            {row.map((v, ci) => (
              <div key={ri + '-' + ci} style={{
                background: ri === ci ? '#1a2538' : cellColor(v) + '30',
                color: ri === ci ? '#8892a4' : cellColor(v),
                fontSize: 10, fontWeight: 600, textAlign: 'center', padding: '4px 0', borderRadius: 3,
                fontFamily: 'JetBrains Mono, monospace',
              }}>{v.toFixed(2)}</div>
            ))}
          </>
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
  const syms = data?.assets || ['BTC', 'ETH']
  const assets = syms.map((s: string) => {
    const ad = ASSET_DATA[s]
    return ad
      ? { symbol: s, price: ad.price, d1: ad.change24h, d7: ad.change7d, mcap: ad.mcap, vol: ad.volume }
      : { symbol: s, price: 0, d1: 0, d7: 0, mcap: '—', vol: '—' }
  })
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: '4px 8px', fontSize: 12 }}>
      <div />
      {assets.map(a => <div key={a.symbol} style={{ textAlign: 'center', fontWeight: 700, color: '#fff', fontSize: 14 }}>{a.symbol}</div>)}

      <div style={{ color: '#8892a4' }}>Price</div>
      {assets.map(a => <div key={a.symbol} style={{ textAlign: 'center', color: '#fff', fontFamily: 'JetBrains Mono, monospace' }}>${a.price.toLocaleString()}</div>)}

      <div style={{ color: '#8892a4' }}>24h</div>
      {assets.map(a => <div key={a.symbol} style={{ textAlign: 'center', color: a.d1 >= 0 ? G : R, fontWeight: 600 }}>{a.d1 > 0 ? '+' : ''}{a.d1}%</div>)}

      <div style={{ color: '#8892a4' }}>7d</div>
      {assets.map(a => <div key={a.symbol} style={{ textAlign: 'center', color: a.d7 >= 0 ? G : R, fontWeight: 600 }}>{a.d7 > 0 ? '+' : ''}{a.d7}%</div>)}

      <div style={{ color: '#8892a4' }}>MCap</div>
      {assets.map(a => <div key={a.symbol} style={{ textAlign: 'center', color: '#fff' }}>${a.mcap}</div>)}

      <div style={{ color: '#8892a4' }}>Volume</div>
      {assets.map(a => <div key={a.symbol} style={{ textAlign: 'center', color: '#fff' }}>${a.vol}</div>)}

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
        Your average winner-to-loser ratio is 1.2:1 — aim for 2:1 by letting runners breathe.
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
              <div style={{
                fontSize: 9, color: positive ? G : R, fontFamily: 'JetBrains Mono, monospace', marginBottom: 2,
              }}>{positive ? '+' : ''}{d.pnl}</div>
              <div style={{
                width: '100%', height: h, borderRadius: 3,
                background: positive ? G : R,
                opacity: 0.8,
              }} />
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

/* ── counting-up number display ── */
function CountUp({ target, prefix = '', suffix = '', decimals = 2, duration = 500 }: { target: number; prefix?: string; suffix?: string; decimals?: number; duration?: number }) {
  const [display, setDisplay] = useState(0)
  const frameRef = useRef<number>(0)
  const startRef = useRef<number>(0)

  useEffect(() => {
    startRef.current = performance.now()
    const animate = (now: number) => {
      const elapsed = now - startRef.current
      const progress = Math.min(elapsed / duration, 1)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(target * eased)
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate)
      }
    }
    frameRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frameRef.current)
  }, [target, duration])

  const formatted = Math.abs(target) < 0.01
    ? display.toFixed(Math.max(decimals, 7))
    : display.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

  return <span>{prefix}{formatted}{suffix}</span>
}

/* ── Asset Overview — single-asset deep view ── */
function RenderAssetOverview({ data, spawning }: { data: any; spawning?: boolean }) {
  const ad = data
  if (!ad) return <div style={{ color: '#8892a4' }}>No data available</div>
  const up24 = ad.change24h >= 0
  const up7d = ad.change7d >= 0
  const sentimentColor = ad.sentiment === 'bullish' ? G : ad.sentiment === 'bearish' ? R : A
  const pts = ad.miniChart || [0, 0, 0, 0, 0, 0, 0]
  const min = Math.min(...pts), max = Math.max(...pts)
  const norm = pts.map((p: number) => 55 - ((p - min) / (max - min || 1)) * 50)
  const pathD = norm.map((y: number, i: number) => `${i === 0 ? 'M' : 'L'}${i * 55},${y}`).join(' ')

  return (
    <div>
      {/* Price — big number */}
      <div style={{ fontSize: 32, fontWeight: 700, color: '#fff', fontFamily: 'JetBrains Mono, monospace', marginBottom: 4 }}>
        <CountUp target={ad.price} prefix="$" decimals={ad.price < 1 ? 4 : ad.price < 100 ? 2 : 0} />
      </div>

      {/* 24h / 7d changes */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
        <div>
          <span style={{ fontSize: 10, color: '#6b7280' }}>24h </span>
          <span style={{ fontSize: 14, fontWeight: 600, color: up24 ? G : R }}>
            {up24 ? '+' : ''}{ad.change24h}%
          </span>
        </div>
        <div>
          <span style={{ fontSize: 10, color: '#6b7280' }}>7d </span>
          <span style={{ fontSize: 14, fontWeight: 600, color: up7d ? G : R }}>
            {up7d ? '+' : ''}{ad.change7d}%
          </span>
        </div>
      </div>

      {/* Mini chart with line-draw animation */}
      <svg width="100%" height="60" viewBox="0 0 330 60" style={{ marginBottom: 10 }}>
        <defs>
          <linearGradient id="aoGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={up24 ? G : R} stopOpacity="0.2" />
            <stop offset="100%" stopColor={up24 ? G : R} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={pathD + ' L330,60 L0,60 Z'} fill="url(#aoGrad)" />
        <path d={pathD} fill="none" stroke={up24 ? G : R} strokeWidth={2}
          strokeDasharray={spawning ? '1000' : 'none'}
          style={spawning ? { animation: 'chartDraw 800ms ease-out forwards', animationDelay: '300ms' } : {}}
        />
      </svg>

      {/* Stats grid */}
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

      {/* Key levels */}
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

/* ── render switch ── */
function renderWidgetContent(widget: Widget, spawning?: boolean) {
  switch (widget.type) {
    case 'asset_overview': return <RenderAssetOverview data={widget.data} spawning={spawning} />
    case 'price_card': return <RenderPriceCard data={widget.data} />
    case 'price_chart': return <RenderPriceChart data={widget.data} spawning={spawning} />
    case 'heatmap': return <RenderHeatmap spawning={spawning} />
    case 'portfolio': return <RenderPortfolio />
    case 'positions': return <RenderPositions />
    case 'trade_form': return <RenderTradeForm />
    case 'risk_dashboard': return <RenderRiskDashboard />
    case 'correlation_matrix': return <RenderCorrelationMatrix />
    case 'sentiment_gauge': return <RenderSentimentGauge />
    case 'whale_activity': return <RenderWhaleActivity />
    case 'funding_rates': return <RenderFundingRates />
    case 'research': return <RenderResearch data={widget.data} />
    case 'comparison': return <RenderComparison data={widget.data} />
    case 'news_feed': return <RenderNewsFeed />
    case 'coaching': return <RenderCoaching />
    case 'pnl_chart': return <RenderPnlChart />
    case 'goal_tracker': return <RenderGoalTracker />
    default: return <div style={{ color: '#8892a4' }}>Unknown widget</div>
  }
}

/* ═══════════════════════════════════════════════════════════════ */
/* ══ MAIN COMPONENT ═══════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════ */

export default function AtlasCanvas() {
  const [widgets, setWidgets] = useState<Widget[]>([])
  const [minimized, setMinimized] = useState<Widget[]>([])
  const [input, setInput] = useState('')
  const [atlasResponse, setAtlasResponse] = useState('')
  const [showResponse, setShowResponse] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [orbPulse, setOrbPulse] = useState<'idle' | 'thinking' | 'active'>('idle')
  const [spawnAnim, setSpawnAnim] = useState<Set<string>>(new Set())

  const canvasRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const responseTimer = useRef<any>(null)

  /* ── focus input on mount ── */
  useEffect(() => { inputRef.current?.focus() }, [])

  /* ── drag handling ── */
  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!dragging) return
    setWidgets(prev => prev.map(w =>
      w.id === dragging ? { ...w, x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y } : w
    ))
  }, [dragging, dragOffset])

  const onMouseUp = useCallback(() => { setDragging(null) }, [])

  useEffect(() => {
    if (dragging) {
      window.addEventListener('mousemove', onMouseMove)
      window.addEventListener('mouseup', onMouseUp)
      return () => {
        window.removeEventListener('mousemove', onMouseMove)
        window.removeEventListener('mouseup', onMouseUp)
      }
    }
  }, [dragging, onMouseMove, onMouseUp])

  /* ── widget actions ── */
  const closeWidget = (id: string) => {
    setWidgets(prev => prev.filter(w => w.id !== id))
  }

  const minimizeWidget = (id: string) => {
    setWidgets(prev => {
      const w = prev.find(wi => wi.id === id)
      if (w) setMinimized(m => [...m, w])
      return prev.filter(wi => wi.id !== id)
    })
  }

  const restoreWidget = (id: string) => {
    setMinimized(prev => {
      const w = prev.find(wi => wi.id === id)
      if (w) setWidgets(ws => [...ws, w])
      return prev.filter(wi => wi.id !== id)
    })
  }

  const cycleSize = (id: string) => {
    const order: WidgetSize[] = ['small', 'medium', 'large']
    setWidgets(prev => prev.map(w => {
      if (w.id !== id) return w
      const idx = order.indexOf(w.size)
      return { ...w, size: order[(idx + 1) % 3] }
    }))
  }

  /* ── submit message ── */
  const handleSubmit = async (override?: string) => {
    const msg = (override || input).trim()
    if (!msg) return
    setInput('')
    setOrbPulse('thinking')

    // detect widgets from message
    const detected = detectWidgets(msg)

    // filter duplicates (same type + same title)
    const newWidgets: Widget[] = []
    for (const d of detected) {
      const exists = widgets.some(w => w.type === d.type && w.title === d.title)
      if (!exists) {
        const pos = autoPlace([...widgets, ...newWidgets], d.size)
        const id = d.type + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)
        newWidgets.push({ id, ...d, ...pos, spawned: Date.now() })
      }
    }

    // spawn with animation
    if (newWidgets.length > 0) {
      const animIds = new Set(newWidgets.map(w => w.id))
      setSpawnAnim(animIds)
      setWidgets(prev => [...prev, ...newWidgets.map(w => ({ ...w, spawning: true }))])
      setTimeout(() => {
        setSpawnAnim(new Set())
        setWidgets(prev => prev.map(w => animIds.has(w.id) ? { ...w, spawning: false } : w))
      }, 600)
    }

    // generate response
    let responseText = generateResponse(msg)

    // try real API call (fallback to local)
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

    // show toast
    setAtlasResponse(responseText)
    setShowResponse(true)
    setOrbPulse('active')

    if (responseTimer.current) clearTimeout(responseTimer.current)
    responseTimer.current = setTimeout(() => {
      setShowResponse(false)
      setOrbPulse('idle')
    }, 5000)
  }

  /* ── start drag ── */
  const startDrag = (id: string, e: React.MouseEvent) => {
    const w = widgets.find(wi => wi.id === id)
    if (!w) return
    setDragging(id)
    setDragOffset({ x: e.clientX - w.x, y: e.clientY - w.y })
    // bring to front
    setWidgets(prev => {
      const target = prev.find(wi => wi.id === id)
      if (!target) return prev
      return [...prev.filter(wi => wi.id !== id), target]
    })
  }

  /* ── grid dots pattern ── */
  const gridDots = `radial-gradient(circle, #1a253830 1px, transparent 1px)`

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: BG,
      backgroundImage: gridDots,
      backgroundSize: '24px 24px',
      fontFamily: 'Inter, system-ui, sans-serif',
      overflow: 'hidden',
      userSelect: dragging ? 'none' : 'auto',
    }}>

      {/* ── Canvas (scrollable area for widgets) ── */}
      <div ref={canvasRef} style={{
        position: 'absolute', inset: 0,
        overflow: 'auto',
        paddingBottom: 80,
      }}>
        {widgets.map((widget, idx) => {
          const isSpawning = spawnAnim.has(widget.id)
          const isDragging = dragging === widget.id
          return (
            <div
              key={widget.id}
              style={{
                position: 'absolute',
                left: widget.x,
                top: widget.y,
                width: SIZE_W[widget.size],
                background: CD,
                border: `1px solid ${isDragging ? B : BD}`,
                borderRadius: isSpawning ? undefined : 10,
                overflow: 'hidden',
                boxShadow: isDragging
                  ? `0 8px 32px rgba(26,143,255,0.25), 0 4px 20px rgba(0,0,0,0.5)`
                  : '0 4px 20px rgba(0,0,0,0.5)',
                zIndex: isDragging ? 100 : idx + 1,
                transition: isDragging ? 'none' : (isSpawning ? 'none' : 'box-shadow 0.3s ease, border-color 0.3s ease'),
                animation: isSpawning ? 'widgetGrow 600ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards' : undefined,
              }}
            >
              {/* Header */}
              <div
                onMouseDown={(e) => startDrag(widget.id, e)}
                style={{
                  display: 'flex', alignItems: 'center',
                  padding: '8px 12px',
                  borderBottom: `1px solid ${BD}`,
                  cursor: isDragging ? 'grabbing' : 'grab',
                  background: isDragging ? '#0e1525' : 'transparent',
                }}
              >
                <span style={{ fontSize: 11, color: B, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase' }}>
                  {widget.title}
                </span>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                  <button
                    onClick={() => cycleSize(widget.id)}
                    style={{
                      width: 20, height: 20, borderRadius: 4,
                      border: `1px solid ${BD}`, background: 'transparent',
                      color: '#6b7280', fontSize: 10, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                    title="Resize"
                  >
                    {widget.size === 'small' ? 'S' : widget.size === 'medium' ? 'M' : 'L'}
                  </button>
                  <button
                    onClick={() => minimizeWidget(widget.id)}
                    style={{
                      width: 20, height: 20, borderRadius: 4,
                      border: `1px solid ${BD}`, background: 'transparent',
                      color: '#6b7280', fontSize: 14, cursor: 'pointer', lineHeight: '16px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >&minus;</button>
                  <button
                    onClick={() => closeWidget(widget.id)}
                    style={{
                      width: 20, height: 20, borderRadius: 4,
                      border: `1px solid ${BD}`, background: 'transparent',
                      color: '#6b7280', fontSize: 14, cursor: 'pointer', lineHeight: '16px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >&times;</button>
                </div>
              </div>
              {/* Content */}
              <div style={{ padding: 12 }}>
                {renderWidgetContent(widget, isSpawning)}
              </div>
            </div>
          )
        })}

        {/* Empty state */}
        {widgets.length === 0 && minimized.length === 0 && (
          <div style={{
            position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            textAlign: 'center', maxWidth: 420,
          }}>
            <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={B} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            </div>
            <div style={{ fontSize: 18, color: '#c9d1d9', fontWeight: 600, marginBottom: 8 }}>
              Your Atlas Canvas is empty
            </div>
            <div style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.6 }}>
              Start talking to Atlas below. Ask about BTC price, market heatmap, your portfolio, risk dashboard, whale activity, or anything else. Widgets will appear on this canvas as you explore.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 16 }}>
              {['Show me BTC', 'Market heatmap', 'My portfolio', 'Risk dashboard', 'Whale activity', 'Latest news'].map(q => (
                <button
                  key={q}
                  onClick={() => handleSubmit(q)}
                  style={{
                    padding: '6px 12px', borderRadius: 6,
                    border: `1px solid ${BD}`, background: CD,
                    color: '#8892a4', fontSize: 12, cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = B; e.currentTarget.style.color = '#fff' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = BD; e.currentTarget.style.color = '#8892a4' }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Atlas Orb (top-right) ── */}
      <div style={{
        position: 'fixed', top: 16, right: 20,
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
          position: 'fixed', top: 64, right: 20,
          maxWidth: 360, padding: '12px 16px',
          background: CD, border: `1px solid ${B}30`,
          borderRadius: 10, boxShadow: `0 8px 32px rgba(0,0,0,0.6), 0 0 20px ${B}10`,
          zIndex: 200,
          animation: 'fadeSlideIn 0.3s ease-out',
        }}>
          <div style={{ fontSize: 10, color: B, fontWeight: 600, letterSpacing: 1, marginBottom: 6 }}>ATLAS</div>
          <div style={{ fontSize: 13, color: '#c9d1d9', lineHeight: 1.6 }}>{atlasResponse}</div>
        </div>
      )}

      {/* ── Minimized Dock (bottom-left) ── */}
      {minimized.length > 0 && (
        <div style={{
          position: 'fixed', bottom: 16, left: 16,
          display: 'flex', gap: 6, zIndex: 150,
          flexWrap: 'wrap', maxWidth: 400,
        }}>
          {minimized.map(w => (
            <button
              key={w.id}
              onClick={() => restoreWidget(w.id)}
              style={{
                padding: '4px 10px', borderRadius: 6,
                border: `1px solid ${BD}`, background: CD,
                color: B, fontSize: 10, fontWeight: 600,
                cursor: 'pointer', letterSpacing: 0.5,
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = B; e.currentTarget.style.background = '#0e1525' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = BD; e.currentTarget.style.background = CD }}
            >
              {w.title}
            </button>
          ))}
        </div>
      )}

      {/* ── Chat Input (bottom center) ── */}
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
          }}>
            Send
          </button>
        </form>
      </div>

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
            border-radius: 10px;
            max-height: 600px;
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
