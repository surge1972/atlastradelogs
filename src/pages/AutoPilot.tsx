import { useState, useEffect, useCallback } from 'react';

const API = import.meta.env.VITE_API_URL || 'https://surgetradeai.com';
const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b';
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840';

const ALL_TOKENS = [
  { symbol: 'BTC', name: 'Bitcoin' },
  { symbol: 'ETH', name: 'Ethereum' },
  { symbol: 'SOL', name: 'Solana' },
  { symbol: 'BNB', name: 'BNB' },
  { symbol: 'XRP', name: 'Ripple' },
  { symbol: 'ADA', name: 'Cardano' },
  { symbol: 'AVAX', name: 'Avalanche' },
  { symbol: 'LINK', name: 'Chainlink' },
  { symbol: 'DOT', name: 'Polkadot' },
  { symbol: 'DOGE', name: 'Dogecoin' },
  { symbol: 'ATOM', name: 'Cosmos' },
  { symbol: 'UNI', name: 'Uniswap' },
  { symbol: 'NEAR', name: 'NEAR' },
  { symbol: 'FET', name: 'Fetch.ai' },
  { symbol: 'INJ', name: 'Injective' },
  { symbol: 'LTC', name: 'Litecoin' },
];

interface TradeLog {
  time: string;
  asset: string;
  side: string;
  amount: number;
  price: number;
  status: string;
  pnl?: number;
}

interface SessionData {
  isRunning: boolean;
  startTime: string;
  tokens: string[];
  params: { riskPct: number; stopLoss: number; takeProfit: number; maxPositions: number; capitalUsd: number };
  trades: TradeLog[];
  currentValue: number;
  startValue: number;
  positions: { asset: string; amount: number; entry: number; current: number; pnl: number; pnlPct: number }[];
}

