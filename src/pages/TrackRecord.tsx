import React, { useState } from 'react';

// --- Theme ---
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b';
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538';

// --- Types ---
type Period = '30d' | '90d' | '180d' | '365d';

interface PeriodData {
  totalReturn: number;
  totalReturnDollar: number;
  winRate: number;
  wins: number;
  totalTrades: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;
  maxDrawdownPct: number;
  maxDrawdownDollar: number;
  sharpe: number;
  bestMonth: string;
  bestMonthPct: number;
  worstMonth: string;
  worstMonthPct: number;
  currentStreak: number;
  totalRecommendations: number;
  approved: number;
  rejected: number;
  rejectedWouldWin: number;
  governanceVetos: number;
  vetoAccuracy: number;
  categories: { name: string; trades: number; winPct: number; avgPL: number }[];
  months: { label: string; pct: number }[];
}

interface TradeEntry {
  date: string;
  asset: string;
  direction: 'LONG' | 'SHORT';
  entry: string;
  exit: string;
  pnl: number;
  confidence: number;
  hash: string;
}

// --- Mock Data ---
const periodData: Record<Period, PeriodData> = {
  '30d': {
    totalReturn: 5.1, totalReturnDollar: 510, winRate: 67, wins: 52, totalTrades: 78,
    avgWin: 42.10, avgLoss: -21.50, profitFactor: 1.82, maxDrawdownPct: 4.1, maxDrawdownDollar: 410,
    sharpe: 1.32, bestMonth: 'June', bestMonthPct: 5.1, worstMonth: 'June', worstMonthPct: 5.1,
    currentStreak: 5, totalRecommendations: 102, approved: 78, rejected: 24,
    rejectedWouldWin: 38, governanceVetos: 9, vetoAccuracy: 78,
    categories: [
      { name: 'Spot', trades: 28, winPct: 68, avgPL: 35 },
      { name: 'Perps Long', trades: 31, winPct: 65, avgPL: 48 },
      { name: 'Perps Short', trades: 19, winPct: 70, avgPL: 39 },
    ],
    months: [{ label: 'Jun', pct: 5.1 }],
  },
  '90d': {
    totalReturn: 18.4, totalReturnDollar: 1840, winRate: 68, wins: 162, totalTrades: 238,
    avgWin: 45.20, avgLoss: -22.80, profitFactor: 1.98, maxDrawdownPct: 8.2, maxDrawdownDollar: 820,
    sharpe: 1.45, bestMonth: 'March', bestMonthPct: 8.2, worstMonth: 'February', worstMonthPct: -3.1,
    currentStreak: 5, totalRecommendations: 312, approved: 238, rejected: 74,
    rejectedWouldWin: 41, governanceVetos: 28, vetoAccuracy: 82,
    categories: [
      { name: 'Spot', trades: 87, winPct: 71, avgPL: 38 },
      { name: 'Perps Long', trades: 94, winPct: 65, avgPL: 52 },
      { name: 'Perps Short', trades: 57, winPct: 68, avgPL: 41 },
    ],
    months: [
      { label: 'Jan', pct: 4.2 }, { label: 'Feb', pct: -3.1 }, { label: 'Mar', pct: 8.2 },
      { label: 'Apr', pct: 2.8 }, { label: 'May', pct: 5.1 }, { label: 'Jun', pct: 1.2 },
    ],
  },
  '180d': {
    totalReturn: 32.7, totalReturnDollar: 3270, winRate: 66, wins: 323, totalTrades: 489,
    avgWin: 43.80, avgLoss: -24.10, profitFactor: 1.78, maxDrawdownPct: 11.3, maxDrawdownDollar: 1130,
    sharpe: 1.38, bestMonth: 'March', bestMonthPct: 8.2, worstMonth: 'December', worstMonthPct: -4.5,
    currentStreak: 5, totalRecommendations: 641, approved: 489, rejected: 152,
    rejectedWouldWin: 39, governanceVetos: 54, vetoAccuracy: 80,
    categories: [
      { name: 'Spot', trades: 178, winPct: 68, avgPL: 36 },
      { name: 'Perps Long', trades: 189, winPct: 64, avgPL: 49 },
      { name: 'Perps Short', trades: 122, winPct: 66, avgPL: 40 },
    ],
    months: [
      { label: 'Dec', pct: -4.5 }, { label: 'Jan', pct: 4.2 }, { label: 'Feb', pct: -3.1 },
      { label: 'Mar', pct: 8.2 }, { label: 'Apr', pct: 2.8 }, { label: 'May', pct: 5.1 },
      { label: 'Jun', pct: 1.2 },
    ],
  },
  '365d': {
    totalReturn: 61.2, totalReturnDollar: 6120, winRate: 65, wins: 551, totalTrades: 847,
    avgWin: 41.50, avgLoss: -25.30, profitFactor: 1.65, maxDrawdownPct: 14.8, maxDrawdownDollar: 1480,
    sharpe: 1.28, bestMonth: 'March', bestMonthPct: 8.2, worstMonth: 'August', worstMonthPct: -6.1,
    currentStreak: 5, totalRecommendations: 1109, approved: 847, rejected: 262,
    rejectedWouldWin: 36, governanceVetos: 91, vetoAccuracy: 79,
    categories: [
      { name: 'Spot', trades: 312, winPct: 67, avgPL: 34 },
      { name: 'Perps Long', trades: 328, winPct: 63, avgPL: 47 },
      { name: 'Perps Short', trades: 207, winPct: 65, avgPL: 38 },
    ],
    months: [
      { label: 'Jul', pct: 3.8 }, { label: 'Aug', pct: -6.1 }, { label: 'Sep', pct: 5.4 },
      { label: 'Oct', pct: 7.1 }, { label: 'Nov', pct: 2.2 }, { label: 'Dec', pct: -4.5 },
      { label: 'Jan', pct: 4.2 }, { label: 'Feb', pct: -3.1 }, { label: 'Mar', pct: 8.2 },
      { label: 'Apr', pct: 2.8 }, { label: 'May', pct: 5.1 }, { label: 'Jun', pct: 1.2 },
    ],
  },
};

