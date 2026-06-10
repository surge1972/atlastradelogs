import { useState, useEffect, useCallback, useRef } from 'react'

const API = import.meta.env.VITE_API_URL || 'https://surgetradeai.com'
const G = '#22c55e'
const R = '#ef4444'
const B = '#1a8fff'
const A = '#f59e0b'
const BG = '#070b16'
const CD = '#0e1626'
const BD = '#1c2840'

/* ───── types ───── */

interface Trace {
  trace_id: string
  timestamp: string
  user_id: string
  message_preview: string
  total_spans: number
  total_duration_ms: number
  response_source: string
  atlas_score: number
  category: string
}

interface Span {
  span_id: string
  operation_name: string
  start_time: string
  end_time: string
  duration_ms: number
  status: string
  attributes: Record<string, unknown>
}

interface TraceDetail {
  trace: Trace
  spans: Span[]
}

interface HealthOp {
  name: string
  calls: number
  avg_ms: number
  error_rate: number
  p95_ms?: number
}

interface HealthData {
  status: string
  traces: { total: number; errors: number; error_rate_pct: number; avg_duration_ms: number }
  operations: HealthOp[]
}

interface AccuracyData {
  accuracy_pct?: number
}

/* ───── helpers ───── */

const sourceColor: Record<string, string> = {
  ollama: B,
  pipeline: G,
  coaching: A,
  fallback: '#64748b',
}

function fmtTime(ts: string) {
  try {
    const d = new Date(ts)
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    return ts
  }
}

function fmtDate(ts: string) {
  try {
    const d = new Date(ts)
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' ' + fmtTime(ts)
  } catch {
    return ts
  }
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n) + '...' : s
}

/* ───── component ───── */

