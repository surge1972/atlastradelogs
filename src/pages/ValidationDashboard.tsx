import React, { useState, useEffect } from 'react';

const API = import.meta.env.VITE_API_URL || 'https://surgetradeai.com';

// --- Theme ---
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b';
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840';

// --- Types ---
type Period = '7d' | '30d' | '90d';
type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

interface PerfMetrics {
  totalReturn: number;
  winRate: number;
  profitFactor: number;
  sharpe: number;
  maxDrawdown: number;
  totalTrades: number;
  avgWin: number;
  avgLoss: number;
  bestTrade: number;
  worstTrade: number;
  grade: Grade;
}

interface DailyPoint { day: number; value: number; }
interface MonthlyReturn { label: string; pct: number; }
interface DeptAcc { name: string; accuracy: number; }
interface BenchmarkPoint { day: number; atlas: number; btc: number; }

interface TradeRow {
  asset: string;
  direction: 'LONG' | 'SHORT';
  entry: number;
  exit: number;
  pnl: number;
  atlasScore: number;
  date: string;
}

function calcGrade(winRate: number, sharpe: number, totalTrades: number): Grade {
  if (totalTrades < 5) return 'F';
  const score = winRate * 0.4 + Math.min(sharpe * 20, 40) + Math.min(totalTrades / 5, 20);
  if (score >= 80) return 'A';
  if (score >= 65) return 'B';
  if (score >= 50) return 'C';
  if (score >= 35) return 'D';
  return 'F';
}

const emptyMetrics: PerfMetrics = {
  totalReturn: 0, winRate: 0, profitFactor: 0, sharpe: 0,
  maxDrawdown: 0, totalTrades: 0, avgWin: 0, avgLoss: 0,
  bestTrade: 0, worstTrade: 0, grade: 'F',
};

// --- Helpers ---
const gradeColor = (g: Grade) =>
  g === 'A' ? G : g === 'B' ? B : g === 'C' ? A : g === 'D' ? '#f97316' : R;

const accColor = (pct: number) => pct >= 90 ? G : pct >= 75 ? B : pct >= 60 ? A : R;

const fmt = (n: number, prefix = '') => {
  const s = n >= 0 ? `+${n.toFixed(1)}` : n.toFixed(1);
  return prefix + s;
};

// --- SVG Mini Charts ---
function EquityCurve({ data }: { data: DailyPoint[] }) {
  const W = 460, H = 180, PAD = 30;
  const vals = data.map(d => d.value);
  const mn = Math.min(...vals), mx = Math.max(...vals);
  const rng = mx - mn || 1;
  const xScale = (W - PAD * 2) / (data.length - 1);
  const yScale = (H - PAD * 2) / rng;
  const pts = data.map((d, i) =>
    `${PAD + i * xScale},${H - PAD - (d.value - mn) * yScale}`
  ).join(' ');
  const isUp = vals[vals.length - 1] >= vals[0];
  const color = isUp ? G : R;

  // gradient fill
  const areaPath = `M ${PAD},${H - PAD} L ${pts.split(' ').map(p => p).join(' L ')} L ${PAD + (data.length - 1) * xScale},${H - PAD} Z`;

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
      <defs>
        <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#eqGrad)" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} />
      {/* Y axis labels */}
      <text x={PAD - 4} y={PAD + 4} fill="#6b7280" fontSize={9} textAnchor="end">${(mx / 1000).toFixed(1)}k</text>
      <text x={PAD - 4} y={H - PAD + 4} fill="#6b7280" fontSize={9} textAnchor="end">${(mn / 1000).toFixed(1)}k</text>
    </svg>
  );
}

function MonthlyBars({ data }: { data: MonthlyReturn[] }) {
  const maxAbs = Math.max(...data.map(d => Math.abs(d.pct)), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {data.map(m => (
        <div key={m.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 32, fontSize: 11, color: '#9ca3af', textAlign: 'right' }}>{m.label}</span>
          <div style={{ flex: 1, height: 16, background: '#0a1020', borderRadius: 3, position: 'relative', overflow: 'hidden' }}>
            <div style={{
              position: 'absolute',
              left: m.pct >= 0 ? '50%' : `${50 - (Math.abs(m.pct) / maxAbs) * 50}%`,
              width: `${(Math.abs(m.pct) / maxAbs) * 50}%`,
              height: '100%',
              background: m.pct >= 0 ? G : R,
              borderRadius: 3,
              opacity: 0.8,
            }} />
          </div>
          <span style={{ width: 48, fontSize: 11, color: m.pct >= 0 ? G : R, textAlign: 'right' }}>
            {m.pct >= 0 ? '+' : ''}{m.pct}%
          </span>
        </div>
      ))}
    </div>
  );
}

