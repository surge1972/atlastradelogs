import React, { useState, useEffect, useCallback } from 'react';

const B = '#1a8fff';
const BG = '#0a0e13';
const CARD = '#111820';
const BORDER = '#1e2a3a';
const TEXT = '#ffffff';
const TEXT2 = '#8899aa';
const GREEN = '#00c853';
const RED = '#ff1744';

const userId = 'demo_user';
const API = '/api/ai/sandbox';

const TOKENS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'DOT'] as const;

const INITIAL_PRICES: Record<string, number> = {
  BTC: 61743,
  ETH: 1601,
  SOL: 64.42,
  BNB: 312.5,
  XRP: 0.52,
  DOGE: 0.082,
  ADA: 0.39,
  AVAX: 14.2,
  LINK: 7.85,
  DOT: 4.12,
};

interface Position {
  id: string;
  token: string;
  side: string;
  entry_price: number;
  size: number;
  stop_loss: number | null;
  take_profit: number | null;
  status: string;
}

interface Portfolio {
  balance: number;
  initial_balance: number;
  total_trades: number;
  total_pnl: number;
  positions: Position[];
  open_position_count: number;
}

interface Trade {
  token: string;
  pnl: number;
  pnl_pct: number;
  duration: string;
  side: string;
  entry_price: number;
  exit_price: number;
  closed_at: string;
}

const fmt = (n: number, decimals = 2) =>
  n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

const fmtUsd = (n: number) => '$' + fmt(n);

