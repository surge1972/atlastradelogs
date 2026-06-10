import { useState, useEffect, useCallback } from 'react';

const API = import.meta.env.VITE_API_URL || 'https://surgetradeai.com';

/* ── design tokens ── */
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b';
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840';
const SANS = "'Inter', 'SF Pro Display', system-ui, sans-serif";
const DIM = '#64748b', WHITE = '#e2e8f0', BRIGHT = '#f8fafc';

/* ── keyframes ── */
const STYLE_ID = 'ci-keyframes';
const ensureKeyframes = () => {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    @keyframes ci-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
    @keyframes ci-fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  `;
  document.head.appendChild(s);
};

/* ── types ── */
interface Signal {
  asset: string;
  direction: 'LONG' | 'SHORT';
  confidence: number;
  sources: number;
}

interface Divergence {
  asset: string;
  bullish_count: number;
  bearish_count: number;
  divergence_score: number;
}

interface Sentiment {
  fear_greed_index: number;
  label: string;
  bullish_pct: number;
  bearish_pct: number;
}

interface RegimeEntry {
  asset: string;
  regime: 'bull' | 'bear' | 'ranging';
}

interface Pulse {
  total_signals: number;
  trending_assets: string[];
  regime_distribution: Record<string, number>;
}

interface ViewData {
  top_signals: Signal[];
  divergences: Divergence[];
  sentiment: Sentiment;
  regime_map: RegimeEntry[];
}

/* ── helpers ── */
const card = (extra: React.CSSProperties = {}): React.CSSProperties => ({
  background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 16, ...extra,
});

const fgColor = (v: number) => {
  if (v < 25) return R;
  if (v < 45) return A;
  if (v <= 55) return DIM;
  if (v <= 75) return G;
  return '#4ade80';
};

const fgLabel = (v: number) => {
  if (v < 25) return 'Extreme Fear';
  if (v < 45) return 'Fear';
  if (v <= 55) return 'Neutral';
  if (v <= 75) return 'Greed';
  return 'Extreme Greed';
};

const regimeColor = (r: string) => {
  if (r === 'bull') return G;
  if (r === 'bear') return R;
  return DIM;
};

/* ── semicircle gauge (SVG) ── */
function SemiGauge({ value, size = 140 }: { value: number; size?: number }) {
  const cx = size / 2;
  const cy = size / 2 + 10;
  const r = size / 2 - 14;
  const startAngle = Math.PI;
  const endAngle = 0;
  const sweep = Math.PI;
  const angle = startAngle - (value / 100) * sweep;

  // arc path
  const arcPath = (start: number, end: number) => {
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);
    const large = Math.abs(end - start) > Math.PI ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 0 ${x2} ${y2}`;
  };

  const needleX = cx + (r - 6) * Math.cos(angle);
  const needleY = cy + (r - 6) * Math.sin(angle);
  const col = fgColor(value);

  return (
    <svg width={size} height={size / 2 + 24} viewBox={`0 0 ${size} ${size / 2 + 24}`}>
      {/* bg track */}
      <path d={arcPath(startAngle, endAngle)} fill="none" stroke={BD} strokeWidth={10} strokeLinecap="round" />
      {/* value arc */}
      <path d={arcPath(startAngle, angle)} fill="none" stroke={col} strokeWidth={10} strokeLinecap="round" />
      {/* needle dot */}
      <circle cx={needleX} cy={needleY} r={5} fill={col} />
      {/* center text */}
      <text x={cx} y={cy - 4} textAnchor="middle" fill={BRIGHT} fontSize={28} fontWeight={700} fontFamily={SANS}>
        {value}
      </text>
      <text x={cx} y={cy + 14} textAnchor="middle" fill={col} fontSize={11} fontWeight={600} fontFamily={SANS}>
        {fgLabel(value)}
      </text>
    </svg>
  );
}

