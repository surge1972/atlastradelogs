import { useState, useEffect } from 'react';

const API = import.meta.env.VITE_API_URL || 'https://surgetradeai.com';
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b';
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840';

interface Strategy {
  id: number;
  name: string;
  description: string;
  strategy_type: string;
  performance: {
    win_rate: number;
    sharpe: number;
    return_pct: number;
    trades: number;
    max_drawdown: number;
  };
  backtest_verified: boolean;
  downloads: number;
  config: Record<string, unknown>;
  avg_rating?: number;
  review_count?: number;
}

export default function StrategyMarketplace() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [selected, setSelected] = useState<Strategy | null>(null);
  const [sortBy, setSortBy] = useState<'downloads' | 'sharpe' | 'win_rate'>('downloads');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/atlas/marketplace?sort_by=${sortBy}&limit=20`)
      .then(r => r.ok ? r.json() : { strategies: [] })
      .then(data => {
        setStrategies(data.strategies || data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [sortBy]);

  const typeColor = (t: string) =>
    t === 'trend_following' ? B : t === 'mean_reversion' ? A : t === 'momentum' ? G : '#9ca3af';

  const card: React.CSSProperties = {
    background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 16,
  };

  return (
    <div style={{
      minHeight: '100vh', background: BG, color: '#e5e7eb',
      fontFamily: "'Inter','SF Pro',system-ui,sans-serif",
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 24px', borderBottom: `1px solid ${BD}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: 1 }}>STRATEGY MARKETPLACE</span>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 20,
            background: B + '22', color: B, border: `1px solid ${B}44`,
          }}>{strategies.length} STRATEGIES</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['downloads', 'sharpe', 'win_rate'] as const).map(s => (
            <button key={s} onClick={() => setSortBy(s)} style={{
              padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
              border: `1px solid ${sortBy === s ? B : BD}`,
              background: sortBy === s ? B + '22' : 'transparent',
              color: sortBy === s ? B : '#9ca3af', cursor: 'pointer',
            }}>
              {s === 'downloads' ? 'Popular' : s === 'sharpe' ? 'Best Sharpe' : 'Win Rate'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, padding: '16px 24px', height: 'calc(100vh - 70px)' }}>
        {/* Strategy List */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>Loading strategies...</div>
          ) : strategies.map(s => (
            <div key={s.id} onClick={() => setSelected(s)} style={{
              ...card, cursor: 'pointer', transition: 'border-color 0.2s',
              borderColor: selected?.id === s.id ? B : BD,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{s.name}</span>
                    {s.backtest_verified && (
                      <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 10,
                        background: G + '22', color: G }}>VERIFIED</span>
                    )}
                  </div>
                  <span style={{
                    fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                    background: typeColor(s.strategy_type) + '22', color: typeColor(s.strategy_type),
                  }}>{s.strategy_type.replace('_', ' ').toUpperCase()}</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: (s.performance?.sharpe || 0) >= 0 ? G : R }}>
                    {(s.performance?.sharpe || 0).toFixed(2)}
                  </div>
                  <div style={{ fontSize: 9, color: '#6b7280' }}>SHARPE</div>
                </div>
              </div>
              <p style={{ fontSize: 12, color: '#9ca3af', margin: '8px 0 10px', lineHeight: 1.4 }}>
                {s.description}
              </p>
              <div style={{ display: 'flex', gap: 16, fontSize: 11 }}>
                <span style={{ color: '#6b7280' }}>Win Rate: <b style={{ color: (s.performance?.win_rate || 0) >= 50 ? G : A }}>{(s.performance?.win_rate || 0).toFixed(1)}%</b></span>
                <span style={{ color: '#6b7280' }}>Return: <b style={{ color: (s.performance?.return_pct || 0) >= 0 ? G : R }}>{(s.performance?.return_pct || 0).toFixed(1)}%</b></span>
                <span style={{ color: '#6b7280' }}>Trades: <b style={{ color: '#e5e7eb' }}>{s.performance?.trades || 0}</b></span>
                <span style={{ color: '#6b7280' }}>MaxDD: <b style={{ color: R }}>{(s.performance?.max_drawdown || 0).toFixed(1)}%</b></span>
                <span style={{ color: '#6b7280' }}>Downloads: <b style={{ color: '#e5e7eb' }}>{s.downloads || 0}</b></span>
              </div>
            </div>
          ))}
        </div>

        {/* Strategy Detail Panel */}
        <div style={{ width: 340, ...card, overflowY: 'auto' }}>
          {selected ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{selected.name}</div>
              <span style={{
                fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                background: typeColor(selected.strategy_type) + '22', color: typeColor(selected.strategy_type),
              }}>{selected.strategy_type.replace('_', ' ').toUpperCase()}</span>

              <p style={{ fontSize: 12, color: '#9ca3af', margin: '12px 0', lineHeight: 1.5 }}>
                {selected.description}
              </p>

              <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 8 }}>
                PERFORMANCE
              </div>
              {[
                ['Sharpe Ratio', (selected.performance?.sharpe || 0).toFixed(2)],
                ['Win Rate', `${(selected.performance?.win_rate || 0).toFixed(1)}%`],
                ['Total Return', `${(selected.performance?.return_pct || 0).toFixed(1)}%`],
                ['Max Drawdown', `${(selected.performance?.max_drawdown || 0).toFixed(1)}%`],
                ['Total Trades', `${selected.performance?.trades || 0}`],
              ].map(([label, val]) => (
                <div key={label} style={{
                  display: 'flex', justifyContent: 'space-between', padding: '6px 0',
                  borderBottom: `1px solid ${BD}33`, fontSize: 12,
                }}>
                  <span style={{ color: '#9ca3af' }}>{label}</span>
                  <span style={{ fontWeight: 600 }}>{val}</span>
                </div>
              ))}

              {selected.config && (
                <>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, margin: '16px 0 8px' }}>
                    PARAMETERS
                  </div>
                  {Object.entries(selected.config).filter(([k]) => k !== 'indicators').map(([key, val]) => (
                    <div key={key} style={{
                      display: 'flex', justifyContent: 'space-between', padding: '4px 0',
                      fontSize: 11, color: '#9ca3af',
                    }}>
                      <span>{key.replace(/_/g, ' ')}</span>
                      <span style={{ color: '#e5e7eb', fontFamily: 'monospace' }}>{String(val)}</span>
                    </div>
                  ))}
                </>
              )}

              <button onClick={() => {
                fetch(`${API}/api/atlas/marketplace/${selected.id}/download`, {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ user_id: 'default' }),
                }).then(() => alert('Strategy installed!'));
              }} style={{
                width: '100%', marginTop: 20, padding: '10px 0', borderRadius: 8,
                background: B, color: '#fff', fontWeight: 700, fontSize: 13,
                border: 'none', cursor: 'pointer',
              }}>
                INSTALL STRATEGY
              </button>

              <button onClick={() => {
                fetch(`${API}/api/atlas/marketplace/${selected.id}/verify`, { method: 'POST' })
                  .then(r => r.json())
                  .then(d => alert(JSON.stringify(d, null, 2)));
              }} style={{
                width: '100%', marginTop: 8, padding: '8px 0', borderRadius: 8,
                background: 'transparent', color: '#9ca3af', fontWeight: 600, fontSize: 12,
                border: `1px solid ${BD}`, cursor: 'pointer',
              }}>
                RUN BACKTEST VERIFICATION
              </button>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: 40, color: '#6b7280', fontSize: 13 }}>
              Select a strategy to view details
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