const tradeLog: TradeEntry[] = [
  { date: 'Jun 7', asset: 'BTC', direction: 'LONG', entry: '$67,420', exit: '$68,150', pnl: 32.45, confidence: 84, hash: '0x7f3a...2b1c' },
  { date: 'Jun 6', asset: 'SOL', direction: 'SHORT', entry: '$178.50', exit: '$172.30', pnl: 52.10, confidence: 88, hash: '0xa2c1...9f4e' },
  { date: 'Jun 5', asset: 'DOGE', direction: 'LONG', entry: '$0.182', exit: '$0.165', pnl: -89.30, confidence: 32, hash: '0x3b7d...1a8c' },
  { date: 'Jun 4', asset: 'ETH', direction: 'LONG', entry: '$3,820', exit: '$3,905', pnl: 44.80, confidence: 79, hash: '0xd4e2...7c3f' },
  { date: 'Jun 3', asset: 'AVAX', direction: 'SHORT', entry: '$38.40', exit: '$36.10', pnl: 61.20, confidence: 82, hash: '0x91f8...4d2a' },
  { date: 'Jun 2', asset: 'BTC', direction: 'SHORT', entry: '$68,200', exit: '$67,050', pnl: 48.30, confidence: 76, hash: '0xe5a3...8b1d' },
  { date: 'Jun 1', asset: 'SOL', direction: 'LONG', entry: '$172.80', exit: '$176.40', pnl: 28.90, confidence: 71, hash: '0xc7d1...3e9f' },
  { date: 'May 31', asset: 'ARB', direction: 'LONG', entry: '$1.24', exit: '$1.18', pnl: -31.50, confidence: 45, hash: '0xb2f4...6a7c' },
  { date: 'May 30', asset: 'ETH', direction: 'SHORT', entry: '$3,890', exit: '$3,810', pnl: 38.40, confidence: 80, hash: '0x8c9e...2d4b' },
  { date: 'May 29', asset: 'BTC', direction: 'LONG', entry: '$66,800', exit: '$67,520', pnl: 55.60, confidence: 86, hash: '0xf1a7...5c8e' },
  { date: 'May 28', asset: 'MATIC', direction: 'LONG', entry: '$0.72', exit: '$0.68', pnl: -22.40, confidence: 41, hash: '0x6d3b...9f1a' },
  { date: 'May 27', asset: 'SOL', direction: 'LONG', entry: '$168.20', exit: '$174.90', pnl: 67.80, confidence: 91, hash: '0x4e8c...7b2d' },
];