/* ── main component ── */
export default function CollectiveIntel() {
  const [view, setView] = useState<ViewData | null>(null);
  const [pulse, setPulse] = useState<Pulse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { ensureKeyframes(); }, []);

  const fetchAll = useCallback(async () => {
    try {
      const [viewRes, pulseRes] = await Promise.allSettled([
        fetch(`${API}/api/atlas/collective/view`),
        fetch(`${API}/api/atlas/collective/pulse`),
      ]);

      if (viewRes.status === 'fulfilled' && viewRes.value.ok) {
        setView(await viewRes.value.json());
      }
      if (pulseRes.status === 'fulfilled' && pulseRes.value.ok) {
        setPulse(await pulseRes.value.json());
      }

      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const iv = setInterval(fetchAll, 60_000);
    return () => clearInterval(iv);
  }, [fetchAll]);

  /* ── fallback data for graceful empty states ── */
  const sentiment: Sentiment = view?.sentiment ?? { fear_greed_index: 0, label: '-', bullish_pct: 50, bearish_pct: 50 };
  const signals: Signal[] = view?.top_signals ?? [];
  const divergences: Divergence[] = view?.divergences ?? [];
  const regimeMap: RegimeEntry[] = view?.regime_map ?? [];
  const totalSignals = pulse?.total_signals ?? signals.length;
  const trending = pulse?.trending_assets ?? [];
  const regimeDist = pulse?.regime_distribution ?? {};

  // dominant regime
  const dominantRegime = Object.entries(regimeDist).sort((a, b) => b[1] - a[1])[0]?.[0] ?? (regimeMap.length
    ? (() => { const counts: Record<string, number> = {}; regimeMap.forEach(r => { counts[r.regime] = (counts[r.regime] || 0) + 1; }); return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-'; })()
    : '-');

  /* ── render ── */
  return (
    <div style={{ minHeight: '100vh', background: BG, color: WHITE, fontFamily: SANS, padding: '24px 28px' }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: '0.08em', color: BRIGHT }}>
          COLLECTIVE INTELLIGENCE
        </h1>
        <span style={{
          background: 'rgba(34,197,94,.12)', color: G, fontSize: 11, fontWeight: 700,
          padding: '4px 12px', borderRadius: 20, letterSpacing: '0.06em',
          border: `1px solid ${G}33`,
        }}>
          NETWORK ACTIVE
        </span>
        {error && (
          <span style={{ marginLeft: 'auto', fontSize: 11, color: A }}>{error}</span>
        )}
      </div>

      {loading && !view ? (
        <div style={{ textAlign: 'center', padding: 80, color: DIM, fontSize: 14 }}>
          Loading collective intelligence data...
        </div>
      ) : (
        <>
          {/* ── Top row: 4 stat cards ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
            {/* 1 — Fear & Greed */}
            <div style={card({ display: 'flex', flexDirection: 'column', alignItems: 'center' })}>
              <div style={{ fontSize: 11, color: DIM, fontWeight: 600, letterSpacing: '0.06em', marginBottom: 4 }}>
                FEAR & GREED INDEX
              </div>
              <SemiGauge value={sentiment.fear_greed_index} />
            </div>

            {/* 2 — Network Signals */}
            <div style={card({ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' })}>
              <div style={{ fontSize: 11, color: DIM, fontWeight: 600, letterSpacing: '0.06em', marginBottom: 8 }}>
                NETWORK SIGNALS
              </div>
              <div style={{ fontSize: 42, fontWeight: 700, color: B, lineHeight: 1 }}>{totalSignals}</div>
              <div style={{ fontSize: 11, color: DIM, marginTop: 6 }}>active signals</div>
            </div>

            {/* 3 — Bullish/Bearish split */}
            <div style={card({ display: 'flex', flexDirection: 'column', justifyContent: 'center' })}>
              <div style={{ fontSize: 11, color: DIM, fontWeight: 600, letterSpacing: '0.06em', marginBottom: 10 }}>
                MARKET SENTIMENT
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: G, fontWeight: 600 }}>{sentiment.bullish_pct.toFixed(1)}% Bullish</span>
                <span style={{ color: R, fontWeight: 600 }}>{sentiment.bearish_pct.toFixed(1)}% Bearish</span>
              </div>
              <div style={{ height: 10, borderRadius: 6, overflow: 'hidden', display: 'flex', background: '#1a1a2e' }}>
                <div style={{ width: `${sentiment.bullish_pct}%`, background: G, transition: 'width .6s ease' }} />
                <div style={{ width: `${sentiment.bearish_pct}%`, background: R, transition: 'width .6s ease' }} />
              </div>
            </div>

            {/* 4 — Dominant Regime */}
            <div style={card({ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' })}>
              <div style={{ fontSize: 11, color: DIM, fontWeight: 600, letterSpacing: '0.06em', marginBottom: 10 }}>
                DOMINANT REGIME
              </div>
              <span style={{
                fontSize: 16, fontWeight: 700, textTransform: 'uppercase',
                color: regimeColor(dominantRegime),
                background: `${regimeColor(dominantRegime)}18`,
                padding: '6px 20px', borderRadius: 8,
                border: `1px solid ${regimeColor(dominantRegime)}44`,
              }}>
                {dominantRegime}
              </span>
            </div>
          </div>

          {/* ── Middle row: two columns ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16, marginBottom: 20 }}>
            {/* Left — Consensus Signals */}
            <div style={card()}>
              <div style={{ fontSize: 13, fontWeight: 700, color: BRIGHT, marginBottom: 12, letterSpacing: '0.04em' }}>
                CONSENSUS SIGNALS
              </div>
              {signals.length === 0 ? (
                <div style={{ color: DIM, fontSize: 12, padding: 16, textAlign: 'center' }}>No signals yet</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ color: DIM, fontSize: 11, textAlign: 'left' }}>
                      <th style={{ padding: '6px 8px', fontWeight: 600 }}>Asset</th>
                      <th style={{ padding: '6px 8px', fontWeight: 600 }}>Direction</th>
                      <th style={{ padding: '6px 8px', fontWeight: 600, textAlign: 'right' }}>Confidence</th>
                      <th style={{ padding: '6px 8px', fontWeight: 600, textAlign: 'right' }}>Sources</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...signals].sort((a, b) => b.confidence - a.confidence).map((s, i) => (
                      <tr key={i} style={{ borderTop: `1px solid ${BD}` }}>
                        <td style={{ padding: '8px 8px', fontWeight: 600, color: BRIGHT }}>{s.asset}</td>
                        <td style={{ padding: '8px 8px' }}>
                          <span style={{
                            fontSize: 11, fontWeight: 700,
                            color: s.direction === 'LONG' ? G : R,
                            background: s.direction === 'LONG' ? `${G}18` : `${R}18`,
                            padding: '2px 10px', borderRadius: 4,
                          }}>
                            {s.direction}
                          </span>
                        </td>
                        <td style={{ padding: '8px 8px', textAlign: 'right', fontWeight: 600, color: s.confidence >= 70 ? G : s.confidence >= 40 ? A : DIM }}>
                          {s.confidence}%
                        </td>
                        <td style={{ padding: '8px 8px', textAlign: 'right', color: DIM }}>{s.sources}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Right — Divergences */}
            <div style={card()}>
              <div style={{ fontSize: 13, fontWeight: 700, color: BRIGHT, marginBottom: 4, letterSpacing: '0.04em' }}>
                DIVERGENCES
              </div>
              <div style={{ fontSize: 11, color: DIM, marginBottom: 12 }}>
                Where systems disagree — high research value
              </div>
              {divergences.length === 0 ? (
                <div style={{ color: DIM, fontSize: 12, padding: 16, textAlign: 'center' }}>No divergences detected</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {divergences.map((d, i) => {
                    const total = d.bullish_count + d.bearish_count || 1;
                    const intensity = d.divergence_score >= 70 ? R : d.divergence_score >= 40 ? A : DIM;
                    return (
                      <div key={i} style={{
                        padding: '10px 12px', borderRadius: 8,
                        background: d.divergence_score >= 70 ? `${R}0c` : d.divergence_score >= 40 ? `${A}0c` : 'transparent',
                        border: `1px solid ${d.divergence_score >= 70 ? `${R}33` : d.divergence_score >= 40 ? `${A}33` : BD}`,
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontWeight: 600, color: BRIGHT, fontSize: 13 }}>{d.asset}</span>
                          <span style={{ fontSize: 11, fontWeight: 700, color: intensity }}>
                            Score: {d.divergence_score}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                          <span style={{ color: G, fontWeight: 600 }}>{d.bullish_count} bull</span>
                          <div style={{ flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', display: 'flex', background: '#1a1a2e' }}>
                            <div style={{ width: `${(d.bullish_count / total) * 100}%`, background: G }} />
                            <div style={{ width: `${(d.bearish_count / total) * 100}%`, background: R }} />
                          </div>
                          <span style={{ color: R, fontWeight: 600 }}>{d.bearish_count} bear</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── Bottom row ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Trending Assets */}
            <div style={card()}>
              <div style={{ fontSize: 13, fontWeight: 700, color: BRIGHT, marginBottom: 12, letterSpacing: '0.04em' }}>
                TRENDING ASSETS
              </div>
              {trending.length === 0 ? (
                <div style={{ color: DIM, fontSize: 12 }}>No trending data</div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {trending.map((t, i) => (
                    <span key={i} style={{
                      fontSize: 12, fontWeight: 600, color: B,
                      background: `${B}14`, border: `1px solid ${B}33`,
                      padding: '4px 14px', borderRadius: 20,
                    }}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Regime Map */}
            <div style={card()}>
              <div style={{ fontSize: 13, fontWeight: 700, color: BRIGHT, marginBottom: 12, letterSpacing: '0.04em' }}>
                REGIME MAP
              </div>
              {regimeMap.length === 0 ? (
                <div style={{ color: DIM, fontSize: 12 }}>No regime data</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: 6 }}>
                  {regimeMap.map((r, i) => (
                    <div key={i} style={{
                      textAlign: 'center', padding: '6px 4px', borderRadius: 6,
                      background: `${regimeColor(r.regime)}14`,
                      border: `1px solid ${regimeColor(r.regime)}33`,
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: BRIGHT }}>{r.asset}</div>
                      <div style={{ fontSize: 10, fontWeight: 600, color: regimeColor(r.regime), textTransform: 'uppercase' }}>
                        {r.regime}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
