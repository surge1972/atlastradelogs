const COINGECKO_IDS: Record<string, string> = {
  BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', BNB: 'binancecoin',
  XRP: 'ripple', DOGE: 'dogecoin', ADA: 'cardano', AVAX: 'avalanche-2',
  LINK: 'chainlink', DOT: 'polkadot', MATIC: 'matic-network', UNI: 'uniswap',
}

export interface TokenPrice {
  symbol: string
  name: string
  price: number
  change: number
}

const FALLBACK: TokenPrice[] = [
  { symbol: 'BTC', name: 'Bitcoin', price: 61743, change: -2.6 },
  { symbol: 'ETH', name: 'Ethereum', price: 1601, change: -8.9 },
  { symbol: 'SOL', name: 'Solana', price: 64.42, change: -4.8 },
  { symbol: 'BNB', name: 'BNB', price: 577, change: -3.6 },
  { symbol: 'XRP', name: 'Ripple', price: 2.85, change: 1.6 },
  { symbol: 'DOGE', name: 'Dogecoin', price: 0.45, change: 8.3 },
  { symbol: 'ADA', name: 'Cardano', price: 1.12, change: -1.2 },
  { symbol: 'AVAX', name: 'Avalanche', price: 42.67, change: 5.1 },
  { symbol: 'LINK', name: 'Chainlink', price: 28.45, change: 2.9 },
  { symbol: 'DOT', name: 'Polkadot', price: 11.82, change: -0.5 },
  { symbol: 'MATIC', name: 'Polygon', price: 1.85, change: 6.2 },
  { symbol: 'UNI', name: 'Uniswap', price: 18.34, change: 3.5 },
]

let cachedPrices: TokenPrice[] = FALLBACK
let lastFetch = 0

export async function fetchPrices(): Promise<TokenPrice[]> {
  const now = Date.now()
  if (now - lastFetch < 30000) return cachedPrices // cache 30s

  try {
    const ids = Object.values(COINGECKO_IDS).join(',')
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
    )
    if (!res.ok) return cachedPrices

    const data = await res.json()
    const prices: TokenPrice[] = []

    for (const [symbol, cgId] of Object.entries(COINGECKO_IDS)) {
      const d = data[cgId]
      if (d) {
        prices.push({
          symbol,
          name: FALLBACK.find(f => f.symbol === symbol)?.name || symbol,
          price: d.usd || 0,
          change: d.usd_24h_change || 0,
        })
      }
    }

    if (prices.length > 0) {
      cachedPrices = prices
      lastFetch = now
    }
    return cachedPrices
  } catch {
    return cachedPrices
  }
}

export function getCachedPrices(): TokenPrice[] {
  return cachedPrices
}