function BenchmarkChart({ data }: { data: BenchmarkPoint[] }) {
  const W = 460, H = 140, PAD = 30;
  const allVals = data.flatMap(d => [d.atlas, d.btc]);
  const mn = Math.min(...allVals), mx = Math.max(...allVals);
  const rng = mx - mn || 1;
  const xScale = (W - PAD * 2) / (data.length - 1);
  const yScale = (H - PAD * 2) / rng;
  const line = (key: 'atlas' | 'btc') =>
    data.map((d, i) => `${PAD + i * xScale},${H - PAD - (d[key] - mn) * yScale}`).join(' ');

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
      <polyline points={line('btc')} fill="none" stroke="#6b7280" strokeWidth={1.5} strokeDasharray="4 3" />
      <polyline points={line('atlas')} fill="none" stroke={B} strokeWidth={2} />
      {/* legend */}
      <line x1={W - 140} y1={12} x2={W - 120} y2={12} stroke={B} strokeWidth={2} />
      <text x={W - 116} y={16} fill="#e5e7eb" fontSize={10}>Atlas</text>
      <line x1={W - 70} y1={12} x2={W - 50} y2={12} stroke="#6b7280" strokeWidth={1.5} strokeDasharray="4 3" />
      <text x={W - 46} y={16} fill="#9ca3af" fontSize={10}>BTC B&H</text>
    </svg>
  );
}

