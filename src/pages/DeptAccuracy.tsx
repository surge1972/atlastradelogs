import React from 'react';

// --- Theme ---
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b';
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538';

// --- Types ---
interface DeptData {
  name: string;
  org: 'Intelligence' | 'Trading' | 'Governance' | 'Infrastructure';
  accuracy: number;
  total: number;
  correct: number;
  streak: number;
  calibration: number;
  recent: boolean[]; // last 5: true=correct
}

interface Resolution {
  dept: string;
  asset: string;
  direction: string;
  correct: boolean;
  time: string;
}

// --- Mock Data ---
const departments: DeptData[] = [
  { name: 'Market Structure', org: 'Trading',        accuracy: 91, total: 47, correct: 43, streak: 5,  calibration: 88, recent: [true,true,true,false,true] },
  { name: 'Governance',       org: 'Governance',      accuracy: 97, total: 35, correct: 34, streak: 12, calibration: 94, recent: [true,true,true,true,true] },
  { name: 'Failure',          org: 'Infrastructure',  accuracy: 95, total: 42, correct: 40, streak: 8,  calibration: 91, recent: [true,true,true,true,false] },
  { name: 'Risk',             org: 'Governance',      accuracy: 94, total: 51, correct: 48, streak: 7,  calibration: 90, recent: [true,true,false,true,true] },
  { name: 'Compliance',       org: 'Governance',      accuracy: 96, total: 33, correct: 32, streak: 10, calibration: 93, recent: [true,true,true,true,true] },
  { name: 'Audit',            org: 'Governance',      accuracy: 93, total: 38, correct: 35, streak: 4,  calibration: 89, recent: [true,true,true,false,true] },
  { name: 'Execution',        org: 'Trading',         accuracy: 92, total: 55, correct: 51, streak: 6,  calibration: 87, recent: [true,false,true,true,true] },
  { name: 'Observer',         org: 'Infrastructure',  accuracy: 90, total: 40, correct: 36, streak: 3,  calibration: 86, recent: [true,true,false,true,true] },
  { name: 'Research',         org: 'Intelligence',    accuracy: 88, total: 44, correct: 39, streak: 4,  calibration: 85, recent: [true,false,true,true,true] },
  { name: 'Portfolio',        org: 'Trading',         accuracy: 87, total: 39, correct: 34, streak: 3,  calibration: 84, recent: [true,true,false,true,false] },
  { name: 'Coach',            org: 'Intelligence',    accuracy: 86, total: 36, correct: 31, streak: 2,  calibration: 82, recent: [true,false,true,true,false] },
  { name: 'Liquidity',        org: 'Trading',         accuracy: 85, total: 48, correct: 41, streak: 2,  calibration: 81, recent: [false,true,true,false,true] },
  { name: 'Memory',           org: 'Intelligence',    accuracy: 84, total: 32, correct: 27, streak: 1,  calibration: 80, recent: [true,false,true,false,true] },
  { name: 'Builder',          org: 'Intelligence',    accuracy: 83, total: 30, correct: 25, streak: 2,  calibration: 79, recent: [false,true,true,false,true] },
  { name: 'Psychology',       org: 'Intelligence',    accuracy: 82, total: 45, correct: 37, streak: 1,  calibration: 78, recent: [true,false,false,true,true] },
  { name: 'Whale',            org: 'Trading',         accuracy: 79, total: 43, correct: 34, streak: 0,  calibration: 74, recent: [false,true,false,true,false] },
  { name: 'Macro',            org: 'Intelligence',    accuracy: 76, total: 50, correct: 38, streak: 0,  calibration: 71, recent: [false,true,false,false,true] },
  { name: 'Alpha Engine',     org: 'Infrastructure',  accuracy: 73, total: 41, correct: 30, streak: 0,  calibration: 68, recent: [true,false,false,true,false] },
  { name: 'Sentiment',        org: 'Trading',         accuracy: 68, total: 53, correct: 36, streak: 0,  calibration: 62, recent: [false,false,true,false,false] },
];

const recentResolutions: Resolution[] = [
  { dept: 'Market Structure', asset: 'BTC', direction: 'UP',   correct: true,  time: '2m ago' },
  { dept: 'Governance',       asset: 'ETH', direction: 'UP',   correct: true,  time: '5m ago' },
  { dept: 'Sentiment',        asset: 'ETH', direction: 'DOWN', correct: false, time: '8m ago' },
  { dept: 'Execution',        asset: 'SOL', direction: 'UP',   correct: true,  time: '12m ago' },
  { dept: 'Risk',             asset: 'BTC', direction: 'DOWN', correct: true,  time: '15m ago' },
  { dept: 'Whale',            asset: 'AVAX',direction: 'UP',   correct: false, time: '18m ago' },
  { dept: 'Failure',          asset: 'BTC', direction: 'UP',   correct: true,  time: '22m ago' },
  { dept: 'Research',         asset: 'ARB', direction: 'DOWN', correct: true,  time: '25m ago' },
  { dept: 'Alpha Engine',     asset: 'MATIC',direction:'UP',   correct: false, time: '30m ago' },
  { dept: 'Macro',            asset: 'SOL', direction: 'DOWN', correct: false, time: '35m ago' },
];