export default function AutoPilot() {
  // Mode
  const [mode, setMode] = useState<'paper' | 'live'>('paper');

  // Setup state
  const [selectedTokens, setSelectedTokens] = useState<string[]>(['BTC', 'ETH', 'SOL']);
  const [riskPct, setRiskPct] = useState(2);
  const [stopLoss, setStopLoss] = useState(5);
  const [takeProfit, setTakeProfit] = useState(10);
  const [maxPositions, setMaxPositions] = useState(5);
  const [capital, setCapital] = useState(10000);
  const [showLiveWarning, setShowLiveWarning] = useState(false);

  // Session state
  const [session, setSession] = useState<SessionData | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState('');

  // Load suggested params from onboarding
  useEffect(() => {
    const saved = localStorage.getItem('surgeos_autopilot_suggested');
    if (saved) {
      try {
        const p = JSON.parse(saved);
        if (p.tokens) setSelectedTokens(p.tokens);
        if (p.riskPct) setRiskPct(p.riskPct);
        if (p.stopLoss) setStopLoss(p.stopLoss);
        if (p.takeProfit) setTakeProfit(p.takeProfit);
        if (p.maxPositions) setMaxPositions(p.maxPositions);
        if (p.capitalUsd) setCapital(p.capitalUsd);
        localStorage.removeItem('surgeos_autopilot_suggested');
      } catch {}
    }
  }, []);

  // Poll for updates when running
  const fetchSession = useCallback(() => {
    fetch(`${API}/api/atlas/autopilot/status?user_id=default`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data && data.isRunning) {
          setSession(data);
          setIsRunning(true);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchSession();
    const interval = setInterval(fetchSession, 30000); // poll every 30s
    return () => clearInterval(interval);
  }, [fetchSession]);

  // Elapsed timer
  useEffect(() => {
    if (!session?.startTime) return;
    const tick = () => {
      const start = new Date(session.startTime).getTime();
      const now = Date.now();
      const diff = now - start;
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setElapsed(`${h}h ${m}m`);
    };
    tick();
    const i = setInterval(tick, 60000);
    return () => clearInterval(i);
  }, [session?.startTime]);

  const toggleToken = (sym: string) => {
    setSelectedTokens(prev =>
      prev.includes(sym) ? prev.filter(s => s !== sym) : [...prev, sym]
    );
  };

  const handleStart = () => {
    fetch(`${API}/api/atlas/autopilot/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: 'default',
        tokens: selectedTokens,
        risk_pct: riskPct,
        stop_loss: stopLoss,
        take_profit: takeProfit,
        max_positions: maxPositions,
        capital_usd: capital,
        mode: mode,
      }),
    })
      .then(r => r.json())
      .then(() => {
        setIsRunning(true);
        setSession({
          isRunning: true,
          startTime: new Date().toISOString(),
          tokens: selectedTokens,
          params: { riskPct, stopLoss, takeProfit, maxPositions, capitalUsd: capital },
          trades: [],
          currentValue: capital,
          startValue: capital,
          positions: [],
        });
      })
      .catch(() => alert('Failed to start — check API'));
  };

  const handleStop = () => {
    fetch(`${API}/api/atlas/autopilot/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 'default' }),
    }).then(() => {
      setIsRunning(false);
    });
  };

  const card: React.CSSProperties = {
    background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 16,
  };

  const pnl = session ? session.currentValue - session.startValue : 0;
  const pnlPct = session && session.startValue > 0 ? (pnl / session.startValue) * 100 : 0;

  return (
    <div style={{ minHeight: '100vh', background: BG, color: '#e5e7eb', fontFamily: "'Inter','SF Pro',system-ui,sans-serif" }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', borderBottom: `1px solid ${BD}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: 1 }}>ATLAS AUTOPILOT</span>
          {isRunning ? (
            <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: G + '22', color: G, border: `1px solid ${G}44`, animation: 'pulse 2s infinite' }}>
              {mode === 'live' ? 'LIVE' : 'PAPER'} TRADING — {elapsed}
            </span>
          ) : (
            <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: BD, color: '#6b7280' }}>
              CONFIGURE
            </span>
          )}
        </div>
        {isRunning && (
          <button onClick={handleStop} style={{ padding: '8px 20px', borderRadius: 8, background: R + '22', color: R, border: `1px solid ${R}44`, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
            STOP AUTOPILOT
          </button>
        )}
      </div>

      {!isRunning ? (
        /* ===== SETUP MODE ===== */
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px' }}>
          {/* Paper / Live Toggle */}
          <div style={{ ...card, marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 12 }}>TRADING MODE</div>
            <div style={{ display: 'flex', gap: 0, borderRadius: 10, overflow: 'hidden', border: `1px solid ${BD}` }}>
              <button onClick={() => { setMode('paper'); setShowLiveWarning(false); }} style={{
                flex: 1, padding: '14px 0', fontSize: 14, fontWeight: 700, border: 'none', cursor: 'pointer',
                background: mode === 'paper' ? B + '22' : 'transparent',
                color: mode === 'paper' ? B : '#6b7280',
                borderRight: `1px solid ${BD}`,
              }}>
                PAPER TRADING
                <div style={{ fontSize: 10, fontWeight: 400, marginTop: 2, opacity: 0.7 }}>Testnet — no real money</div>
              </button>
              <button onClick={() => { setMode('live'); setShowLiveWarning(true); }} style={{
                flex: 1, padding: '14px 0', fontSize: 14, fontWeight: 700, border: 'none', cursor: 'pointer',
                background: mode === 'live' ? G + '22' : 'transparent',
                color: mode === 'live' ? G : '#6b7280',
              }}>
                LIVE TRADING
                <div style={{ fontSize: 10, fontWeight: 400, marginTop: 2, opacity: 0.7 }}>Real exchange — real money</div>
              </button>
            </div>
            {showLiveWarning && mode === 'live' && (
              <div style={{ marginTop: 12, padding: 12, background: A + '11', border: `1px solid ${A}44`, borderRadius: 8, fontSize: 12, color: A, lineHeight: 1.6 }}>
                <b>Live trading uses real funds.</b> Atlas will execute real orders on your connected exchange.
                Make sure you understand the risks. Start with a small amount. Atlas has stop-losses but markets can gap.
                <div style={{ marginTop: 8 }}>
                  <span style={{ fontSize: 11, color: '#6b7280' }}>Connected exchange: </span>
                  <span style={{ fontWeight: 700, color: '#e5e7eb' }}>Phemex</span>
                </div>
              </div>
            )}
          </div>

          {/* Token Selection */}
          <div style={{ ...card, marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 12 }}>SELECT TOKENS</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {ALL_TOKENS.map(t => {
                const active = selectedTokens.includes(t.symbol);
                return (
                  <button key={t.symbol} onClick={() => toggleToken(t.symbol)} style={{
                    padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                    border: `1px solid ${active ? B : BD}`,
                    background: active ? B + '22' : 'transparent',
                    color: active ? B : '#6b7280', cursor: 'pointer',
                  }}>
                    {t.symbol}
                  </button>
                );
              })}
            </div>
            <div style={{ marginTop: 8, fontSize: 11, color: '#6b7280' }}>{selectedTokens.length} tokens selected</div>
          </div>

          {/* Parameters */}
          <div style={{ ...card, marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 16 }}>SET PARAMETERS</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {[
                { label: 'Starting Capital', value: capital, set: setCapital, unit: '$', min: 100, max: 1000000, step: 100 },
                { label: 'Risk Per Trade', value: riskPct, set: setRiskPct, unit: '%', min: 0.5, max: 10, step: 0.5 },
                { label: 'Stop Loss', value: stopLoss, set: setStopLoss, unit: '%', min: 1, max: 20, step: 1 },
                { label: 'Take Profit', value: takeProfit, set: setTakeProfit, unit: '%', min: 2, max: 50, step: 1 },
                { label: 'Max Positions', value: maxPositions, set: setMaxPositions, unit: '', min: 1, max: 10, step: 1 },
              ].map(p => (
                <div key={p.label}>
                  <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 6 }}>{p.label}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="range" min={p.min} max={p.max} step={p.step}
                      value={p.value}
                      onChange={e => p.set(Number(e.target.value))}
                      style={{ flex: 1, accentColor: B }}
                    />
                    <span style={{ fontSize: 16, fontWeight: 700, color: '#e5e7eb', minWidth: 60, textAlign: 'right' }}>
                      {p.unit === '$' ? `$${p.value.toLocaleString()}` : `${p.value}${p.unit}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div style={{ marginTop: 20, padding: 12, background: BG, borderRadius: 8, fontSize: 12, color: '#9ca3af', lineHeight: 1.8 }}>
              Atlas will trade <b style={{ color: '#e5e7eb' }}>{selectedTokens.join(', ')}</b> with{' '}
              <b style={{ color: '#e5e7eb' }}>${capital.toLocaleString()}</b> capital.{' '}
              Risk <b style={{ color: A }}>{riskPct}%</b> per trade ({`$${(capital * riskPct / 100).toFixed(0)}`}).{' '}
              Stop loss at <b style={{ color: R }}>{stopLoss}%</b>, take profit at <b style={{ color: G }}>{takeProfit}%</b>.{' '}
              Max <b style={{ color: '#e5e7eb' }}>{maxPositions}</b> concurrent positions.
            </div>
          </div>

          {/* GO Button */}
          <button onClick={handleStart} disabled={selectedTokens.length === 0} style={{
            width: '100%', padding: '16px 0', borderRadius: 12,
            background: selectedTokens.length > 0
              ? mode === 'live' ? `linear-gradient(135deg, ${G}, #15803d)` : `linear-gradient(135deg, ${B}, #0066cc)`
              : BD,
            color: '#fff', fontWeight: 800, fontSize: 18, letterSpacing: 2,
            border: 'none', cursor: selectedTokens.length > 0 ? 'pointer' : 'not-allowed',
          }}>
            {mode === 'live' ? 'LAUNCH LIVE AUTOPILOT' : 'LAUNCH PAPER AUTOPILOT'}
          </button>
        </div>
      ) : (
        /* ===== RUNNING MODE — DASHBOARD ===== */
        <div style={{ padding: '16px 24px' }}>
          {/* Top Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 16 }}>
            {[
              { label: 'PORTFOLIO', value: `$${(session?.currentValue || capital).toLocaleString()}`, color: '#e5e7eb' },
              { label: 'P&L', value: `${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}`, color: pnl >= 0 ? G : R },
              { label: 'RETURN', value: `${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%`, color: pnlPct >= 0 ? G : R },
              { label: 'TRADES', value: `${session?.trades?.length || 0}`, color: B },
              { label: 'POSITIONS', value: `${session?.positions?.length || 0}/${maxPositions}`, color: A },
            ].map(s => (
              <div key={s.label} style={{ ...card, textAlign: 'center' }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {/* Open Positions */}
            <div style={{ ...card }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 12 }}>OPEN POSITIONS</div>
              {(session?.positions || []).length === 0 ? (
                <div style={{ color: '#6b7280', fontSize: 13, padding: 20, textAlign: 'center' }}>Scanning for opportunities...</div>
              ) : (
                <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ color: '#6b7280', borderBottom: `1px solid ${BD}` }}>
                      {['Asset', 'Amount', 'Entry', 'Current', 'P&L'].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '6px 4px', fontSize: 10 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(session?.positions || []).map((p, i) => (
                      <tr key={i} style={{ borderBottom: `1px solid ${BD}22` }}>
                        <td style={{ padding: '6px 4px', fontWeight: 700 }}>{p.asset}</td>
                        <td style={{ padding: '6px 4px', color: '#9ca3af' }}>{p.amount.toFixed(6)}</td>
                        <td style={{ padding: '6px 4px', color: '#9ca3af' }}>${p.entry.toLocaleString()}</td>
                        <td style={{ padding: '6px 4px' }}>${p.current.toLocaleString()}</td>
                        <td style={{ padding: '6px 4px', fontWeight: 700, color: p.pnlPct >= 0 ? G : R }}>
                          {p.pnlPct >= 0 ? '+' : ''}{p.pnlPct.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Trade Log */}
            <div style={{ ...card, maxHeight: 400, overflowY: 'auto' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', letterSpacing: 1, marginBottom: 12 }}>TRADE LOG</div>
              {(session?.trades || []).length === 0 ? (
                <div style={{ color: '#6b7280', fontSize: 13, padding: 20, textAlign: 'center' }}>No trades yet — Atlas is analyzing...</div>
              ) : (
                (session?.trades || []).slice().reverse().map((t, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: `1px solid ${BD}22`, fontSize: 12 }}>
                    <div>
                      <span style={{ color: t.side === 'buy' ? G : R, fontWeight: 700, fontSize: 10, padding: '1px 6px', borderRadius: 4, background: (t.side === 'buy' ? G : R) + '22' }}>
                        {t.side.toUpperCase()}
                      </span>
                      <span style={{ marginLeft: 8, fontWeight: 600 }}>{t.asset}</span>
                      <span style={{ marginLeft: 8, color: '#6b7280' }}>@ ${t.price.toLocaleString()}</span>
                    </div>
                    <span style={{ color: '#6b7280', fontSize: 10 }}>{t.time.slice(11, 19)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Parameters reminder */}
          <div style={{ ...card, marginTop: 12, fontSize: 11, color: '#6b7280', display: 'flex', gap: 24 }}>
            <span>Tokens: <b style={{ color: '#e5e7eb' }}>{session?.tokens?.join(', ')}</b></span>
            <span>Risk: <b style={{ color: A }}>{session?.params?.riskPct || riskPct}%</b></span>
            <span>Stop: <b style={{ color: R }}>{session?.params?.stopLoss || stopLoss}%</b></span>
            <span>Target: <b style={{ color: G }}>{session?.params?.takeProfit || takeProfit}%</b></span>
            <span>Capital: <b style={{ color: '#e5e7eb' }}>${(session?.params?.capitalUsd || capital).toLocaleString()}</b></span>
          </div>
        </div>
      )}

      <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }`}</style>
    </div>
  );
}