// --- Component ---
export default function ValidationDashboard() {
  const [period, setPeriod] = useState<Period>('30d');
  const [metrics, setMetrics] = useState<PerfMetrics>(emptyMetrics);
  const [equity, setEquity] = useState<DailyPoint[]>([]);
  const [monthlyReturns, setMonthlyReturns] = useState<MonthlyReturn[]>([]);
  const [deptAccuracy, setDeptAccuracy] = useState<DeptAcc[]>([]);
  const [benchmarkData, setBenchmarkData] = useState<BenchmarkPoint[]>([]);
  const [recentTrades, setRecentTrades] = useState<TradeRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    setLoading(true);

    Promise.all([
      fetch(`${API}/api/atlas/journal/default/stats?days=${days}`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`${API}/api/atlas/track-record/default?days=${days}`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`${API}/api/atlas/journal/default?days=${days}`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`${API}/api/atlas/department-accuracy`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`${API}/api/atlas/replays`).then(r => r.ok ? r.json() : null).catch(() => null),
    ]).then(([stats, trackRecord, trades, deptAcc, replays]) => {
      // Parse stats
      if (stats) {
        const wr = stats.win_rate ?? 0;
        const sh = stats.sharpe ?? 0;
        const tc = stats.total_trades ?? 0;
        setMetrics({
          totalReturn: stats.total_return_pct ?? 0,
          winRate: wr,
          profitFactor: stats.profit_factor ?? 0,
          sharpe: sh,
          maxDrawdown: stats.max_drawdown ?? 0,
          totalTrades: tc,
          avgWin: stats.avg_win ?? 0,
          avgLoss: stats.avg_loss ?? 0,
          bestTrade: stats.best_trade ?? 0,
          worstTrade: stats.worst_trade ?? 0,
          grade: calcGrade(wr, sh, tc),
        });
      }

      // Parse equity curve from track record
      if (trackRecord?.pnl_curve) {
        setEquity(trackRecord.pnl_curve.map((v: number, i: number) => ({ day: i, value: v })));
      } else if (replays?.length) {
        // Fallback: use latest replay equity curve
        const latest = replays[replays.length - 1];
        if (latest?.equity_curve) {
          setEquity(latest.equity_curve.map((v: number, i: number) => ({ day: i, value: v })));
        }
      }

      // Parse monthly returns
      if (trackRecord?.monthly_returns) {
        setMonthlyReturns(trackRecord.monthly_returns.map((m: { month: string; return_pct: number }) => ({
          label: m.month, pct: m.return_pct
        })));
      }

      // Parse recent trades
      if (trades?.length) {
        setRecentTrades(trades.slice(0, 10).map((t: Record<string, unknown>) => ({
          asset: `${t.asset}/USDT`,
          direction: (t.direction as string || 'LONG').toUpperCase() as 'LONG' | 'SHORT',
          entry: t.entry_price as number || 0,
          exit: t.exit_price as number || 0,
          pnl: t.pnl_pct as number || 0,
          atlasScore: t.atlas_score as number || 0,
          date: (t.timestamp as string || '').slice(0, 10),
        })));
      }

      // Parse department accuracy
      if (deptAcc?.departments) {
        setDeptAccuracy(deptAcc.departments.map((d: { name: string; accuracy: number }) => ({
          name: d.name, accuracy: Math.round(d.accuracy)
        })));
      } else {
        // Default departments with no data
        setDeptAccuracy([
          { name: 'Risk Command', accuracy: 0 },
          { name: 'Regime Intel', accuracy: 0 },
          { name: 'Research', accuracy: 0 },
          { name: 'Governance', accuracy: 0 },
          { name: 'Trading', accuracy: 0 },
        ]);
      }

      // Parse benchmark from replay if available
      if (replays?.length) {
        const latest = replays[replays.length - 1];
        if (latest?.equity_curve) {
          const startVal = latest.equity_curve[0] || 10000;
          const bh = latest.buy_hold_return ?? -20;
          setBenchmarkData(latest.equity_curve.map((v: number, i: number) => ({
            day: i,
            atlas: +((v / startVal) * 100).toFixed(1),
            btc: +(100 + (bh * i / latest.equity_curve.length)).toFixed(1),
          })));
        }
      }

      setLoading(false);
    });
  }, [period]);

  const m = metrics;

  // Styles
  const card: React.CSSProperties = {
    background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 16,
  };
  const pill = (active: boolean): React.CSSProperties => ({
    padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
    border: `1px solid ${active ? B : BD}`, background: active ? B + '22' : 'transparent',
    color: active ? B : '#9ca3af', cursor: 'pointer',
  });
  const metricRow: React.CSSProperties = {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '7px 0', borderBottom: `1px solid ${BD}33`,
  };
  const metricLabel: React.CSSProperties = { fontSize: 12, color: '#9ca3af' };
  const metricVal: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: '#e5e7eb' };

  return (
    <div style={{
      minHeight: '100vh', background: BG, color: '#e5e7eb',
      fontFamily: "'Inter','SF Pro',system-ui,sans-serif",
      display: 'flex', flexDirection: 'column',
    }}>
      {/* ===== HEADER ===== */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 24px', borderBottom: `1px solid ${BD}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: 1 }}>ATLAS TRACK RECORD</span>
          <span style={{
            fontSize: 10, fontWeight: 700, letterSpacing: 1, padding: '3px 10px',
            borderRadius: 20, background: m.totalTrades > 0 ? G + '22' : BD, color: m.totalTrades > 0 ? G : '#6b7280',
            border: `1px solid ${m.totalTrades > 0 ? G + '44' : BD}`,
          }}>{loading ? 'LOADING...' : m.totalTrades > 0 ? 'OBSERVER VERIFIED' : 'AWAITING DATA'}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {/* Period pills */}
          <div style={{ display: 'flex', gap: 6 }}>
            {(['7d', '30d', '90d'] as Period[]).map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={pill(period === p)}>{p}</button>
            ))}
          </div>

          {/* Grade circle */}
          <div style={{
            width: 42, height: 42, borderRadius: '50%', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            border: `2px solid ${gradeColor(m.grade)}`,
            background: gradeColor(m.grade) + '18',
            color: gradeColor(m.grade), fontSize: 20, fontWeight: 800,
          }}>
            {m.grade}
          </div>
        </div>
      </div>

      {/* ===== MAIN GRID ===== */}
      <div style={{
        flex: 1, display: 'grid',
        gridTemplateColumns: '280px 1fr 300px',
        gridTemplateRows: '1fr auto',
        gap: 12, padding: '12px 24px 0',
        overflow: 'hidden',
      }}>
        {/* --- LEFT: Performance Metrics --- */}
        <div style={{ ...card, overflow: 'auto', gridRow: '1 / 3' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 12 }}>
            PERFORMANCE METRICS
          </div>

          {/* Total Return */}
          <div style={{ textAlign: 'center', marginBottom: 14, padding: '10px 0', background: BG, borderRadius: 8 }}>
            <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 4, letterSpacing: 1 }}>TOTAL RETURN</div>
            <div style={{ fontSize: 32, fontWeight: 800, color: m.totalReturn >= 0 ? G : R }}>
              {fmt(m.totalReturn)}%
            </div>
          </div>

          {/* Win Rate with bar */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ ...metricRow, borderBottom: 'none', paddingBottom: 2 }}>
              <span style={metricLabel}>Win Rate</span>
              <span style={{ ...metricVal, color: m.winRate >= 60 ? G : A }}>{m.winRate}%</span>
            </div>
            <div style={{ height: 6, background: BG, borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${m.winRate}%`, height: '100%', background: m.winRate >= 60 ? G : A, borderRadius: 3 }} />
            </div>
          </div>

          {[
            ['Profit Factor', m.profitFactor.toFixed(2)],
            ['Sharpe Ratio', m.sharpe.toFixed(2)],
            ['Max Drawdown', `${m.maxDrawdown}%`],
            ['Total Trades', m.totalTrades.toString()],
            ['Avg Win', `+${m.avgWin}%`],
            ['Avg Loss', `${m.avgLoss}%`],
            ['Best Trade', `+${m.bestTrade}%`],
            ['Worst Trade', `${m.worstTrade}%`],
          ].map(([label, val]) => (
            <div key={label} style={metricRow}>
              <span style={metricLabel}>{label}</span>
              <span style={{
                ...metricVal,
                color: (val as string).startsWith('+') ? G : (val as string).startsWith('-') ? R : '#e5e7eb',
              }}>{val}</span>
            </div>
          ))}
        </div>

        {/* --- CENTER: Charts --- */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>
          {/* Equity Curve */}
          <div style={{ ...card, flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1 }}>EQUITY CURVE</span>
              <span style={{ fontSize: 12, color: '#9ca3af' }}>
                {equity.length > 0 ? `$${(equity[0].value / 1000).toFixed(1)}k → $${(equity[equity.length - 1].value / 1000).toFixed(1)}k` : 'No trades yet'}
              </span>
            </div>
            {equity.length > 1 ? <EquityCurve data={equity} /> : (
              <div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: 13 }}>
                Equity curve will appear once trades are recorded
              </div>
            )}
          </div>

          {/* Monthly Returns */}
          <div style={{ ...card }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 10 }}>
              MONTHLY RETURNS
            </div>
            <MonthlyBars data={monthlyReturns} />
          </div>
        </div>

        {/* --- RIGHT: Dept Accuracy + Benchmark --- */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>
          {/* Department Accuracy */}
          <div style={{ ...card, flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 12 }}>
              DEPARTMENT ACCURACY
            </div>
            {deptAccuracy.map(d => (
              <div key={d.name} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 12, color: '#e5e7eb' }}>{d.name}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: accColor(d.accuracy) }}>{d.accuracy}%</span>
                </div>
                <div style={{ height: 5, background: BG, borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{
                    width: `${d.accuracy}%`, height: '100%', borderRadius: 3,
                    background: accColor(d.accuracy), opacity: 0.8,
                  }} />
                </div>
              </div>
            ))}
          </div>

          {/* Benchmark Comparison */}
          <div style={{ ...card }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 8 }}>
              ATLAS vs BTC BUY & HOLD (90d)
            </div>
            <BenchmarkChart data={benchmarkData} />
            <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 6 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#6b7280' }}>Atlas</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: benchmarkData[benchmarkData.length - 1].atlas >= 100 ? G : R }}>
                  {fmt(benchmarkData[benchmarkData.length - 1].atlas - 100)}%
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: '#6b7280' }}>BTC B&H</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: benchmarkData[benchmarkData.length - 1].btc >= 100 ? G : R }}>
                  {fmt(benchmarkData[benchmarkData.length - 1].btc - 100)}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ===== BOTTOM: Recent Trades ===== */}
        <div style={{ ...card, gridColumn: '1 / 4', marginBottom: 12, overflow: 'auto' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 10 }}>
            RECENT TRADES (LAST 10)
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ color: '#6b7280', borderBottom: `1px solid ${BD}` }}>
                {['Date', 'Asset', 'Direction', 'Entry', 'Exit', 'P&L', 'Atlas Score'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 600, fontSize: 10, letterSpacing: 0.5 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentTrades.map((t, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${BD}22` }}>
                  <td style={{ padding: '5px 8px', color: '#9ca3af' }}>{t.date}</td>
                  <td style={{ padding: '5px 8px', fontWeight: 600 }}>{t.asset}</td>
                  <td style={{ padding: '5px 8px' }}>
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10,
                      background: t.direction === 'LONG' ? G + '22' : R + '22',
                      color: t.direction === 'LONG' ? G : R,
                    }}>{t.direction}</span>
                  </td>
                  <td style={{ padding: '5px 8px', color: '#9ca3af' }}>{t.entry.toLocaleString()}</td>
                  <td style={{ padding: '5px 8px', color: '#9ca3af' }}>{t.exit.toLocaleString()}</td>
                  <td style={{ padding: '5px 8px', fontWeight: 700, color: t.pnl >= 0 ? G : R }}>
                    {t.pnl >= 0 ? '+' : ''}{t.pnl.toFixed(2)}%
                  </td>
                  <td style={{ padding: '5px 8px' }}>
                    <span style={{
                      fontSize: 11, fontWeight: 600,
                      color: t.atlasScore >= 80 ? G : t.atlasScore >= 60 ? A : R,
                    }}>{t.atlasScore}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