const orgColors: Record<string, string> = {
  Intelligence: '#8b5cf6',
  Trading: B,
  Governance: G,
  Infrastructure: A,
};

// --- Helpers ---
const accColor = (pct: number) => pct >= 90 ? G : pct >= 70 ? A : R;
const totalPredictions = departments.reduce((s, d) => s + d.total, 0);
const overallAccuracy = Math.round(
  departments.reduce((s, d) => s + d.correct, 0) / totalPredictions * 100
);

const orgAccuracy = (org: string) => {
  const ds = departments.filter(d => d.org === org);
  const tot = ds.reduce((s, d) => s + d.total, 0);
  const cor = ds.reduce((s, d) => s + d.correct, 0);
  return tot > 0 ? Math.round(cor / tot * 100) : 0;
};

// --- Component ---
export default function DeptAccuracy() {
  return (
    <div style={{
      background: BG, color: '#e2e8f0', fontFamily: "'Inter',system-ui,sans-serif",
      height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: `1px solid ${BD}`, flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 11, letterSpacing: 3, color: '#64748b', fontWeight: 600 }}>
            DEPARTMENT ACCURACY
          </span>
          <span style={{
            background: accColor(overallAccuracy), color: '#000', fontWeight: 700,
            padding: '2px 10px', borderRadius: 4, fontSize: 13,
          }}>
            {overallAccuracy}% OVERALL
          </span>
        </div>
        <span style={{ fontSize: 12, color: '#64748b' }}>
          {totalPredictions} total predictions across {departments.length} departments
        </span>
      </div>

      {/* Main body */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        {/* Department cards grid */}
        <div style={{
          flex: 1, padding: 16, overflow: 'auto',
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 10, alignContent: 'start',
        }}>
          {departments.map(d => (
            <div key={d.name} style={{
              background: CD, border: `1px solid ${BD}`, borderRadius: 8,
              padding: 12, display: 'flex', flexDirection: 'column', gap: 6,
            }}>
              {/* Top row: name + org badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#f1f5f9' }}>{d.name}</span>
                <span style={{
                  fontSize: 9, padding: '1px 6px', borderRadius: 3, fontWeight: 600,
                  background: `${orgColors[d.org]}22`, color: orgColors[d.org],
                  letterSpacing: 0.5,
                }}>
                  {d.org.toUpperCase()}
                </span>
              </div>

              {/* Big accuracy number */}
              <div style={{
                fontSize: 28, fontWeight: 800, color: accColor(d.accuracy),
                lineHeight: 1, fontVariantNumeric: 'tabular-nums',
              }}>
                {d.accuracy}%
              </div>

              {/* Progress bar */}
              <div style={{ height: 3, background: BD, borderRadius: 2 }}>
                <div style={{
                  height: '100%', borderRadius: 2, width: `${d.accuracy}%`,
                  background: accColor(d.accuracy), opacity: 0.7,
                }} />
              </div>

              {/* Stats row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#94a3b8' }}>
                <span>{d.total} predictions</span>
                <span style={{ color: d.streak > 0 ? G : '#64748b' }}>
                  {d.streak > 0 ? `${d.streak} correct` : 'no streak'}
                </span>
              </div>

              {/* Calibration + trend dots */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 9, color: '#64748b' }}>
                  cal: {d.calibration}%
                </span>
                <div style={{ display: 'flex', gap: 3 }}>
                  {d.recent.map((ok, i) => (
                    <div key={i} style={{
                      width: 6, height: 6, borderRadius: '50%',
                      background: ok ? G : R, opacity: 0.85,
                    }} />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Right panel — Recent Resolutions */}
        <div style={{
          width: 280, flexShrink: 0, borderLeft: `1px solid ${BD}`,
          padding: 16, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 8,
        }}>
          <span style={{ fontSize: 10, letterSpacing: 2, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>
            RECENT RESOLUTIONS
          </span>
          {recentResolutions.map((r, i) => (
            <div key={i} style={{
              background: CD, border: `1px solid ${BD}`, borderRadius: 6,
              padding: '8px 10px', fontSize: 11,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, color: '#cbd5e1' }}>{r.dept}</span>
                <span style={{
                  fontWeight: 700, fontSize: 10,
                  color: r.correct ? G : R,
                }}>
                  {r.correct ? 'CORRECT' : 'WRONG'} {r.correct ? '\u2713' : '\u2717'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                <span style={{ color: '#94a3b8', fontSize: 10 }}>
                  predicted {r.asset} {r.direction}
                </span>
                <span style={{ color: '#475569', fontSize: 9 }}>{r.time}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar — Org summary */}
      <div style={{
        padding: '10px 24px', borderTop: `1px solid ${BD}`, flexShrink: 0,
        display: 'flex', justifyContent: 'center', gap: 40,
      }}>
        {['Intelligence', 'Trading', 'Governance', 'Infrastructure'].map(org => {
          const pct = orgAccuracy(org);
          return (
            <div key={org} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: orgColors[org],
              }} />
              <span style={{ fontSize: 11, color: '#94a3b8' }}>{org} Org</span>
              <span style={{
                fontSize: 13, fontWeight: 700, color: accColor(pct),
                fontVariantNumeric: 'tabular-nums',
              }}>
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