interface Milestone {
  day: number;
  label: string;
  done: boolean;
  current?: boolean;
  locked?: boolean;
}

const milestones: Milestone[] = [
  { day: 1, label: 'Observer Activated', done: true },
  { day: 7, label: 'First 50 Predictions', done: true },
  { day: 30, label: 'First Month Complete \u2014 62% accuracy', done: true },
  { day: 60, label: 'Accuracy above 65% for 30 consecutive days', done: true },
  { day: 82, label: 'Current \u2014 68% accuracy', done: true, current: true },
  { day: 90, label: 'Minimum Track Record for Assisted Trading', done: false },
  { day: 180, label: 'Extended Track Record', done: false, locked: true },
  { day: 365, label: 'Full Autonomy Eligible', done: false, locked: true },
];

const deptContributions = [
  { name: 'Market Structure', desc: 'contributed to 34% of winning trades', pct: 34 },
  { name: 'Whale Intelligence', desc: 'early detection in 28% of winners', pct: 28 },
  { name: 'Governance VETO', desc: 'prevented 82% of would-be losers', pct: 82 },
  { name: 'Sentiment', desc: '68% accuracy (lowest \u2014 flagged for review)', pct: 68, flagged: true },
  { name: 'Risk Management', desc: 'max drawdown never exceeded 10% limit', pct: 100 },
];

