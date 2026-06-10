import React, { useState, useEffect, useRef } from 'react';

const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b';
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538';
const MONO = "'JetBrains Mono', monospace";
const SANS = "'Inter', sans-serif";
const DIM = '#64748b';
const WHITE = '#e2e8f0';
const BRIGHT = '#f8fafc';

/* ── helpers ── */
const jitter = (base: number, pct = 0.003) =>
  +(base * (1 + (Math.random() - 0.5) * 2 * pct)).toFixed(2);

const fmtUSD = (n: number) =>
  n >= 1000 ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `$${n.toFixed(2)}`;

const fmtPct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;

/* ── keyframes injected once ── */
const STYLE_ID = 'watchtower-keyframes';
const ensureKeyframes = () => {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes wt-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.3)} }
    @keyframes wt-slideIn { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }
    @keyframes wt-scroll { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
    @keyframes wt-flash { 0%{background:rgba(26,143,255,.18)} 100%{background:transparent} }
  `;
  document.head.appendChild(style);
};

/* ── types ── */
interface Position { asset: string; dir: 'Long' | 'Short'; pnl: number; }
interface WhaleEntry { text: string; time: string; sentiment: 'bullish' | 'bearish' | 'neutral'; }
interface WatchlistRow { asset: string; price: number; d1: number; d7: number; vol: string; signal: string; }
interface NewsItem { headline: string; time: string; sentiment: 'Bullish' | 'Bearish' | 'Neutral'; }
interface Alert { icon: string; text: string; color: string; }

/* ── mock data ── */
const initPositions: Position[] = [
  { asset: 'BTC', dir: 'Long', pnl: 1.08 },
  { asset: 'ETH', dir: 'Long', pnl: -1.43 },
  { asset: 'SOL', dir: 'Short', pnl: 3.47 },
  { asset: 'ARB', dir: 'Long', pnl: -1.61 },
];

const whaleData: WhaleEntry[] = [
  { text: '\ud83d\udc0b 500 BTC transferred to Binance', time: '14m ago', sentiment: 'bearish' },
  { text: '\ud83d\udc0b 12,000 ETH withdrawn from Coinbase', time: '28m ago', sentiment: 'bullish' },
  { text: '\ud83d\udc0b 2M USDT minted', time: '45m ago', sentiment: 'neutral' },
  { text: '\ud83d\udc0b 8,500 SOL moved to unknown wallet', time: '1h ago', sentiment: 'neutral' },
  { text: '\ud83d\udc0b 1,200 BTC moved to cold storage', time: '2h ago', sentiment: 'bullish' },
];

const initWatchlist: WatchlistRow[] = [
  { asset: 'BTC', price: 69420.50, d1: 2.14, d7: 5.32, vol: '$32.1B', signal: 'STRONG BUY' },
  { asset: 'ETH', price: 3812.30, d1: -0.87, d7: 3.11, vol: '$14.8B', signal: 'BUY' },
  { asset: 'SOL', price: 148.65, d1: 4.21, d7: 12.05, vol: '$3.2B', signal: 'STRONG BUY' },
  { asset: 'ARB', price: 1.12, d1: -2.34, d7: -4.10, vol: '$890M', signal: 'SELL' },
  { asset: 'AVAX', price: 36.80, d1: 1.05, d7: 2.88, vol: '$620M', signal: 'BUY' },
  { asset: 'LINK', price: 14.92, d1: 3.67, d7: 8.44, vol: '$780M', signal: 'STRONG BUY' },
  { asset: 'OP', price: 2.45, d1: -0.41, d7: 1.22, vol: '$410M', signal: 'NEUTRAL' },
  { asset: 'SUI', price: 1.78, d1: 5.89, d7: 15.30, vol: '$1.1B', signal: 'BUY' },
];

const newsData: NewsItem[] = [
  { headline: 'Bitcoin ETF inflows hit $420M \u2014 highest since March', time: '2h ago', sentiment: 'Bullish' },
  { headline: 'SEC delays Solana ETF decision to August', time: '4h ago', sentiment: 'Bearish' },
  { headline: 'Whale accumulation pattern detected on LINK', time: '5h ago', sentiment: 'Bullish' },
  { headline: 'DeFi TVL reaches $95B \u2014 new 2024 high', time: '7h ago', sentiment: 'Bullish' },
  { headline: 'Binance announces SOL perpetual margin increase', time: '8h ago', sentiment: 'Neutral' },
  { headline: 'AI token narrative strengthening \u2014 FET, RENDER leading', time: '10h ago', sentiment: 'Bullish' },
];

const alerts: Alert[] = [
  { icon: '\u26a0\ufe0f', text: 'SOL funding rate elevated (0.023%) \u2014 potential squeeze', color: A },
  { icon: '\ud83d\udd34', text: 'ETH position approaching stop loss ($3,700)', color: R },
  { icon: '\ud83d\udfe2', text: 'BTC approaching take profit target ($70,000)', color: G },
  { icon: '\u26a0\ufe0f', text: 'High correlation detected: BTC + ETH + ARB (0.85+)', color: A },
  { icon: '\ud83d\udc0b', text: 'Large exchange inflow detected \u2014 500 BTC to Binance', color: A },
];

/* ── signal color mapping ── */
const sigColor = (s: string) => {
  if (s === 'STRONG BUY') return G;
  if (s === 'BUY') return '#86efac';
  if (s === 'NEUTRAL') return DIM;
  if (s === 'SELL') return R;
  if (s === 'STRONG SELL') return '#991b1b';
  return DIM;
};
const sentColor = (s: string) => (s === 'Bullish' || s === 'bullish') ? G : (s === 'Bearish' || s === 'bearish') ? R : DIM;

/* ── tiny sub-components ── */
const Badge: React.FC<{ text: string; color: string }> = ({ text, color }) => (
  <span style={{
    fontSize: 10, fontFamily: MONO, fontWeight: 600, color,
    background: color + '18', border: `1px solid ${color}40`,
    borderRadius: 3, padding: '1px 6px', whiteSpace: 'nowrap',
  }}>{text}</span>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{
    fontSize: 10, fontFamily: MONO, fontWeight: 700, color: DIM,
    textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 6,
    borderBottom: `1px solid ${BD}`, paddingBottom: 4,
  }}>{children}</div>
);

const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{
    background: CD, border: `1px solid ${BD}`, borderRadius: 6,
    padding: 10, ...style,
  }}>{children}</div>
);

/* ────────────────────── MAIN COMPONENT ────────────────────── */
export default function Watchtower() {
  const [scanAge, setScanAge] = useState(12);
  const [positions, setPositions] = useState(initPositions);
  const [watchlist, setWatchlist] = useState(initWatchlist);
  const [flashIdx, setFlashIdx] = useState<number | null>(null);
  const mountRef = useRef(false);

  useEffect(() => {
    ensureKeyframes();
    mountRef.current = true;

    // scan counter — every second
    const scanTimer = setInterval(() => {
      setScanAge(prev => (prev >= 59 ? 0 : prev + 1));
    }, 1000);

    // price jitter — every 5 seconds
    const priceTimer = setInterval(() => {
      setPositions(prev =>
        prev.map(p => ({ ...p, pnl: +(p.pnl + (Math.random() - 0.5) * 0.3).toFixed(2) }))
      );
      setWatchlist(prev =>
        prev.map(w => ({
          ...w,
          price: jitter(w.price),
          d1: +(w.d1 + (Math.random() - 0.5) * 0.2).toFixed(2),
        }))
      );
      setFlashIdx(Math.floor(Math.random() * 8));
      setTimeout(() => setFlashIdx(null), 600);
    }, 5000);

    return () => { clearInterval(scanTimer); clearInterval(priceTimer); };
  }, []);

  const portfolioValue = 10847;
  const portfolioChange = 127;
  const portfolioPct = 1.18;

  /* ── inline style shortcuts ── */
  const mono11: React.CSSProperties = { fontFamily: MONO, fontSize: 11 };
  const mono10: React.CSSProperties = { fontFamily: MONO, fontSize: 10 };
  const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
  const rowGap4: React.CSSProperties = { ...row, marginBottom: 4 };

  /* ── PnL bar helper ── */
  const PnlBar: React.FC<{ pnl: number; asset: string; dir: string }> = ({ pnl, asset, dir }) => {
    const c = pnl >= 0 ? G : R;
    const w = Math.min(Math.abs(pnl) * 18, 100);
    return (
      <div style={{ ...rowGap4, gap: 8 }}>
        <span style={{ ...mono10, color: WHITE, width: 72, flexShrink: 0 }}>{asset} {dir}</span>
        <div style={{ flex: 1, height: 6, background: BD, borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ width: `${w}%`, height: '100%', background: c, borderRadius: 3, transition: 'width .4s' }} />
        </div>
        <span style={{ ...mono10, color: c, width: 52, textAlign: 'right', flexShrink: 0 }}>{fmtPct(pnl)}</span>
      </div>
    );
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: BG, color: WHITE,
      fontFamily: SANS, display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* ══════ TOP BAR ══════ */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 16px', borderBottom: `1px solid ${BD}`, flexShrink: 0,
        background: CD,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 14, color: B, letterSpacing: 2 }}>
            ATLAS WATCHTOWER
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              width: 8, height: 8, borderRadius: '50%', background: G, display: 'inline-block',
              animation: 'wt-pulse 2s ease-in-out infinite',
            }} />
            <span style={{ ...mono10, color: G }}>MONITORING &mdash; 24/7 Active</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <span style={{ ...mono10, color: DIM }}>
            Last scan: <span style={{ color: WHITE }}>{scanAge} second{scanAge !== 1 ? 's' : ''} ago</span>
          </span>
          <span style={{
            ...mono10, fontWeight: 700, color: A,
            background: A + '18', border: `1px solid ${A}40`,
            borderRadius: 4, padding: '2px 8px',
          }}>3 alerts</span>
        </div>
      </div>

      {/* ══════ MAIN GRID ══════ */}
      <div style={{
        flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
        gap: 8, padding: 8, overflow: 'hidden', minHeight: 0,
      }}>
        {/* ── COLUMN 1: Portfolio Monitor ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
          <Card>
            <SectionTitle>Portfolio Monitor</SectionTitle>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 8 }}>
              <span style={{ fontFamily: MONO, fontSize: 24, fontWeight: 800, color: BRIGHT }}>
                {fmtUSD(portfolioValue)}
              </span>
              <span style={{ ...mono11, color: G, fontWeight: 600 }}>
                +${portfolioChange} ({fmtPct(portfolioPct)})
              </span>
            </div>

            {/* positions */}
            <div style={{ marginBottom: 10 }}>
              <div style={{ ...mono10, color: DIM, marginBottom: 6 }}>OPEN POSITIONS ({positions.length})</div>
              {positions.map(p => <PnlBar key={p.asset} pnl={p.pnl} asset={p.asset} dir={p.dir} />)}
            </div>

            {/* risk gauge */}
            <div style={{ ...rowGap4 }}>
              <span style={{ ...mono10, color: DIM }}>Portfolio Risk</span>
              <Badge text="MODERATE" color={A} />
            </div>

            {/* exposure */}
            <div style={{ marginTop: 6 }}>
              <div style={{ ...rowGap4 }}>
                <span style={{ ...mono10, color: DIM }}>Exposure</span>
                <span style={{ ...mono10, color: WHITE }}>73% deployed &middot; 27% cash</span>
              </div>
              <div style={{
                height: 6, background: BD, borderRadius: 3, overflow: 'hidden', marginTop: 4,
              }}>
                <div style={{ width: '73%', height: '100%', background: B, borderRadius: 3 }} />
              </div>
            </div>

            {/* correlation */}
            <div style={{ ...row, marginTop: 10, padding: '6px 8px', background: A + '10', border: `1px solid ${A}30`, borderRadius: 4 }}>
              <span style={{ ...mono10, color: A }}>BTC/ETH correlation 0.87 &mdash; HIGH</span>
              <Badge text="ALERT" color={A} />
            </div>
          </Card>
        </div>

        {/* ── COLUMN 2: Market Monitor ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
          {/* Whale Activity */}
          <Card style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <SectionTitle>Whale Activity</SectionTitle>
            <div style={{ flex: 1, overflow: 'auto' }}>
              {whaleData.map((w, i) => (
                <div key={i} style={{
                  ...rowGap4, gap: 8, padding: '5px 0',
                  borderBottom: i < whaleData.length - 1 ? `1px solid ${BD}` : 'none',
                  animation: 'wt-slideIn .5s ease-out backwards',
                  animationDelay: `${i * 0.1}s`,
                }}>
                  <span style={{ ...mono10, color: sentColor(w.sentiment), flex: 1 }}>{w.text}</span>
                  <span style={{ ...mono10, color: DIM, flexShrink: 0 }}>{w.time}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Funding & OI */}
          <Card style={{ flex: 1, overflow: 'hidden' }}>
            <SectionTitle>Funding &amp; Open Interest</SectionTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={rowGap4}>
                <span style={{ ...mono10, color: DIM }}>BTC Funding</span>
                <span style={{ ...mono10, color: G }}>+0.012%</span>
              </div>
              <div style={rowGap4}>
                <span style={{ ...mono10, color: DIM }}>ETH Funding</span>
                <span style={{ ...mono10, color: R }}>-0.005%</span>
              </div>
              <div style={rowGap4}>
                <span style={{ ...mono10, color: DIM }}>SOL Funding</span>
                <span style={{ ...mono10, color: A, fontWeight: 700 }}>+0.023% \u26a0</span>
              </div>
              <div style={{ height: 1, background: BD, margin: '4px 0' }} />
              <div style={rowGap4}>
                <span style={{ ...mono10, color: DIM }}>Total OI</span>
                <span style={{ ...mono10, color: WHITE }}>$28.4B <span style={{ color: G, fontSize: 9 }}>+3.2%</span></span>
              </div>
              <div style={rowGap4}>
                <span style={{ ...mono10, color: DIM }}>BTC OI</span>
                <span style={{ ...mono10, color: WHITE }}>$12.1B</span>
              </div>
              <div style={rowGap4}>
                <span style={{ ...mono10, color: DIM }}>ETH OI</span>
                <span style={{ ...mono10, color: WHITE }}>$8.2B</span>
              </div>
              <div style={{ height: 1, background: BD, margin: '4px 0' }} />
              <div style={rowGap4}>
                <span style={{ ...mono10, color: DIM }}>Liquidations 24h</span>
                <span style={{ ...mono10, color: R, fontWeight: 600 }}>$142M</span>
              </div>
              <div style={{ ...row, paddingLeft: 12 }}>
                <span style={{ ...mono10, color: R, fontSize: 9 }}>$89M longs</span>
                <span style={{ ...mono10, color: G, fontSize: 9 }}>$53M shorts</span>
              </div>
            </div>
          </Card>
        </div>

        {/* ── COLUMN 3: Watchlist & News ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
          {/* Watchlist */}
          <Card style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <SectionTitle>Watchlist Monitor</SectionTitle>
            <div style={{ flex: 1, overflow: 'auto' }}>
              {/* header */}
              <div style={{
                display: 'grid', gridTemplateColumns: '42px 1fr 56px 56px 58px 80px',
                gap: 4, padding: '0 0 4px', borderBottom: `1px solid ${BD}`, marginBottom: 2,
              }}>
                {['Asset', 'Price', '24h%', '7d%', 'Vol', 'Signal'].map(h => (
                  <span key={h} style={{ fontSize: 9, fontFamily: MONO, color: DIM, fontWeight: 600 }}>{h}</span>
                ))}
              </div>
              {/* rows */}
              {watchlist.map((w, i) => (
                <div key={w.asset} style={{
                  display: 'grid', gridTemplateColumns: '42px 1fr 56px 56px 58px 80px',
                  gap: 4, padding: '3px 0',
                  borderBottom: i < watchlist.length - 1 ? `1px solid ${BD}40` : 'none',
                  animation: flashIdx === i ? 'wt-flash .6s ease-out' : 'none',
                }}>
                  <span style={{ ...mono10, color: BRIGHT, fontWeight: 700 }}>{w.asset}</span>
                  <span style={{ ...mono10, color: WHITE }}>{w.price >= 1000 ? fmtUSD(w.price) : `$${w.price.toFixed(2)}`}</span>
                  <span style={{ ...mono10, color: w.d1 >= 0 ? G : R }}>{fmtPct(w.d1)}</span>
                  <span style={{ ...mono10, color: w.d7 >= 0 ? G : R }}>{fmtPct(w.d7)}</span>
                  <span style={{ fontSize: 9, fontFamily: MONO, color: DIM }}>{w.vol}</span>
                  <Badge text={w.signal} color={sigColor(w.signal)} />
                </div>
              ))}
            </div>
          </Card>

          {/* News Feed */}
          <Card style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <SectionTitle>News Feed</SectionTitle>
            <div style={{ flex: 1, overflow: 'auto' }}>
              {newsData.map((n, i) => (
                <div key={i} style={{
                  padding: '5px 0',
                  borderBottom: i < newsData.length - 1 ? `1px solid ${BD}40` : 'none',
                  display: 'flex', flexDirection: 'column', gap: 2,
                }}>
                  <span style={{ ...mono10, color: WHITE, lineHeight: 1.35 }}>{n.headline}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 9, fontFamily: MONO, color: DIM }}>{n.time}</span>
                    <Badge text={n.sentiment} color={sentColor(n.sentiment)} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* ══════ BOTTOM ALERT STRIP ══════ */}
      <div style={{
        flexShrink: 0, borderTop: `1px solid ${BD}`, background: CD,
        padding: '6px 0', overflow: 'hidden', height: 32,
      }}>
        <div style={{
          display: 'flex', gap: 48, whiteSpace: 'nowrap',
          animation: 'wt-scroll 40s linear infinite',
          width: 'max-content',
        }}>
          {/* duplicate for seamless loop */}
          {[...alerts, ...alerts].map((a, i) => (
            <span key={i} style={{ ...mono10, color: a.color }}>
              {a.icon} {a.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