const s: Record<string, React.CSSProperties> = {
  root: {
    background: BG,
    color: TEXT,
    fontFamily: "'Inter', sans-serif",
    minHeight: '100%',
    padding: 24,
    boxSizing: 'border-box',
  },
  card: {
    background: CARD,
    border: `1px solid ${BORDER}`,
    borderRadius: 10,
    padding: 20,
    marginBottom: 16,
  },
  h2: {
    margin: '0 0 14px',
    fontSize: 15,
    fontWeight: 600,
    color: TEXT2,
    textTransform: 'uppercase' as const,
    letterSpacing: 1,
  },
  input: {
    background: '#0d1117',
    border: `1px solid ${BORDER}`,
    borderRadius: 6,
    color: TEXT,
    padding: '8px 12px',
    fontSize: 14,
    width: '100%',
    boxSizing: 'border-box' as const,
    fontFamily: "'Inter', sans-serif",
    outline: 'none',
  },
  select: {
    background: '#0d1117',
    border: `1px solid ${BORDER}`,
    borderRadius: 6,
    color: TEXT,
    padding: '8px 12px',
    fontSize: 14,
    width: '100%',
    boxSizing: 'border-box' as const,
    fontFamily: "'Inter', sans-serif",
    outline: 'none',
  },
  label: {
    display: 'block',
    fontSize: 12,
    color: TEXT2,
    marginBottom: 4,
    fontWeight: 500,
  },
  btnPrimary: {
    background: B,
    color: TEXT,
    border: 'none',
    borderRadius: 6,
    padding: '10px 20px',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    width: '100%',
    fontFamily: "'Inter', sans-serif",
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    fontSize: 13,
  },
  th: {
    textAlign: 'left' as const,
    padding: '8px 10px',
    borderBottom: `1px solid ${BORDER}`,
    color: TEXT2,
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  td: {
    padding: '8px 10px',
    borderBottom: `1px solid ${BORDER}`,
    color: TEXT,
  },
};

export default function SandboxApp() {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [coaching, setCoaching] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [coachLoading, setCoachLoading] = useState(false);
  const [prices, setPrices] = useState<Record<string, number>>(INITIAL_PRICES);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin,ripple,dogecoin,cardano,avalanche-2,chainlink,polkadot&vs_currencies=usd');
        if (res.ok) {
          const data = await res.json();
          setPrices({
            BTC: data.bitcoin?.usd || INITIAL_PRICES.BTC,
            ETH: data.ethereum?.usd || INITIAL_PRICES.ETH,
            SOL: data.solana?.usd || INITIAL_PRICES.SOL,
            BNB: data.binancecoin?.usd || INITIAL_PRICES.BNB,
            XRP: data.ripple?.usd || INITIAL_PRICES.XRP,
            DOGE: data.dogecoin?.usd || INITIAL_PRICES.DOGE,
            ADA: data.cardano?.usd || INITIAL_PRICES.ADA,
            AVAX: data['avalanche-2']?.usd || INITIAL_PRICES.AVAX,
            LINK: data.chainlink?.usd || INITIAL_PRICES.LINK,
            DOT: data.polkadot?.usd || INITIAL_PRICES.DOT,
          });
        }
      } catch {}
    };
    fetchPrices();
    const interval = setInterval(fetchPrices, 30000);
    return () => clearInterval(interval);
  }, []);

  // Trade form state
  const [token, setToken] = useState('BTC');
  const [side, setSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [size, setSize] = useState('');
  const [entryPrice, setEntryPrice] = useState(String(INITIAL_PRICES.BTC));
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');

  const fetchPortfolio = useCallback(async () => {
    try {
      const res = await fetch(`${API}/portfolio/${userId}`);
      if (!res.ok) throw new Error(`Portfolio fetch failed: ${res.status}`);
      const data = await res.json();
      setPortfolio(data);
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  const fetchTrades = useCallback(async () => {
    try {
      const res = await fetch(`${API}/trades/${userId}?limit=50`);
      if (!res.ok) throw new Error(`Trades fetch failed: ${res.status}`);
      const data = await res.json();
      setTrades(data);
    } catch (_) {
      // non-critical
    }
  }, []);

  const fetchCoaching = useCallback(async () => {
    setCoachLoading(true);
    try {
      const res = await fetch(`${API}/coaching/${userId}`);
      if (!res.ok) throw new Error(`Coaching fetch failed: ${res.status}`);
      const data = await res.json();
      setCoaching(data.coaching);
    } catch (_) {
      setCoaching('Unable to load coaching at this time.');
    } finally {
      setCoachLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchPortfolio(), fetchTrades()]);
  }, [fetchPortfolio, fetchTrades]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([fetchPortfolio(), fetchTrades(), fetchCoaching()]);
      setLoading(false);
    })();
  }, [fetchPortfolio, fetchTrades, fetchCoaching]);

  useEffect(() => {
    setEntryPrice(String(prices[token] ?? ''));
  }, [token]);

  const handleOpen = async () => {
    if (!size || !entryPrice) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/open`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          token,
          side,
          size: parseFloat(size),
          entry_price: parseFloat(entryPrice),
          stop_loss: stopLoss ? parseFloat(stopLoss) : null,
          take_profit: takeProfit ? parseFloat(takeProfit) : null,
        }),
      });
      if (!res.ok) throw new Error(`Open failed: ${res.status}`);
      setSize('');
      setStopLoss('');
      setTakeProfit('');
      await refreshAll();
    } catch (e: any) {
      alert('Error opening position: ' + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = async (pos: Position) => {
    const exitStr = window.prompt(`Close ${pos.token} ${pos.side} — Enter exit price:`, String(prices[pos.token] ?? pos.entry_price));
    if (!exitStr) return;
    const exitPrice = parseFloat(exitStr);
    if (isNaN(exitPrice)) { alert('Invalid price'); return; }
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/close`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, position_id: pos.id, exit_price: exitPrice }),
      });
      if (!res.ok) throw new Error(`Close failed: ${res.status}`);
      await refreshAll();
    } catch (e: any) {
      alert('Error closing position: ' + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset your sandbox account to $100,000? All positions and history will be erased.')) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/reset/${userId}`, { method: 'POST' });
      if (!res.ok) throw new Error(`Reset failed: ${res.status}`);
      await Promise.all([refreshAll(), fetchCoaching()]);
    } catch (e: any) {
      alert('Error resetting: ' + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Derived stats
  const balance = portfolio?.balance ?? 0;
  const initial = portfolio?.initial_balance ?? 100000;
  const pnl = balance - initial;
  const pnlPct = initial > 0 ? (pnl / initial) * 100 : 0;
  const totalTrades = portfolio?.total_trades ?? 0;
  const openCount = portfolio?.open_position_count ?? 0;
  const positions = portfolio?.positions ?? [];

  const wins = trades.filter(t => t.pnl > 0).length;
  const winRate = trades.length > 0 ? (wins / trades.length) * 100 : 0;
  const recentTrades = trades.slice(0, 10);

  if (loading) {
    return (
      <div style={{ ...s.root, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
        <div style={{ color: TEXT2, fontSize: 16 }}>Loading sandbox...</div>
      </div>
    );
  }

  if (error && !portfolio) {
    return (
      <div style={{ ...s.root, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
        <div style={{ color: RED, fontSize: 14 }}>Error: {error}</div>
      </div>
    );
  }

  return (
    <div style={s.root}>
      {/* Top: Balance + Stats */}
      <div style={{ ...s.card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ fontSize: 12, color: TEXT2, marginBottom: 4, fontWeight: 500 }}>Portfolio Balance</div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1 }}>{fmtUsd(balance)}</div>
          <div style={{ marginTop: 4 }}>
            <span style={{ color: pnl >= 0 ? GREEN : RED, fontWeight: 600, fontSize: 15 }}>
              {pnl >= 0 ? '+' : ''}{fmtUsd(pnl)}
            </span>
            <span style={{ color: pnl >= 0 ? GREEN : RED, fontSize: 13, marginLeft: 8 }}>
              ({pnl >= 0 ? '+' : ''}{fmt(pnlPct)}%)
            </span>
            <span style={{ color: TEXT2, fontSize: 12, marginLeft: 8 }}>vs ${fmt(initial, 0)} initial</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 32 }}>
          {[
            { label: 'Total Trades', value: totalTrades },
            { label: 'Win Rate', value: trades.length > 0 ? `${fmt(winRate, 1)}%` : '--' },
            { label: 'Open Positions', value: openCount },
          ].map(({ label, value }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: TEXT2, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Middle: Two columns */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {/* LEFT 60% */}
        <div style={{ flex: '1 1 58%', minWidth: 360 }}>
          {/* Quick Trade Form */}
          <div style={s.card}>
            <h2 style={s.h2}>Quick Trade</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={s.label}>Token</label>
                <select style={s.select} value={token} onChange={e => setToken(e.target.value)}>
                  {TOKENS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={s.label}>Side</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    onClick={() => setSide('LONG')}
                    style={{
                      flex: 1, padding: '8px 0', border: 'none', borderRadius: 6, cursor: 'pointer',
                      fontWeight: 600, fontSize: 13, fontFamily: "'Inter', sans-serif",
                      background: side === 'LONG' ? GREEN : '#1a2332', color: side === 'LONG' ? '#000' : TEXT2,
                    }}
                  >LONG</button>
                  <button
                    onClick={() => setSide('SHORT')}
                    style={{
                      flex: 1, padding: '8px 0', border: 'none', borderRadius: 6, cursor: 'pointer',
                      fontWeight: 600, fontSize: 13, fontFamily: "'Inter', sans-serif",
                      background: side === 'SHORT' ? RED : '#1a2332', color: side === 'SHORT' ? '#fff' : TEXT2,
                    }}
                  >SHORT</button>
                </div>
              </div>
              <div>
                <label style={s.label}>Size</label>
                <input style={s.input} type="number" placeholder="e.g. 0.5" value={size} onChange={e => setSize(e.target.value)} />
              </div>
              <div>
                <label style={s.label}>Entry Price</label>
                <input style={s.input} type="number" value={entryPrice} onChange={e => setEntryPrice(e.target.value)} />
              </div>
              <div>
                <label style={s.label}>Stop Loss (optional)</label>
                <input style={s.input} type="number" placeholder="--" value={stopLoss} onChange={e => setStopLoss(e.target.value)} />
              </div>
              <div>
                <label style={s.label}>Take Profit (optional)</label>
                <input style={s.input} type="number" placeholder="--" value={takeProfit} onChange={e => setTakeProfit(e.target.value)} />
              </div>
            </div>
            <button
              style={{ ...s.btnPrimary, marginTop: 14, opacity: submitting ? 0.6 : 1 }}
              onClick={handleOpen}
              disabled={submitting}
            >
              {submitting ? 'Processing...' : 'Open Position'}
            </button>
          </div>

          {/* Open Positions Table */}
          <div style={s.card}>
            <h2 style={s.h2}>Open Positions {positions.length > 0 && <span style={{ color: B }}>({positions.length})</span>}</h2>
            {positions.length === 0 ? (
              <div style={{ color: TEXT2, fontSize: 13, padding: '12px 0' }}>No open positions</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={s.table}>
                  <thead>
                    <tr>
                      {['Token', 'Side', 'Entry', 'Size', 'Value', 'SL', 'TP', 'Action'].map(h => (
                        <th key={h} style={s.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map(pos => (
                      <tr key={pos.id}>
                        <td style={{ ...s.td, fontWeight: 600 }}>{pos.token}</td>
                        <td style={{ ...s.td, color: pos.side === 'LONG' ? GREEN : RED, fontWeight: 600 }}>{pos.side}</td>
                        <td style={s.td}>{fmtUsd(pos.entry_price)}</td>
                        <td style={s.td}>{fmt(pos.size, 4)}</td>
                        <td style={s.td}>{fmtUsd(pos.entry_price * pos.size)}</td>
                        <td style={s.td}>{pos.stop_loss != null ? fmtUsd(pos.stop_loss) : '--'}</td>
                        <td style={s.td}>{pos.take_profit != null ? fmtUsd(pos.take_profit) : '--'}</td>
                        <td style={s.td}>
                          <button
                            onClick={() => handleClose(pos)}
                            disabled={submitting}
                            style={{
                              background: 'transparent', border: `1px solid ${RED}`, color: RED,
                              borderRadius: 4, padding: '4px 12px', cursor: 'pointer', fontSize: 12,
                              fontWeight: 600, fontFamily: "'Inter', sans-serif",
                              opacity: submitting ? 0.5 : 1,
                            }}
                          >Close</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 40% */}
        <div style={{ flex: '1 1 36%', minWidth: 280 }}>
          {/* AI Coach */}
          <div style={{ ...s.card, borderColor: GREEN, borderWidth: 1 }}>
            <h2 style={{ ...s.h2, color: GREEN }}>AI Coach</h2>
            <div style={{
              fontSize: 13, lineHeight: 1.7, color: '#ccd6e0', whiteSpace: 'pre-wrap',
              minHeight: 80, marginBottom: 12,
            }}>
              {coachLoading ? 'Analyzing your trading...' : (coaching || 'Click "Get Coaching" to receive AI feedback on your trading.')}
            </div>
            <button
              onClick={fetchCoaching}
              disabled={coachLoading}
              style={{
                background: 'transparent', border: `1px solid ${GREEN}`, color: GREEN,
                borderRadius: 6, padding: '8px 16px', cursor: 'pointer', fontSize: 13,
                fontWeight: 600, fontFamily: "'Inter', sans-serif", width: '100%',
                opacity: coachLoading ? 0.5 : 1,
              }}
            >
              {coachLoading ? 'Loading...' : 'Get Coaching'}
            </button>
          </div>

          {/* Recent Trades */}
          <div style={s.card}>
            <h2 style={s.h2}>Recent Trades</h2>
            {recentTrades.length === 0 ? (
              <div style={{ color: TEXT2, fontSize: 13, padding: '12px 0' }}>No trades yet</div>
            ) : (
              <table style={s.table}>
                <thead>
                  <tr>
                    {['Token', 'PnL ($)', 'PnL (%)', 'Duration'].map(h => (
                      <th key={h} style={s.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentTrades.map((t, i) => {
                    const clr = t.pnl >= 0 ? GREEN : RED;
                    return (
                      <tr key={i}>
                        <td style={{ ...s.td, fontWeight: 600 }}>{t.token}</td>
                        <td style={{ ...s.td, color: clr, fontWeight: 600 }}>
                          {t.pnl >= 0 ? '+' : ''}{fmtUsd(t.pnl)}
                        </td>
                        <td style={{ ...s.td, color: clr }}>
                          {t.pnl_pct >= 0 ? '+' : ''}{fmt(t.pnl_pct, 1)}%
                        </td>
                        <td style={{ ...s.td, color: TEXT2 }}>{t.duration || '--'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Bottom: Reset */}
      <div style={{ textAlign: 'center', marginTop: 8 }}>
        <button
          onClick={handleReset}
          disabled={submitting}
          style={{
            background: 'transparent', border: `1px solid ${RED}`, color: RED,
            borderRadius: 6, padding: '10px 32px', cursor: 'pointer', fontSize: 13,
            fontWeight: 600, fontFamily: "'Inter', sans-serif",
            opacity: submitting ? 0.5 : 1,
          }}
        >
          Reset Account
        </button>
      </div>
    </div>
  );
}