// --- Styles ---
const S: Record<string, React.CSSProperties> = {
  root: {
    background: BG, color: '#e2e8f0', fontFamily: "'Inter', sans-serif",
    width: '100vw', height: '100vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
  },
  header: {
    padding: '14px 28px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    borderBottom: `1px solid ${BD}`, flexShrink: 0,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 16 },
  title: { fontSize: 18, fontWeight: 700, letterSpacing: 1.5, color: '#fff', margin: 0 },
  subtitle: {
    fontSize: 10, background: `${B}18`, color: B, padding: '3px 10px',
    borderRadius: 20, border: `1px solid ${B}40`, letterSpacing: 0.5,
  },
  pillGroup: { display: 'flex', gap: 4 },
  pill: {
    padding: '5px 14px', borderRadius: 20, fontSize: 11, fontWeight: 600,
    cursor: 'pointer', border: `1px solid ${BD}`, background: 'transparent', color: '#94a3b8',
    transition: 'all 0.2s',
  },
  pillActive: {
    background: `${B}25`, color: B, border: `1px solid ${B}60`,
  },
  gradeCircle: {
    width: 52, height: 52, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 20, fontWeight: 800, color: G, border: `2px solid ${G}`,
    boxShadow: `0 0 20px ${G}30, 0 0 40px ${G}15`,
    animation: 'gradePulse 3s ease-in-out infinite',
  },
  grid: {
    display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, padding: '14px 20px',
    flex: 1, overflow: 'hidden', minHeight: 0,
  },
  col: {
    display: 'flex', flexDirection: 'column' as const, gap: 10, overflow: 'hidden', minHeight: 0,
  },
  card: {
    background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: '12px 14px',
    flexShrink: 0,
  },
  cardScroll: {
    background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: '12px 14px',
    flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' as const, minHeight: 0,
  },
  cardTitle: {
    fontSize: 10, fontWeight: 700, letterSpacing: 1.2, color: '#64748b',
    textTransform: 'uppercase' as const, marginBottom: 10,
  },
  mono: { fontFamily: "'JetBrains Mono', monospace" },
  bottomBar: {
    padding: '8px 28px', borderTop: `1px solid ${BD}`, display: 'flex',
    alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, background: CD,
  },
};

// --- Component ---
export default function TrackRecord() {
  const [period, setPeriod] = useState<Period>('90d');
  const [hoveredTrade, setHoveredTrade] = useState<number | null>(null);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  const d = periodData[period];
  const maxBarAbs = Math.max(...d.months.map(m => Math.abs(m.pct)));

  return (
    <div style={S.root}>
      <style>{`
        @keyframes gradePulse {
          0%, 100% { box-shadow: 0 0 20px ${G}30, 0 0 40px ${G}15; }
          50% { box-shadow: 0 0 28px ${G}50, 0 0 56px ${G}25; }
        }
        @keyframes currentGlow {
          0%, 100% { box-shadow: 0 0 8px ${B}40; }
          50% { box-shadow: 0 0 16px ${B}70; }
        }
        .trade-row:hover { background: ${BD}60 !important; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${BD}; border-radius: 4px; }
      `}</style>

      {/* Header */}
      <div style={S.header}>
        <div style={S.headerLeft}>
          <h1 style={S.title}>ATLAS TRACK RECORD</h1>
          <span style={S.subtitle}>Verified by Observer. Immutable.</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={S.pillGroup}>
            {(['30d', '90d', '180d', '365d'] as Period[]).map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                style={{ ...S.pill, ...(period === p ? S.pillActive : {}) }}>
                {p}
              </button>
            ))}
          </div>
          <div style={S.gradeCircle}>B+</div>
        </div>
      </div>

      {/* Main Grid */}
      <div style={S.grid}>

        {/* LEFT COLUMN - Performance Summary */}
        <div style={S.col}>
          <div style={S.card}>
            <div style={S.cardTitle}>Performance Summary</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
              <span style={{ ...S.mono, fontSize: 28, fontWeight: 800, color: d.totalReturn >= 0 ? G : R }}>
                {d.totalReturn >= 0 ? '+' : ''}{d.totalReturn}%
              </span>
              <span style={{ ...S.mono, fontSize: 14, color: d.totalReturn >= 0 ? `${G}aa` : `${R}aa` }}>
                (${d.totalReturnDollar.toLocaleString()})
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px' }}>
              {[
                ['Win Rate', `${d.winRate}% (${d.wins}/${d.totalTrades})`],
                ['Avg Win', `+$${d.avgWin.toFixed(2)}`],
                ['Avg Loss', `$${d.avgLoss.toFixed(2)}`],
                ['Profit Factor', d.profitFactor.toFixed(2)],
                ['Max Drawdown', `${d.maxDrawdownPct}% ($${d.maxDrawdownDollar})`],
                ['Sharpe Ratio', d.sharpe.toFixed(2)],
                ['Best Month', `+${d.bestMonthPct}% (${d.bestMonth})`],
                ['Worst Month', `${d.worstMonthPct}% (${d.worstMonth})`],
                ['Current Streak', `${d.currentStreak} wins`],
              ].map(([label, val], i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 10, color: '#64748b' }}>{label}</span>
                  <span style={{ ...S.mono, fontSize: 11, color: '#cbd5e1', fontWeight: 600 }}>{val}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={S.card}>
            <div style={S.cardTitle}>Performance by Category</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr 1fr', gap: '5px 12px', fontSize: 11 }}>
              <span style={{ color: '#475569', fontWeight: 600, fontSize: 9 }}>CATEGORY</span>
              <span style={{ color: '#475569', fontWeight: 600, fontSize: 9, textAlign: 'right' }}>TRADES</span>
              <span style={{ color: '#475569', fontWeight: 600, fontSize: 9, textAlign: 'right' }}>WIN%</span>
              <span style={{ color: '#475569', fontWeight: 600, fontSize: 9, textAlign: 'right' }}>AVG P&L</span>
              {d.categories.map((c, i) => (
                <React.Fragment key={i}>
                  <span style={{ color: '#94a3b8', fontWeight: 500 }}>{c.name}</span>
                  <span style={{ ...S.mono, color: '#cbd5e1', textAlign: 'right' }}>{c.trades}</span>
                  <span style={{ ...S.mono, color: c.winPct >= 68 ? G : A, textAlign: 'right' }}>{c.winPct}%</span>
                  <span style={{ ...S.mono, color: G, textAlign: 'right' }}>+${c.avgPL}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER COLUMN - Record Breakdown */}
        <div style={S.col}>
          <div style={S.card}>
            <div style={S.cardTitle}>Recommendations vs Reality</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 14px' }}>
              {[
                ['Total Recommendations', d.totalRecommendations, '#cbd5e1'],
                ['User Approved', `${d.approved} (${Math.round(d.approved / d.totalRecommendations * 100)}%)`, B],
                ['User Rejected', `${d.rejected} (${Math.round(d.rejected / d.totalRecommendations * 100)}%)`, '#94a3b8'],
                ['Approved Win Rate', `${d.winRate}%`, G],
                ['Rejected (Would Have Won)', `${d.rejectedWouldWin}%`, A],
                ['Governance VETOs', d.governanceVetos, '#94a3b8'],
                ['VETO Accuracy', `${d.vetoAccuracy}%`, G],
              ].map(([label, val, color], i) => (
                <React.Fragment key={i}>
                  <span style={{ fontSize: 10, color: '#64748b' }}>{label as string}</span>
                  <span style={{ ...S.mono, fontSize: 11, fontWeight: 600, color: color as string, textAlign: 'right' }}>
                    {val}
                  </span>
                </React.Fragment>
              ))}
            </div>
            <div style={{ marginTop: 8, fontSize: 9, color: '#475569', lineHeight: 1.5 }}>
              You saved money by rejecting \u2014 only {d.rejectedWouldWin}% would have won.
              Governance was right {d.vetoAccuracy}% of the time.
            </div>
          </div>

          <div style={S.card}>
            <div style={S.cardTitle}>Monthly Performance</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {d.months.map((m, i) => {
                const w = maxBarAbs > 0 ? (Math.abs(m.pct) / maxBarAbs) * 100 : 0;
                const isGreen = m.pct >= 0;
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}
                    onMouseEnter={() => setHoveredBar(i)} onMouseLeave={() => setHoveredBar(null)}>
                    <span style={{ ...S.mono, fontSize: 10, color: '#64748b', width: 28, textAlign: 'right' }}>{m.label}</span>
                    <div style={{ flex: 1, height: 14, background: `${BD}60`, borderRadius: 3, overflow: 'hidden', position: 'relative' }}>
                      <div style={{
                        height: '100%', width: `${w}%`, borderRadius: 3,
                        background: isGreen ? `${G}90` : `${R}90`,
                        transition: 'width 0.4s ease',
                      }} />
                    </div>
                    <span style={{ ...S.mono, fontSize: 10, fontWeight: 600, color: isGreen ? G : R, width: 42, textAlign: 'right' }}>
                      {isGreen ? '+' : ''}{m.pct}%
                    </span>
                    {hoveredBar === i && (
                      <div style={{
                        position: 'absolute', top: -28, left: '50%', transform: 'translateX(-50%)',
                        background: '#1e293b', border: `1px solid ${BD}`, borderRadius: 6, padding: '4px 10px',
                        fontSize: 10, color: '#fff', whiteSpace: 'nowrap', zIndex: 10,
                        ...S.mono,
                      }}>
                        {m.label}: {isGreen ? '+' : ''}{m.pct}%
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ ...S.card, flex: 1, overflow: 'auto', minHeight: 0 }}>
            <div style={S.cardTitle}>Department Contribution</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {deptContributions.map((dc, i) => (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: dc.flagged ? A : '#cbd5e1' }}>{dc.name}</span>
                    <span style={{ ...S.mono, fontSize: 10, color: dc.flagged ? A : G }}>{dc.pct}%</span>
                  </div>
                  <div style={{ height: 4, background: `${BD}80`, borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', width: `${dc.pct}%`, borderRadius: 2,
                      background: dc.flagged ? `${A}80` : `${G}80`,
                      transition: 'width 0.5s ease',
                    }} />
                  </div>
                  <div style={{ fontSize: 9, color: dc.flagged ? `${A}aa` : '#475569', marginTop: 2 }}>{dc.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN - Trade Log & Milestones */}
        <div style={S.col}>
          <div style={S.cardScroll}>
            <div style={S.cardTitle}>Recent Verified Trades</div>
            <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
              {tradeLog.map((t, i) => (
                <div key={i} className="trade-row"
                  onMouseEnter={() => setHoveredTrade(i)} onMouseLeave={() => setHoveredTrade(null)}
                  style={{
                    padding: '6px 8px', borderRadius: 6, marginBottom: 3,
                    background: hoveredTrade === i ? `${BD}60` : 'transparent',
                    transition: 'background 0.15s',
                    cursor: 'default',
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                    <span style={{ ...S.mono, fontSize: 10, color: '#64748b' }}>{t.date}</span>
                    <span style={{ ...S.mono, fontSize: 10, fontWeight: 700, color: '#cbd5e1' }}>{t.asset}</span>
                    <span style={{
                      fontSize: 9, fontWeight: 700, padding: '1px 6px', borderRadius: 10,
                      background: t.direction === 'LONG' ? `${G}20` : `${R}20`,
                      color: t.direction === 'LONG' ? G : R,
                      border: `1px solid ${t.direction === 'LONG' ? G : R}40`,
                    }}>{t.direction}</span>
                    <span style={{ marginLeft: 'auto', ...S.mono, fontSize: 11, fontWeight: 700, color: t.pnl >= 0 ? G : R }}>
                      {t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(2)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 9 }}>
                    <span style={{ ...S.mono, color: '#475569' }}>{t.entry} → {t.exit}</span>
                    <span style={{ color: '#475569' }}>|</span>
                    <span style={{ color: t.confidence >= 70 ? B : A }}>Conf: {t.confidence}%</span>
                    <span style={{ marginLeft: 'auto', ...S.mono, color: '#334155', fontSize: 8 }}>{t.hash}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={S.card}>
            <div style={S.cardTitle}>Trust Milestones</div>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 0, overflowX: 'auto', paddingBottom: 4 }}>
              {/* Connection line */}
              <div style={{
                position: 'absolute', top: 8, left: 8, right: 8, height: 2,
                background: `linear-gradient(to right, ${G} 0%, ${G} 55%, ${BD} 55%, ${BD} 100%)`,
                borderRadius: 1,
              }} />
              {milestones.map((ms, i) => (
                <div key={i} style={{
                  flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                  position: 'relative', minWidth: 50,
                }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: '50%', zIndex: 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: ms.current ? B : ms.done ? G : ms.locked ? '#1e293b' : BD,
                    border: `2px solid ${ms.current ? B : ms.done ? G : '#334155'}`,
                    ...(ms.current ? { animation: 'currentGlow 2s ease-in-out infinite' } : {}),
                  }}>
                    {ms.done && !ms.current && <span style={{ fontSize: 8, color: '#fff' }}>✓</span>}
                    {ms.current && <span style={{ fontSize: 6, color: '#fff' }}>●</span>}
                    {ms.locked && <span style={{ fontSize: 7, color: '#475569' }}>🔒</span>}
                  </div>
                  <span style={{
                    fontSize: 7, marginTop: 4, textAlign: 'center', lineHeight: 1.2,
                    color: ms.current ? B : ms.done ? '#94a3b8' : '#334155',
                    maxWidth: 56,
                  }}>
                    Day {ms.day}
                  </span>
                  <span style={{
                    fontSize: 7, textAlign: 'center', lineHeight: 1.2, maxWidth: 60,
                    color: ms.current ? B : ms.done ? '#64748b' : '#1e293b',
                  }}>
                    {ms.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div style={S.bottomBar}>
        <span style={{ fontSize: 10, color: '#475569' }}>
          All trades verified by Atlas Observer. SHA-256 hashed. Immutable record.{' '}
          <span style={{ ...S.mono, color: '#64748b' }}>
            {d.totalTrades} trades | {d.totalRecommendations} recommendations | {period.replace('d', '')} days tracked.
          </span>
        </span>
        <span style={{
          fontSize: 9, fontWeight: 700, color: B, background: `${B}15`,
          padding: '3px 12px', borderRadius: 20, border: `1px solid ${B}30`,
          letterSpacing: 1,
        }}>
          OBSERVER VERIFIED
        </span>
      </div>
    </div>
  );
}