export default function ObserverTraces() {
  const [traces, setTraces] = useState<Trace[]>([])
  const [health, setHealth] = useState<HealthData | null>(null)
  const [accuracy, setAccuracy] = useState<AccuracyData | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<TraceDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const healthInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  /* fetch helpers */
  const fetchJson = useCallback(async (url: string) => {
    const res = await fetch(`${API}${url}`)
    if (!res.ok) throw new Error(`${res.status}`)
    return res.json()
  }, [])

  /* initial load */
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const [tRes, hRes, aRes] = await Promise.allSettled([
          fetchJson('/api/atlas/observer/traces?n=50'),
          fetchJson('/api/atlas/observer/health'),
          fetchJson('/api/atlas/observer/accuracy'),
        ])
        if (cancelled) return
        if (tRes.status === 'fulfilled') setTraces(tRes.value.traces ?? [])
        if (hRes.status === 'fulfilled') setHealth(hRes.value)
        if (aRes.status === 'fulfilled') setAccuracy(aRes.value)
      } catch { /* handled per-request */ }
      if (!cancelled) setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [fetchJson])

  /* poll health every 30s */
  useEffect(() => {
    healthInterval.current = setInterval(async () => {
      try {
        const h = await fetchJson('/api/atlas/observer/health')
        setHealth(h)
      } catch { /* silent */ }
    }, 30_000)
    return () => { if (healthInterval.current) clearInterval(healthInterval.current) }
  }, [fetchJson])

  /* load trace detail */
  useEffect(() => {
    if (!selectedId) { setDetail(null); return }
    let cancelled = false
    setDetailLoading(true)
    fetchJson(`/api/atlas/observer/trace/${selectedId}`)
      .then(d => { if (!cancelled) setDetail(d) })
      .catch(() => { if (!cancelled) setDetail(null) })
      .finally(() => { if (!cancelled) setDetailLoading(false) })
    return () => { cancelled = true }
  }, [selectedId, fetchJson])

  /* ───── sub-components ───── */

  const StatCard = ({ label, value, color = '#fff' }: { label: string; value: string | number; color?: string }) => (
    <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 16, flex: 1, minWidth: 160 }}>
      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: 1.5, fontWeight: 600, textTransform: 'uppercase', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color, fontFamily: 'monospace' }}>{value}</div>
    </div>
  )

  const SourceBadge = ({ source }: { source: string }) => {
    const c = sourceColor[source] ?? '#64748b'
    return (
      <span style={{
        display: 'inline-block', fontSize: 10, fontWeight: 600, color: c,
        background: `${c}18`, border: `1px solid ${c}40`, borderRadius: 4,
        padding: '2px 7px', letterSpacing: 0.5, textTransform: 'uppercase',
      }}>
        {source}
      </span>
    )
  }

  const StatusDot = ({ status }: { status?: string }) => {
    const ok = !status || status === 'ok' || status === 'OK'
    return <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: ok ? G : R }} />
  }

  /* waterfall */
  const Waterfall = ({ spans, traceStart }: { spans: Span[]; traceStart: number }) => {
    const maxEnd = Math.max(...spans.map(s => new Date(s.end_time).getTime() - traceStart), 1)
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {spans.map(sp => {
          const start = Math.max(0, new Date(sp.start_time).getTime() - traceStart)
          const pctLeft = (start / maxEnd) * 100
          const pctWidth = Math.max((sp.duration_ms / maxEnd) * 100, 1.5)
          const isErr = sp.status === 'error' || sp.status === 'ERROR'
          return (
            <div key={sp.span_id} style={{ display: 'flex', alignItems: 'center', gap: 8, height: 28 }}>
              <div style={{ width: 130, flexShrink: 0, fontSize: 11, color: 'rgba(255,255,255,0.55)', fontFamily: 'monospace', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {sp.operation_name}
              </div>
              <div style={{ flex: 1, position: 'relative', height: 20, background: 'rgba(255,255,255,0.03)', borderRadius: 3 }}>
                <div
                  title={`${sp.operation_name} — ${sp.duration_ms}ms`}
                  style={{
                    position: 'absolute', top: 2, bottom: 2,
                    left: `${pctLeft}%`, width: `${pctWidth}%`,
                    background: isErr ? R : B, borderRadius: 3, minWidth: 4,
                    display: 'flex', alignItems: 'center', paddingLeft: 6,
                  }}
                >
                  <span style={{ fontSize: 9, color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>{sp.duration_ms}ms</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  /* ───── render ───── */

  const isHealthy = health?.status === 'ok' || health?.status === 'healthy'

  if (loading) {
    return (
      <div style={{ height: '100vh', background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.3)', fontFamily: "'Inter',sans-serif" }}>
        Loading Observer data...
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0', overflow: 'auto' }}>
      <div style={{ maxWidth: 1400, margin: '0 auto', padding: 24 }}>

        {/* header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 6 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: '#fff', letterSpacing: 1 }}>OBSERVER</span>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.25)', fontWeight: 500 }}>TRUTH LAYER</span>
          {health && (
            <span style={{
              fontSize: 10, fontWeight: 700, letterSpacing: 1,
              color: isHealthy ? G : R,
              background: isHealthy ? `${G}15` : `${R}15`,
              border: `1px solid ${isHealthy ? G : R}50`,
              borderRadius: 4, padding: '3px 10px', textTransform: 'uppercase',
            }}>
              {isHealthy ? 'HEALTHY' : 'ERRORS'}
            </span>
          )}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', marginBottom: 20 }}>Trace viewer and system health — like Jaeger for Atlas</div>

        {/* stat cards */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          <StatCard label="Total Traces (24h)" value={health?.traces?.total ?? '—'} color={B} />
          <StatCard label="Avg Response Time" value={health?.traces?.avg_duration_ms != null ? `${Math.round(health.traces.avg_duration_ms)}ms` : '—'} color="#fff" />
          <StatCard label="Error Rate" value={health?.traces?.error_rate_pct != null ? `${health.traces.error_rate_pct.toFixed(1)}%` : '—'} color={health && health.traces?.error_rate_pct > 5 ? R : G} />
          <StatCard label="Prediction Accuracy" value={accuracy?.accuracy_pct != null ? `${accuracy.accuracy_pct.toFixed(1)}%` : '—'} color={A} />
        </div>

        {/* main panels */}
        <div style={{ display: 'grid', gridTemplateColumns: selectedId ? '380px 1fr' : '1fr', gap: 14, marginBottom: 20 }}>

          {/* trace list */}
          <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 0, maxHeight: 520, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '12px 16px 8px', fontSize: 10, color: `${B}80`, letterSpacing: 1.5, fontWeight: 600, borderBottom: `1px solid ${BD}` }}>
              RECENT TRACES
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {traces.length === 0 ? (
                <div style={{ padding: 30, textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 12 }}>No traces available</div>
              ) : traces.map(t => {
                const sel = t.trace_id === selectedId
                return (
                  <div
                    key={t.trace_id}
                    onClick={() => setSelectedId(sel ? null : t.trace_id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '10px 16px', cursor: 'pointer',
                      background: sel ? `${B}12` : 'transparent',
                      borderBottom: `1px solid rgba(255,255,255,0.03)`,
                      transition: 'background .15s',
                    }}
                    onMouseEnter={e => { if (!sel) (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)' }}
                    onMouseLeave={e => { if (!sel) (e.currentTarget as HTMLDivElement).style.background = 'transparent' }}
                  >
                    <StatusDot status={t.total_duration_ms > 5000 ? 'error' : 'ok'} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, color: '#fff', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {truncate(t.message_preview || '(no message)', 40)}
                      </div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)', marginTop: 2 }}>
                        {fmtTime(t.timestamp)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace' }}>{t.total_duration_ms}ms</span>
                      <SourceBadge source={t.response_source} />
                      {t.atlas_score != null && (
                        <span style={{ fontSize: 10, color: A, fontWeight: 600, fontFamily: 'monospace' }}>{t.atlas_score.toFixed(1)}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* trace detail */}
          {selectedId && (
            <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 16, maxHeight: 520, overflowY: 'auto' }}>
              {detailLoading ? (
                <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, padding: 20, textAlign: 'center' }}>Loading trace...</div>
              ) : !detail ? (
                <div style={{ color: 'rgba(255,255,255,0.2)', fontSize: 12, padding: 20, textAlign: 'center' }}>Failed to load trace detail</div>
              ) : (
                <>
                  {/* detail header */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Trace Detail</span>
                      <SourceBadge source={detail.trace.response_source} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      {([
                        ['Trace ID', detail.trace.trace_id],
                        ['Timestamp', fmtDate(detail.trace.timestamp)],
                        ['Category', detail.trace.category || '—'],
                        ['Duration', `${detail.trace.total_duration_ms}ms`],
                        ['Spans', String(detail.spans.length)],
                        ['Score', detail.trace.atlas_score != null ? detail.trace.atlas_score.toFixed(2) : '—'],
                      ] as [string, string][]).map(([k, v]) => (
                        <div key={k} style={{ fontSize: 11 }}>
                          <span style={{ color: 'rgba(255,255,255,0.3)' }}>{k}: </span>
                          <span style={{ color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace' }}>{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* waterfall */}
                  <div style={{ fontSize: 10, color: `${B}80`, letterSpacing: 1.5, fontWeight: 600, marginBottom: 8 }}>SPAN WATERFALL</div>
                  {detail.spans.length === 0 ? (
                    <div style={{ color: 'rgba(255,255,255,0.2)', fontSize: 12 }}>No spans recorded</div>
                  ) : (
                    <Waterfall
                      spans={detail.spans}
                      traceStart={new Date(detail.trace.timestamp).getTime()}
                    />
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* operations table */}
        <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 10, color: `${B}80`, letterSpacing: 1.5, fontWeight: 600, marginBottom: 12 }}>SYSTEM HEALTH — OPERATIONS</div>
          {!health?.operations?.length ? (
            <div style={{ color: 'rgba(255,255,255,0.2)', fontSize: 12 }}>No operation data</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr>
                    {['Operation', 'Calls', 'Avg (ms)', 'P95 (ms)', 'Error Rate'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '6px 12px', color: 'rgba(255,255,255,0.3)', fontWeight: 600, fontSize: 10, letterSpacing: 1, borderBottom: `1px solid ${BD}`, textTransform: 'uppercase' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...health.operations]
                    .sort((a, b) => (b.avg_ms ?? 0) - (a.avg_ms ?? 0))
                    .map(op => (
                      <tr key={op.name} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '8px 12px', color: '#fff', fontFamily: 'monospace', fontWeight: 500 }}>{op.name}</td>
                        <td style={{ padding: '8px 12px', color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>{op.calls}</td>
                        <td style={{ padding: '8px 12px', color: op.avg_ms > 500 ? A : 'rgba(255,255,255,0.5)', fontFamily: 'monospace', fontWeight: op.avg_ms > 500 ? 600 : 400 }}>{Math.round(op.avg_ms)}</td>
                        <td style={{ padding: '8px 12px', color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>{op.p95_ms != null ? Math.round(op.p95_ms) : '—'}</td>
                        <td style={{ padding: '8px 12px', fontFamily: 'monospace' }}>
                          <span style={{ color: op.error_rate > 5 ? R : op.error_rate > 1 ? A : G, fontWeight: 600 }}>
                            {op.error_rate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
