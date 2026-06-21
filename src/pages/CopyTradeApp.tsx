import { useState, useEffect, useCallback } from 'react'

/* ──────────────────────────  CSS VARS  ────────────────────────── */
const V = {
  bg:          '#05090f',
  phoneBg:     '#070d15',
  surface:     '#111a23',
  surface2:    '#0d151d',
  border:      '#212e38',
  borderSoft:  '#1a242d',
  green:       '#40c352',
  greenBright: '#4ad36a',
  greenDeep:   '#2ea84c',
  greenFaint:  'rgba(64,195,82,0.10)',
  greenLine:   'rgba(64,195,82,0.45)',
  text:        '#f3f6f9',
  sub:         '#94a0aa',
  muted:       '#5c6873',
  blue:        '#6ea8ff',
  amber:       '#f0b232',
  red:         '#f06a6a',
}

/* ──────────────────────────  ICONS  ────────────────────────── */
const BackIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="#8b97a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
)
const CheckSvg = ({ size=12, stroke="#06210f" }: { size?: number; stroke?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M5 12l4 4L19 6" stroke={stroke} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
)
const ChevRight = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
)

/* ──────────────────────────  STYLES  ────────────────────────── */
const S: Record<string, React.CSSProperties> = {
  wrap: {
    minHeight: '100vh',
    background: V.bg,
    fontFamily: "'Inter', sans-serif",
    color: V.text,
    WebkitFontSmoothing: 'antialiased',
    display: 'flex',
    justifyContent: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 480,
    minHeight: '100vh',
    background: `radial-gradient(130% 55% at 50% -6%, rgba(64,195,82,0.12), transparent 58%), ${V.phoneBg}`,
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden',
  },
  pad: { padding: '0 18px', display: 'flex', flexDirection: 'column' as const, flex: 1 },
  prog: { height: 3, background: '#192330', borderRadius: 3, margin: '14px 22px 0', overflow: 'hidden' as const },
  progBar: { display: 'block', height: '100%', background: `linear-gradient(90deg, ${V.greenDeep}, ${V.greenBright})`, borderRadius: 3 },
  nav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '12px 0 2px', height: 30 },
  navTitle: { fontSize: 15, fontWeight: 600 },
  ib: { width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', color: V.sub, margin: -6, cursor: 'pointer', background: 'none', border: 'none', padding: 0 },
  help: { width: 24, height: 24, border: '1.4px solid #2b3a45', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: V.sub, fontWeight: 600 },
  hw: { textAlign: 'center' as const, margin: '14px 2px 2px' },
  hwH2: { fontSize: 21, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.25 },
  hwS: { color: V.sub, fontSize: 12.5, marginTop: 8, lineHeight: 1.5, padding: '0 4px' },
  body: { flex: 1, display: 'flex', flexDirection: 'column' as const, marginTop: 14, paddingBottom: 18 },
  sp: { flex: 1 },
  pn: { textAlign: 'center' as const, color: V.muted, fontSize: 11.5, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", letterSpacing: 1, marginTop: 14 },
  btn: { width: '100%', border: 'none', borderRadius: 12, padding: 15, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer', textAlign: 'center' as const, background: `linear-gradient(180deg, ${V.greenBright}, ${V.greenDeep})`, color: '#06210f', marginTop: 16, letterSpacing: '-0.01em', boxShadow: '0 5px 16px rgba(46,168,76,.22)' },
  btnGhost: { width: '100%', border: 'none', borderRadius: 12, padding: 11, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', textAlign: 'center' as const, background: 'none', boxShadow: 'none', color: V.green, marginTop: 8 },
  csub: { textAlign: 'center' as const, color: V.sub, fontSize: 12.5, marginTop: 13 },
  link: { color: V.green, fontWeight: 600, textDecoration: 'none', cursor: 'pointer' },
  lab: { fontSize: 10.5, color: V.sub, margin: '14px 2px 6px', fontWeight: 600, letterSpacing: '0.02em' },
  labM: { color: V.muted, fontWeight: 500 },
  fld: { background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: 13, display: 'flex', alignItems: 'center', gap: 10 },
  fldInput: { background: 'none', border: 'none', outline: 'none', color: V.text, fontFamily: 'inherit', fontSize: 13.5, width: '100%' },
  panel: { background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: '2px 14px', marginTop: 18 },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: `1px solid ${V.borderSoft}`, fontSize: 13 },
  rowLast: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', fontSize: 13 },
  rowK: { color: V.sub },
  rowV: { fontFamily: "'JetBrains Mono', monospace", fontWeight: 500, color: V.text, fontSize: 12.5 },
  rowVg: { fontFamily: "'JetBrains Mono', monospace", fontWeight: 500, color: V.green, fontSize: 12.5 },
  rowVb: { fontFamily: "'JetBrains Mono', monospace", fontWeight: 500, color: V.blue, fontSize: 12.5 },
  info: { display: 'flex', gap: 11, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 13, marginTop: 16 },
  infoIc: { color: V.green, flex: '0 0 auto' },
  infoT: { fontSize: 11.5, lineHeight: 1.55, color: '#cfe9d4' },
  infoTb: { color: '#dff5e3', fontWeight: 600 },
  chip: { display: 'inline-flex', alignItems: 'center', gap: 7, background: V.greenFaint, border: `1px solid ${V.greenLine}`, color: V.green, fontSize: 12, fontWeight: 600, padding: '7px 12px', borderRadius: 9 },
  badge: { fontSize: 10, fontWeight: 700, padding: '4px 9px', borderRadius: 7, background: V.greenFaint, color: V.green },
  badgePop: { fontSize: 10, fontWeight: 700, padding: '4px 9px', borderRadius: 7, background: 'rgba(110,168,255,.12)', color: V.blue },
  badgeExp: { fontSize: 10, fontWeight: 700, padding: '4px 9px', borderRadius: 7, background: 'rgba(240,178,50,.12)', color: V.amber },
  ex: { display: 'flex', alignItems: 'center', gap: 12, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 13, marginTop: 10, cursor: 'pointer' },
  exSel: { display: 'flex', alignItems: 'center', gap: 12, background: V.surface2, border: `1px solid ${V.greenLine}`, borderRadius: 13, padding: 13, marginTop: 10, cursor: 'pointer' },
  exLogo: { width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16, flex: '0 0 auto', fontFamily: "'JetBrains Mono', monospace" },
  exNm: { flex: 1 },
  exA: { fontSize: 14, fontWeight: 600 },
  exBsub: { fontSize: 11, color: V.sub, marginTop: 1 },
  feat: { display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 },
  fi: { width: 26, height: 26, borderRadius: '50%', background: V.greenFaint, border: `1px solid ${V.greenLine}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: V.green, flex: '0 0 auto' },
  ft: { fontSize: 13.5, fontWeight: 500 },
  optGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 9, marginTop: 6 },
  opt: { background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: '13px 4px', textAlign: 'center' as const, fontSize: 13.5, fontWeight: 600, color: V.text, cursor: 'pointer', fontFamily: "'JetBrains Mono', monospace" },
  optSel: { background: V.greenFaint, border: `1px solid ${V.green}`, borderRadius: 11, padding: '13px 4px', textAlign: 'center' as const, fontSize: 13.5, fontWeight: 700, color: V.green, cursor: 'pointer', fontFamily: "'JetBrains Mono', monospace" },
  optPlain: { background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: '13px 4px', textAlign: 'center' as const, fontSize: 13.5, fontWeight: 600, color: V.text, cursor: 'pointer' },
  modes: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 8 },
  mode: { borderRadius: 14, padding: '14px 12px', border: `1px solid ${V.borderSoft}`, background: V.surface2, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', textAlign: 'center' as const, cursor: 'pointer' },
  modeSel: { borderRadius: 14, padding: '14px 12px', border: `1px solid ${V.green}`, background: `linear-gradient(180deg, rgba(64,195,82,.08), transparent)`, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', textAlign: 'center' as const, cursor: 'pointer' },
  modeSelBlue: { borderRadius: 14, padding: '14px 12px', border: `1px solid ${V.green}`, background: `linear-gradient(180deg, rgba(64,195,82,.08), transparent)`, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', textAlign: 'center' as const, cursor: 'pointer' },
  mi: { width: 42, height: 42, borderRadius: 11, background: V.greenFaint, display: 'flex', alignItems: 'center', justifyContent: 'center', color: V.green, marginBottom: 8 },
  miBlue: { width: 42, height: 42, borderRadius: 11, background: 'rgba(110,168,255,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: V.blue, marginBottom: 8 },
  modeH4: { fontSize: 14, fontWeight: 700 },
  modeMd: { fontSize: 10.5, color: V.sub, lineHeight: 1.45, margin: '6px 0 10px' },
  modeLi: { display: 'flex', alignItems: 'center', gap: 7, fontSize: 11, color: '#c6cdd4', width: '100%', marginTop: 6, textAlign: 'left' as const },
  radio: { width: 20, height: 20, borderRadius: '50%', border: '1.6px solid #3a4751', marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  radioOn: { width: 20, height: 20, borderRadius: '50%', border: `1.6px solid ${V.green}`, marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: '50%', background: V.green },
  risk: { display: 'flex', gap: 12, alignItems: 'flex-start', borderRadius: 13, padding: 13, border: `1px solid ${V.borderSoft}`, background: V.surface2, marginTop: 10, cursor: 'pointer' },
  riskSel: { display: 'flex', gap: 12, alignItems: 'flex-start', borderRadius: 13, padding: 13, border: `1px solid ${V.green}`, background: `linear-gradient(180deg, rgba(64,195,82,.07), transparent)`, marginTop: 10, cursor: 'pointer' },
  ri: { width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' },
  rt: { flex: 1 },
  rhd: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  rnm: { fontSize: 14, fontWeight: 700 },
  rd: { fontSize: 11, color: V.sub, lineHeight: 1.45, marginTop: 4 },
  check: { display: 'flex', gap: 11, alignItems: 'flex-start', padding: 12, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, marginTop: 10 },
  cb: { width: 20, height: 20, borderRadius: 6, border: '1.6px solid #3a4751', flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1, cursor: 'pointer' },
  cbOn: { width: 20, height: 20, borderRadius: 6, background: V.green, border: `1.6px solid ${V.green}`, flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1, cursor: 'pointer' },
  ct: { fontSize: 12, lineHeight: 1.5, color: '#c6cdd4' },
  warn: { display: 'flex', gap: 11, alignItems: 'flex-start', padding: '11px 0', borderBottom: `1px solid ${V.borderSoft}` },
  warnLast: { display: 'flex', gap: 11, alignItems: 'flex-start', padding: '11px 0' },
  wi: { color: V.amber, flex: '0 0 auto', marginTop: 1 },
  wt: { fontSize: 12.5, lineHeight: 1.5, color: '#c6cdd4' },
  vc: { width: 76, height: 76, borderRadius: '50%', border: `2.5px solid ${V.green}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '6px auto 0', boxShadow: `0 0 30px rgba(64,195,82,.25)` },
  pillOk: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, padding: '4px 9px', borderRadius: 7, background: V.greenFaint, color: V.green },
  pillNo: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, padding: '4px 9px', borderRadius: 7, background: 'rgba(240,90,90,.10)', color: V.red },
  nrow: { display: 'flex', gap: 12, alignItems: 'center', padding: '12px 13px', background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 12, marginTop: 10 },
  ni: { width: 34, height: 34, borderRadius: 9, background: V.greenFaint, display: 'flex', alignItems: 'center', justifyContent: 'center', color: V.green, flex: '0 0 auto' },
  nt: { flex: 1 },
  n1: { fontSize: 13, fontWeight: 600 },
  n2: { fontSize: 10.5, color: V.sub, marginTop: 2 },
  tg: { width: 38, height: 22, borderRadius: 12, background: V.green, position: 'relative' as const, flex: '0 0 auto' },
  tgDot: { position: 'absolute' as const, width: 16, height: 16, borderRadius: '50%', background: '#fff', top: 3, right: 3 },
  glyph: { width: 74, height: 74, borderRadius: 20, background: V.greenFaint, border: `1px solid ${V.greenLine}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: V.green, margin: '6px auto 0' },
  hero: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', marginTop: 10 },
  wm: { fontSize: 30, fontWeight: 900, letterSpacing: '0.14em', marginTop: 6, textAlign: 'center' as const },
  wmSmall: { display: 'block', fontSize: 8.5, letterSpacing: '0.34em', color: V.sub, fontWeight: 600, marginTop: 4, textAlign: 'center' as const },
  confetti: { display: 'flex', justifyContent: 'center', gap: 4, margin: '-6px 0 0' },
  confettiI: { width: 6, height: 6, borderRadius: 1, display: 'inline-block' },
}

/* ──────────────────────────  COMPONENT  ────────────────────────── */
export default function CopyTradeApp() {
  const [step, setStep] = useState(1)
  const [onboardingDone, setOnboardingDone] = useState(false)

  // Form states
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [check1, setCheck1] = useState(false)
  const [check2, setCheck2] = useState(false)
  const [selectedExchange, setSelectedExchange] = useState('hyperliquid')
  const [walletAddr, setWalletAddr] = useState('')
  const [agentKey, setAgentKey] = useState('')
  const [capitalOption, setCapitalOption] = useState('$2,000')
  const [positionOption, setPositionOption] = useState('5%')
  const [modeOption, setModeOption] = useState<'guided'|'autopilot'>('autopilot')
  const [riskOption, setRiskOption] = useState<'conservative'|'balanced'|'aggressive'>('balanced')

  // Build Your Pack states
  const [walletInput, setWalletInput] = useState('')
  const [packName, setPackName] = useState('My Pack #1')
  const [wallets, setWallets] = useState<Array<{
    address: string
    status: 'scanning' | 'approved' | 'watchlist' | 'rejected'
    stats: { wr: number; pf: number; trades: number; risk: string }
    reason?: string
  }>>([])

  const API = '/api/surge'
  const [token, setToken] = useState(localStorage.getItem('surge_token') || '')
  const [apiError, setApiError] = useState('')
  const [liveStats, setLiveStats] = useState<any>(null)
  const [liveTrades, setLiveTrades] = useState<any[]>([])

  const apiFetch = async (path: string, opts: any = {}) => {
    const headers: any = { 'Content-Type': 'application/json' }
    if (token) headers['Authorization'] = `Bearer ${token}`
    const res = await fetch(`${API}${path}`, { ...opts, headers })
    const data = await res.json()
    if (!res.ok) throw new Error(data.detail || 'API error')
    return data
  }

  const fetchStats = async () => {
    try { setLiveStats(await apiFetch('/trades/stats')) } catch {}
  }
  const fetchTrades = async () => {
    try {
      const d = await apiFetch('/trades/open')
      setLiveTrades(d.positions || d.trades || [])
    } catch {}
  }

  // Auto-login if token exists
  useEffect(() => {
    if (token) {
      setOnboardingDone(true)
      fetchStats()
      fetchTrades()
    }
  }, [])

  // Refresh data every 30 seconds when dashboard is showing
  useEffect(() => {
    if (!onboardingDone || !token) return
    const interval = setInterval(() => { fetchStats(); fetchTrades() }, 30000)
    return () => clearInterval(interval)
  }, [onboardingDone, token])

  const next = () => { if (step < 12) setStep(step + 1); else setOnboardingDone(true) }
  const back = () => { if (step > 1) setStep(step - 1) }

  /* ── Progress Bar ── */
  const ProgressBar = () => step > 1 ? (
    <div style={S.prog}><span style={{ ...S.progBar, width: `${Math.round(step / 10 * 100)}%` }} /></div>
  ) : null

  /* ── Nav Bar ── */
  const Nav = ({ title, showBack = true }: { title?: string; showBack?: boolean }) => (
    <div style={S.nav}>
      <button style={S.ib} onClick={showBack ? back : undefined}>
        {showBack && step > 1 ? <BackIcon /> : null}
      </button>
      <div style={S.navTitle}>{title || ''}</div>
      <div style={S.help}>?</div>
    </div>
  )

  /* ── Step Number ── */
  const StepNum = () => <div style={S.pn}>{step} / 10</div>

  /* ──────────────────────  STEP 1: Welcome  ────────────────────── */
  const Step1 = () => (
    <div style={S.pad}>
      <div style={{ height: 20 }} />
      <div style={{ display: 'flex', flexDirection: 'column' as const, alignItems: 'center', flex: 1 }}>
        <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: '0.25em', textAlign: 'center' as const, color: V.text }}>ATLAS</div>
        <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.35em', color: V.green, marginTop: 4, textAlign: 'center' as const }}>COPY TRADE INTELLIGENCE</div>

        <div style={{ margin: '36px 0 32px' }}>
          <svg width="280" height="220" viewBox="0 0 200 160" fill="none">
            <ellipse cx="100" cy="82" rx="70" ry="70" stroke="#1a3a28" strokeWidth="1.2"/>
            <ellipse cx="100" cy="82" rx="70" ry="26" stroke="#1f5a35" strokeWidth="1" opacity=".6"/>
            <ellipse cx="100" cy="82" rx="26" ry="70" stroke="#1f5a35" strokeWidth="1" opacity=".4"/>
            <circle cx="100" cy="82" r="70" fill="url(#gw)" opacity=".15"/>
            <g transform="translate(100 76)">
              <path d="M0-26c10 0 18 13 18 26 0 7-3 13-7 17l-11 6-11-6c-4-4-7-10-7-17 0-13 8-26 18-26z" fill="#132e1a" stroke="#40c352" strokeWidth="2"/>
              <circle cx="0" cy="-6" r="7" fill="#0a1f12" stroke="#40c352" strokeWidth="2"/>
              <circle cx="0" cy="-6" r="3" fill="#40c352" opacity=".3"/>
              <path d="M-18 20l7-8M18 20l-7-8" stroke="#40c352" strokeWidth="2" strokeLinecap="round"/>
              <path d="M0 24l0 8" stroke="#40c352" strokeWidth="1.5" strokeLinecap="round" opacity=".5"/>
            </g>
            <circle cx="48" cy="48" r="2" fill="#40c352" opacity=".8"/><circle cx="160" cy="100" r="2" fill="#40c352" opacity=".8"/><circle cx="140" cy="38" r="1.5" fill="#40c352" opacity=".5"/><circle cx="55" cy="120" r="1.5" fill="#40c352" opacity=".5"/>
            <defs><radialGradient id="gw"><stop offset="0" stopColor="#40c352"/><stop offset="1" stopColor="transparent"/></radialGradient></defs>
          </svg>
        </div>

        <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', textAlign: 'center' as const, margin: 0 }}>Welcome to Atlas</h2>
        <div style={{ color: V.sub, fontSize: 15, marginTop: 10, textAlign: 'center' as const }}>The smarter way to copy trade.</div>

        <div style={{ marginTop: 40, alignSelf: 'stretch', display: 'flex', flexDirection: 'column' as const, gap: 20, padding: '0 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ ...S.fi, width: 36, height: 36, borderRadius: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5L12 2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg></span>
            <div style={{ fontSize: 15, fontWeight: 600 }}>AI-powered trader intelligence</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ ...S.fi, width: 36, height: 36, borderRadius: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M3 13l4-4 4 4 7-7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Real-time risk management</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ ...S.fi, width: 36, height: 36, borderRadius: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg></span>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Built-in capital protection</div>
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 40 }} />

        <button style={{ ...S.btn, fontSize: 16, padding: 17, borderRadius: 14 }} onClick={next}>Start copy trading</button>
        <div style={{ ...S.csub, marginTop: 14, marginBottom: 10 }}>Already have an account? <span style={S.link}>Log in</span></div>
      </div>
    </div>
  )

  /* ──────────────────────  STEP 2: Create Account  ────────────────────── */
  const Step2 = () => (
    <div style={S.pad}>
      <Nav title="Create Account" />
      <div style={S.hw}><h2 style={S.hwH2}>Create your account</h2><div style={S.hwS}>Your account secures your settings and exchange keys. Atlas never holds your funds.</div></div>
      <div style={S.body}>
        <div onClick={next} style={{ ...S.ex, justifyContent: 'center', gap: 10, fontWeight: 600, fontSize: 13.5, padding: 15, cursor: 'pointer', background: 'linear-gradient(135deg, #1a2a3a, #0d1a2a)', border: '1px solid #3b82f6' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke="#3b82f6" strokeWidth="1.5"/><path d="M8 12h8M12 8v8" stroke="#3b82f6" strokeWidth="1.5" strokeLinecap="round"/></svg>
          Connect Wallet
        </div>
        <div style={{ ...S.ex, justifyContent: 'center', gap: 10, fontWeight: 600, fontSize: 13.5, padding: 13, cursor: 'pointer' }}>
          <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#fff" d="M17 1.5c.1 1-.3 2-.9 2.8-.7.8-1.7 1.4-2.7 1.3-.1-1 .4-2 1-2.7C15.1 2 16.1 1.6 17 1.5zm2.8 7c-.6.8-.9 1.7-.9 2.8 0 1.2.5 2.3 1.4 3-.3.9-.7 1.7-1.3 2.5-.8 1.1-1.6 2.2-2.9 2.2-1.2 0-1.6-.7-3-.7-1.3 0-1.8.7-3 .7-1.2 0-2.1-1.2-2.9-2.3C2 14.5 1 11 2.5 8.6c.7-1.2 2-2 3.4-2 1.2 0 2 .8 3 .8s1.6-.8 3-.8c1.2 0 2.3.5 3.1 1.5-.1.1-1.2.7-1.2 2.2z"/></svg>
          Continue with Apple
        </div>
        <div style={{ ...S.ex, justifyContent: 'center', gap: 10, fontWeight: 600, fontSize: 13.5, padding: 13, cursor: 'pointer' }}>
          <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 01-2.2 3.3v2.7h3.6c2.1-2 3.2-4.9 3.2-8z"/><path fill="#34A853" d="M12 23c2.9 0 5.4-1 7.2-2.6l-3.6-2.7c-1 .7-2.3 1.1-3.6 1.1-2.8 0-5.1-1.9-6-4.4H2.3v2.8A11 11 0 0012 23z"/><path fill="#FBBC05" d="M6 14.4a6.6 6.6 0 010-4.2V7.4H2.3a11 11 0 000 9.8L6 14.4z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .5 4.1 1.6l3.1-3.1A11 11 0 0012 1 11 11 0 002.3 7.4L6 10.2C6.9 7.7 9.2 5.4 12 5.4z"/></svg>
          Continue with Google
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: V.muted, fontSize: 11, margin: '16px 0' }}>
          <span style={{ flex: 1, height: 1, background: V.borderSoft }} />or use email<span style={{ flex: 1, height: 1, background: V.borderSoft }} />
        </div>
        <div style={S.lab}>EMAIL</div>
        <div style={S.fld}><input style={S.fldInput} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" /></div>
        <div style={S.lab}>PASSWORD</div>
        <div style={S.fld}>
          <input style={S.fldInput} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Create a password" />
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" stroke="#8b97a1" strokeWidth="1.5"/><circle cx="12" cy="12" r="2.5" stroke="#8b97a1" strokeWidth="1.5"/></svg>
        </div>
        <button style={S.btn} onClick={async () => {
          try {
            setApiError('')
            const data = await apiFetch('/auth/signup', {
              method: 'POST',
              body: JSON.stringify({ email, password })
            })
            setToken(data.token)
            localStorage.setItem('surge_token', data.token)
            next()
          } catch (e: any) {
            // If already exists, try login
            try {
              const data = await apiFetch('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
              })
              setToken(data.token)
              localStorage.setItem('surge_token', data.token)
              next()
            } catch (e2: any) {
              setApiError(e2.message)
            }
          }
        }}>Create account</button>
        {apiError && <div style={{color: V.red, fontSize: 12, marginTop: 8, textAlign: 'center'}}>{apiError}</div>}
        <div style={S.csub}>Already have an account? <span style={S.link}>Log in</span></div>
        <div style={S.sp} />
        <StepNum />
      </div>
    </div>
  )

  /* ──────────────────────  STEP 3: Risk Disclosure  ────────────────────── */
  const Step3 = () => (
    <div style={S.pad}>
      <Nav title="Before You Start" />
      <div style={S.hw}><h2 style={S.hwH2}>The risks of trading</h2><div style={S.hwS}>Read this before connecting. Trading perpetuals can lose money fast.</div></div>
      <div style={S.body}>
        <div style={{ ...S.panel, marginTop: 14 }}>
          <div style={S.warn}>
            <span style={S.wi}><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2L2 21h20L12 2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><path d="M12 9v5M12 17.5v.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></span>
            <div style={S.wt}><b style={{ color: V.text, fontWeight: 600 }}>You can lose money.</b> Leveraged perpetuals move against you faster than spot. Only allocate what you can afford to lose.</div>
          </div>
          <div style={S.warn}>
            <span style={S.wi}><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M3 17l6-6 4 4 8-8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
            <div style={S.wt}><b style={{ color: V.text, fontWeight: 600 }}>Past results don't predict the future.</b> A trader's history is not a guarantee of returns.</div>
          </div>
          <div style={S.warnLast}>
            <span style={S.wi}><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.6"/><path d="M12 8v4.5M12 16v.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></span>
            <div style={S.wt}><b style={{ color: V.text, fontWeight: 600 }}>Atlas isn't financial advice.</b> You set your allocation and risk, and can stop or close positions any time.</div>
          </div>
        </div>
        <div style={S.check} onClick={() => setCheck1(!check1)}>
          <div style={check1 ? S.cbOn : S.cb}>{check1 && <CheckSvg />}</div>
          <div style={S.ct}>I understand I can lose some or all of my allocated capital.</div>
        </div>
        <div style={S.check} onClick={() => setCheck2(!check2)}>
          <div style={check2 ? S.cbOn : S.cb}>{check2 && <CheckSvg />}</div>
          <div style={S.ct}>I agree to the <span style={S.link}>Terms of Service</span> and <span style={S.link}>Privacy Policy</span>.</div>
        </div>
        <button style={{ ...S.btn, opacity: check1 && check2 ? 1 : 0.5 }} onClick={() => { if (check1 && check2) next() }}>I understand, continue</button>
        <div style={S.sp} />
        <StepNum />
      </div>
    </div>
  )

  /* ──────────────────────  STEP 4: Connect Exchange  ────────────────────── */
  const Step4 = () => {
    const exchanges = [
      { id: 'hyperliquid', name: 'Hyperliquid', sub: 'Perpetuals', bg: '#0b2e24', color: '#3ee6b0', letter: 'H', badge: 'Recommended' },
      { id: 'bybit', name: 'Bybit', sub: 'Perpetuals & Spot', bg: '#2a2410', color: '#f7c948', letter: 'B' },
      { id: 'okx', name: 'OKX', sub: 'Perpetuals & Spot', bg: '#1a1a1a', color: '#fff', letter: 'O' },
      { id: 'bitget', name: 'Bitget', sub: 'Perpetuals & Spot', bg: '#06222b', color: '#2ad4e0', letter: 'B' },
      { id: 'binance', name: 'Binance', sub: 'Perpetuals & Spot', bg: '#2a2208', color: '#f0b90b', letter: 'B' },
    ]
    return (
      <div style={S.pad}>
        <Nav title="Connect Exchange" />
        <div style={S.hw}><h2 style={S.hwH2}>Connect your exchange</h2><div style={S.hwS}>Secure connection. Atlas only requests trade access -- never withdrawals.</div></div>
        <div style={S.body}>
          {exchanges.map(ex => (
            <div key={ex.id} style={selectedExchange === ex.id ? S.exSel : S.ex} onClick={() => { setSelectedExchange(ex.id); next() }}>
              <div style={{ ...S.exLogo, background: ex.bg, color: ex.color }}>{ex.letter}</div>
              <div style={S.exNm}>
                <div style={S.exA}>{ex.name}</div>
                <div style={S.exBsub}>{ex.sub}</div>
              </div>
              {ex.badge ? <span style={S.badge}>{ex.badge}</span> : <span style={{ color: V.muted }}><ChevRight /></span>}
            </div>
          ))}
          <div style={S.info}>
            <span style={S.infoIc}><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.6"/><path d="M8 10V7a4 4 0 018 0v3" stroke="currentColor" strokeWidth="1.6"/></svg></span>
            <div style={S.infoT}><b style={S.infoTb}>Trade access only.</b> No withdrawal permission is ever requested. You stay in control of your funds.</div>
          </div>
          <div style={S.sp} />
          <StepNum />
        </div>
      </div>
    )
  }

  /* ──────────────────────  STEP 5: Connect Hyperliquid  ────────────────────── */
  const Step5 = () => (
    <div style={S.pad}>
      <Nav title="Connect Wallet" />
      <div style={S.hw}>
        <h2 style={S.hwH2}>Connect Hyperliquid</h2>
        <div style={S.hwS}>Hyperliquid uses an <b style={{ color: '#dff5e3' }}>agent wallet</b>, not API keys. It can trade but can never withdraw.</div>
      </div>
      <div style={S.body}>
        <div style={{ marginTop: 4 }}><span style={S.chip}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>
          Hyperliquid &middot; Perpetuals
        </span></div>
        <div style={S.lab}>MAIN WALLET ADDRESS <span style={S.labM}>(API key)</span></div>
        <div style={S.fld}>
          <input style={S.fldInput} value={walletAddr} onChange={e => setWalletAddr(e.target.value)} placeholder="0x..." />
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><rect x="9" y="3" width="12" height="14" rx="2" stroke="#8b97a1" strokeWidth="1.5"/><path d="M5 7v12a2 2 0 002 2h10" stroke="#8b97a1" strokeWidth="1.5"/></svg>
        </div>
        <div style={S.lab}>AGENT PRIVATE KEY <span style={S.labM}>(API secret)</span></div>
        <div style={S.fld}>
          <input style={S.fldInput} type="password" value={agentKey} onChange={e => setAgentKey(e.target.value)} placeholder="Enter agent key" />
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" stroke="#8b97a1" strokeWidth="1.5"/><circle cx="12" cy="12" r="2.5" stroke="#8b97a1" strokeWidth="1.5"/></svg>
        </div>
        <div style={S.info}>
          <span style={S.infoIc}><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
          <div style={S.infoT}><b style={S.infoTb}>Withdrawals are impossible.</b> Agent wallets can only place and cancel orders.</div>
        </div>
        <button style={S.btn} onClick={async () => {
          try {
            setApiError('')
            await apiFetch('/exchange/connect', {
              method: 'POST',
              body: JSON.stringify({ exchange: selectedExchange, api_key: walletAddr, api_secret: agentKey || 'none' })
            })
            next()
          } catch (e: any) {
            setApiError(e.message)
          }
        }}>Connect</button>
        {apiError && <div style={{color: V.red, fontSize: 12, marginTop: 8, textAlign: 'center'}}>{apiError}</div>}
        <div style={S.csub}><span style={S.link}>How to generate an agent wallet</span></div>
        <div style={S.sp} />
        <StepNum />
      </div>
    </div>
  )

  /* ──────────────────────  STEP 6: Connection Verified  ────────────────────── */
  const Step6 = () => (
    <div style={S.pad}>
      <Nav title="Connection Verified" showBack={false} />
      <div style={{ ...S.body, marginTop: 22 }}>
        <div style={S.vc}>
          <svg width="38" height="38" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#40c352" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <div style={{ ...S.hw, marginTop: 16 }}>
          <h2 style={S.hwH2}>Connected to Hyperliquid</h2>
          <div style={S.hwS}>We checked the connection and the permissions on your agent wallet.</div>
        </div>
        <div style={S.panel}>
          <div style={S.row}><span style={S.rowK}>Account</span><span style={S.rowV}>0x7a3F...b91C</span></div>
          <div style={S.row}><span style={S.rowK}>Detected balance</span><span style={S.rowVg}>$10,000.00</span></div>
          <div style={S.row}><span style={S.rowK}>Place & cancel orders</span><span style={S.pillOk}><CheckSvg size={11} stroke={V.green} />Allowed</span></div>
          <div style={S.rowLast}><span style={S.rowK}>Withdraw funds</span><span style={S.pillNo}><svg width="11" height="11" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke={V.red} strokeWidth="3" fill="none" strokeLinecap="round"/></svg>Blocked</span></div>
        </div>
        <button style={S.btn} onClick={next}>Continue</button>
        <div style={S.csub}><span style={S.link}>Use a different wallet</span></div>
        <div style={S.sp} />
        <StepNum />
      </div>
    </div>
  )

  /* ──────────────────────  STEP 7: Capital Allocation  ────────────────────── */
  const Step7 = () => {
    const options = ['$100', '$500', '$1,000', '$2,000', '$5,000', 'Custom']
    return (
      <div style={S.pad}>
        <Nav title="Capital Allocation" />
        <div style={S.hw}><h2 style={S.hwH2}>How much should Atlas use?</h2><div style={S.hwS}>This is the amount Atlas will trade with. The rest stays untouched.</div></div>
        <div style={S.body}>
          <div style={S.optGrid}>
            {options.map(o => (
              <div key={o} style={capitalOption === o ? S.optSel : (o === 'Custom' ? S.optPlain : S.opt)} onClick={() => setCapitalOption(o)}>{o}</div>
            ))}
          </div>
          <div style={S.panel}>
            <div style={S.row}><span style={S.rowK}>Account balance</span><span style={S.rowV}>$10,000.00</span></div>
            <div style={S.row}><span style={S.rowK}>Atlas allocation</span><span style={S.rowVg}>$0.00</span></div>
            <div style={S.rowLast}><span style={S.rowK}>Available balance</span><span style={S.rowV}>$8,000.00</span></div>
          </div>
          <button style={S.btn} onClick={async () => {
            const cap = parseFloat(capitalOption.replace(/[$,]/g, '')) || 500
            try {
              await apiFetch('/user/settings', {
                method: 'POST',
                body: JSON.stringify({ capital: cap, max_leverage: 10, mode: modeOption })
              })
            } catch {}
            next()
          }}>Continue</button>
          <div style={S.sp} />
          <StepNum />
        </div>
      </div>
    )
  }

  /* ──────────────────────  STEP 8: Position Size  ────────────────────── */
  const Step8 = () => {
    const options = ['0.5%', '1%', '2%', '5%', '10%', 'Custom']
    return (
      <div style={S.pad}>
        <Nav title="Position Size" />
        <div style={S.hw}><h2 style={S.hwH2}>Set your risk per trade</h2><div style={S.hwS}>The most Atlas can put into any single trade.</div></div>
        <div style={S.body}>
          <div style={S.optGrid}>
            {options.map(o => (
              <div key={o} style={positionOption === o ? S.optSel : (o === 'Custom' ? S.optPlain : S.opt)} onClick={() => setPositionOption(o)}>{o}</div>
            ))}
          </div>
          <div style={S.panel}>
            <div style={S.row}><span style={S.rowK}>Account balance</span><span style={S.rowV}>$10,000.00</span></div>
            <div style={S.row}><span style={S.rowK}>Atlas allocation</span><span style={S.rowVg}>$0.00</span></div>
            
          </div>
          <div style={S.info}>
            <span style={S.infoIc}><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg></span>
            <div style={S.infoT}><b style={S.infoTb}>Smart sizing.</b> Atlas automatically sizes each trade based on your capital and market conditions.</div>
          </div>
          <button style={S.btn} onClick={next}>Continue</button>
          <div style={S.sp} />
          <StepNum />
        </div>
      </div>
    )
  }

  /* ──────────────────────  STEP 9: Choose Mode  ────────────────────── */
  const Step9 = () => {
    const CheckLi = ({ color = V.green, text }: { color?: string; text: string }) => (
      <div style={S.modeLi}>
        <svg width="13" height="13" viewBox="0 0 24 24" style={{ flex: '0 0 auto', color }}><path d="M5 12l4 4L19 6" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
        {text}
      </div>
    )
    return (
      <div style={S.pad}>
        <Nav title="Choose Mode" />
        <div style={S.hw}><h2 style={S.hwH2}>Choose your mode</h2><div style={S.hwS}>How hands-on do you want to be?</div></div>
        <div style={S.body}>
          <div style={S.modes}>
            <div style={modeOption === 'guided' ? S.modeSel : S.mode} onClick={() => setModeOption('guided')}>
              <div style={S.mi}><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.6"/><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></div>
              <h4 style={S.modeH4}>Guided</h4>
              <div style={S.modeMd}>Atlas finds entries. You decide when to exit.</div>
              <CheckLi text="You control exits" />
              <CheckLi text="Real-time alerts" />
              <CheckLi text="More flexibility" />
              <div style={modeOption === 'guided' ? S.radioOn : S.radio}>{modeOption === 'guided' && <div style={S.radioDot} />}</div>
            </div>
            <div style={modeOption === 'autopilot' ? S.modeSelBlue : S.mode} onClick={() => setModeOption('autopilot')}>
              <div style={S.miBlue}><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="5" y="8" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.6"/><path d="M12 8V4M9 4h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/><circle cx="9.5" cy="13" r="1.2" fill="currentColor"/><circle cx="14.5" cy="13" r="1.2" fill="currentColor"/></svg></div>
              <h4 style={S.modeH4}>Autopilot</h4>
              <div style={S.modeMd}>Atlas enters, manages, and exits for you.</div>
              <CheckLi color={V.blue} text="Full automation" />
              <CheckLi color={V.blue} text="Manages exits" />
              <CheckLi color={V.blue} text="Hands-off trading" />
              <div style={modeOption === 'autopilot' ? S.radioOn : S.radio}>{modeOption === 'autopilot' && <div style={S.radioDot} />}</div>
            </div>
          </div>
          <button style={S.btn} onClick={next}>Continue</button>
          <div style={S.sp} />
          <StepNum />
        </div>
      </div>
    )
  }

  /* ──────────────────────  STEP 10: Notifications  ────────────────────── */
  const Step10 = () => (
    <div style={S.pad}>
      <Nav title="Notifications" />
      <div style={{ ...S.body, marginTop: 12 }}>
        <div style={S.glyph}>
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><path d="M13.7 21a2 2 0 01-3.4 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
        </div>
        <div style={{ ...S.hw, marginTop: 14 }}><h2 style={S.hwH2}>Stay in the loop</h2><div style={S.hwS}>Atlas alerts you whenever it acts on your account. You can change these any time.</div></div>
        <div style={S.nrow}>
          <div style={S.ni}><svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M3 12h4l2-5 4 10 2-5h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
          <div style={S.nt}><div style={S.n1}>Trades opened & closed</div><div style={S.n2}>When Atlas enters or exits a position</div></div>
          <div style={S.tg}><div style={S.tgDot} /></div>
        </div>
        <div style={S.nrow}>
          <div style={S.ni}><svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M12 2L2 21h20L12 2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><path d="M12 9v5M12 17.5v.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></div>
          <div style={S.nt}><div style={S.n1}>Stops & exit alerts</div><div style={S.n2}>Time-sensitive -- act before the move</div></div>
          <div style={S.tg}><div style={S.tgDot} /></div>
        </div>
        <div style={S.nrow}>
          <div style={S.ni}><svg width="17" height="17" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6"/><path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
          <div style={S.nt}><div style={S.n1}>Session ended</div><div style={S.n2}>When a pack finishes or renews</div></div>
          <div style={S.tg}><div style={S.tgDot} /></div>
        </div>
        <button style={S.btn} onClick={next}>Enable notifications</button>
        <div style={S.csub}><span style={S.link} onClick={next}>Maybe later</span></div>
        <div style={S.sp} />
        <StepNum />
      </div>
    </div>
  )

  /* ──────────────────────  STEP 11: Risk Level  ────────────────────── */
  const Step11 = () => {
    const riskCards: { id: 'conservative'|'balanced'|'aggressive'; name: string; badgeStyle: React.CSSProperties; badgeText: string; desc: string; riStyle: React.CSSProperties; icon: React.ReactNode }[] = [
      { id: 'conservative', name: 'Conservative', badgeStyle: S.badge, badgeText: 'Beginners',
        desc: 'Elite traders, major assets, tight risk. Lower risk, steadier growth.',
        riStyle: { ...S.ri, background: V.greenFaint, color: V.green },
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg> },
      { id: 'balanced', name: 'Balanced', badgeStyle: S.badgePop, badgeText: 'Most popular',
        desc: 'A mix of elite and trusted traders. Balanced risk and growth.',
        riStyle: { ...S.ri, background: 'rgba(110,168,255,.12)', color: V.blue },
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3v18M5 7h14M7 7l-3 6h6L7 7zM17 7l-3 6h6l-3-6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg> },
      { id: 'aggressive', name: 'Aggressive', badgeStyle: S.badgeExp, badgeText: 'Experienced',
        desc: 'More traders, more assets, higher potential returns.',
        riStyle: { ...S.ri, background: 'rgba(240,178,50,.12)', color: V.amber },
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 19c0-6 3-13 7-16 4 3 7 10 7 16-2-1-4-1.5-7-1.5S7 18 5 19z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><circle cx="12" cy="9" r="2" stroke="currentColor" strokeWidth="1.5"/></svg> },
    ]
    return (
      <div style={S.pad}>
        <Nav title="Risk Level" />
        <div style={S.hw}><h2 style={S.hwH2}>Choose your risk level</h2><div style={S.hwS}>Atlas tunes trader selection and risk management to match.</div></div>
        <div style={S.body}>
          {riskCards.map(r => (
            <div key={r.id} style={riskOption === r.id ? S.riskSel : S.risk} onClick={() => setRiskOption(r.id)}>
              <div style={r.riStyle}>{r.icon}</div>
              <div style={S.rt}>
                <div style={S.rhd}><span style={S.rnm}>{r.name}</span><span style={r.badgeStyle}>{r.badgeText}</span></div>
                <div style={S.rd}>{r.desc}</div>
              </div>
            </div>
          ))}
          <button style={S.btn} onClick={next}>Continue</button>
          <div style={S.sp} />
          <StepNum />
        </div>
      </div>
    )
  }

  /* ──────────────────────  STEP 12: All Set  ────────────────────── */
  const Step12 = () => (
    <div style={S.pad}>
      <Nav title="You're All Set" showBack={false} />
      <div style={{ ...S.body, marginTop: 18 }}>
        <div style={S.confetti}>
          <i style={{ ...S.confettiI, background: V.blue }} />
          <i style={{ ...S.confettiI, background: V.amber }} />
          <i style={{ ...S.confettiI, background: V.green }} />
          <i style={{ ...S.confettiI, background: V.red }} />
          <i style={{ ...S.confettiI, background: '#a472ff' }} />
        </div>
        <div style={S.vc}>
          <svg width="38" height="38" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#40c352" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <div style={{ ...S.hw, marginTop: 16 }}>
          <h2 style={S.hwH2}>You're ready to trade</h2>
          <div style={S.hwS}>Atlas is connected and ready to trade on your behalf.</div>
        </div>
        <div style={S.panel}>
          <div style={S.row}><span style={S.rowK}>Exchange</span><span style={S.rowV}>Hyperliquid</span></div>
          <div style={S.row}><span style={S.rowK}>Allocation</span><span style={S.rowVg}>$0.00</span></div>
          <div style={S.row}><span style={S.rowK}>Mode</span><span style={S.rowVb}>Autopilot</span></div>
          <div style={S.rowLast}><span style={S.rowK}>Notifications</span><span style={S.rowVg}>On</span></div>
        </div>
        <button style={S.btn} onClick={() => setOnboardingDone(true)}>Start Trading</button>
        <div style={S.csub}><span style={S.link} onClick={() => setOnboardingDone(true)}>Set up later</span></div>
        <div style={S.sp} />
        <StepNum />
      </div>
    </div>
  )

  /* ──────────────────────  DASHBOARD (Post-onboarding)  ────────────────────── */
  const [dashboardTab, setDashboardTab] = useState<'portfolio'|'packs'|'trades'|'train'|'settings'>('portfolio')
  const [tradingActive, setTradingActive] = useState(true)
  const [settingsMode, setSettingsMode] = useState(modeOption)
  const [settingsNotifs, setSettingsNotifs] = useState(true)

  /* ── Tab Icons ── */
  const TabIcon = ({ tab, label, icon }: { tab: typeof dashboardTab; label: string; icon: React.ReactNode }) => (
    <button onClick={() => setDashboardTab(tab)} style={{ flex: 1, background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '10px 0 8px', cursor: 'pointer', color: dashboardTab === tab ? V.green : V.muted, transition: 'color .15s' }}>
      {icon}
      <span style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: '0.02em' }}>{label}</span>
    </button>
  )

  /* ── Tab Bar ── */
  const BottomTabs = () => (
    <div style={{ display: 'flex', borderTop: `1px solid ${V.border}`, background: V.surface2, flexShrink: 0 }}>
      <TabIcon tab="portfolio" label="Portfolio" icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M3 13l4-4 4 4 7-7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><path d="M18 6h3v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>} />
      <TabIcon tab="packs" label="Packs" icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6"/></svg>} />
      <TabIcon tab="trades" label="Trades" icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>} />
      <TabIcon tab="train" label="Train" icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 2a7 7 0 017 7c0 2.5-1.3 4.7-3.2 6-.5.3-.8 1-.8 1.5V18H9v-1.5c0-.6-.3-1.2-.8-1.5A7 7 0 0112 2z" stroke="currentColor" strokeWidth="1.5"/><path d="M9 21h6M10 18v1.5a1.5 1.5 0 001.5 1.5h1a1.5 1.5 0 001.5-1.5V18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>} />
      <TabIcon tab="settings" label="Settings" icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6"/><path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>} />
    </div>
  )

  /* ── TAB 1: Portfolio ── */
  const PortfolioTab = () => (
    <div style={{ ...S.pad, paddingBottom: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '16px 0 4px' }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>Portfolio</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ ...S.badge, fontSize: 9 }}>{riskOption.toUpperCase()}</span>
        </div>
      </div>
      <div style={{ ...S.body, marginTop: 8 }}>
        {/* Portfolio card */}
        <div style={{ ...S.panel, padding: '20px 14px', marginTop: 0 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: V.sub, fontSize: 12, marginBottom: 4 }}>Portfolio Value</div>
            <div style={{ fontSize: 34, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{liveStats ? `$${(liveStats.total_pnl * 10).toFixed(2)}` : '$0.00'}</div>
            <div style={{ color: V.green, fontSize: 16, fontWeight: 600, marginTop: 6 }}>{liveStats ? `${liveStats.total_pnl >= 0 ? '+' : ''}${liveStats.total_pnl.toFixed(2)}%` : '0%'}</div>
            <div style={{ color: V.sub, fontSize: 11, marginTop: 2 }}>Today's P&L</div>
          </div>
        </div>

        {/* Start/Pause Button */}
        <button onClick={() => setTradingActive(!tradingActive)} style={{ ...S.btn, marginTop: 12, background: tradingActive ? `linear-gradient(180deg, ${V.red}, #c04040)` : `linear-gradient(180deg, ${V.greenBright}, ${V.greenDeep})`, color: tradingActive ? '#fff' : '#06210f' }}>
          {tradingActive ? 'Pause Trading' : 'Start Trading'}
        </button>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 9, marginTop: 14 }}>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: '12px 8px', textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{liveTrades.length}</div>
            <div style={{ color: V.muted, fontSize: 10, marginTop: 2 }}>Active Trades</div>
          </div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: '12px 8px', textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: V.green, fontFamily: "'JetBrains Mono', monospace" }}>{liveStats ? `${liveStats.win_rate_pct.toFixed(0)}%` : '0%'}</div>
            <div style={{ color: V.muted, fontSize: 10, marginTop: 2 }}>Win Rate</div>
          </div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: '12px 8px', textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: V.green, fontFamily: "'JetBrains Mono', monospace" }}>{liveStats ? liveStats.total_closed : 0}</div>
            <div style={{ color: V.muted, fontSize: 10, marginTop: 2 }}>Total Trades</div>
          </div>
        </div>

        {/* Quick Summary */}
        <div style={S.panel}>
          <div style={S.row}><span style={S.rowK}>Total Profit</span><span style={S.rowVg}>{liveStats ? `$${liveStats.total_pnl.toFixed(2)}` : '$0.00'}</span></div>
          <div style={S.row}><span style={S.rowK}>Allocation</span><span style={S.rowV}>$0.00</span></div>
          <div style={S.row}><span style={S.rowK}>Exchange</span><span style={S.rowV}>Hyperliquid</span></div>
          <div style={S.row}><span style={S.rowK}>Mode</span><span style={S.rowVb}>{modeOption === 'autopilot' ? 'Autopilot' : 'Guided'}</span></div>
          <div style={S.rowLast}><span style={S.rowK}>Status</span><span style={tradingActive ? S.pillOk : S.pillNo}>{tradingActive ? <><CheckSvg size={11} stroke={V.green} />Active</> : <>Paused</>}</span></div>
        </div>
      </div>
    </div>
  )

  /* ── TAB 2: Trader Packs ── */
  const addWallet = useCallback(() => {
    const addr = walletInput.trim()
    if (!addr || wallets.length >= 30) return
    // Avoid duplicates
    if (wallets.some(w => w.address === addr)) { setWalletInput(''); return }
    const newWallet = { address: addr, status: 'scanning' as const, stats: { wr: 0, pf: 0, trades: 0, risk: '' } }
    setWallets(prev => [...prev, newWallet])
    setWalletInput('')
    // Simulate scanning
    setTimeout(() => {
      const roll = Math.random()
      setWallets(prev => prev.map(w => {
        if (w.address !== addr || w.status !== 'scanning') return w
        if (roll < 0.60) {
          // Approved
          return { ...w, status: 'approved' as const, stats: { wr: Math.round(55 + Math.random() * 20), pf: +(1.2 + Math.random() * 1.8).toFixed(1), trades: Math.round(80 + Math.random() * 420), risk: ['Low', 'Medium'][Math.floor(Math.random() * 2)] } }
        } else if (roll < 0.85) {
          // Watchlist
          return { ...w, status: 'watchlist' as const, stats: { wr: Math.round(40 + Math.random() * 15), pf: +(0.8 + Math.random() * 0.4).toFixed(1), trades: Math.round(30 + Math.random() * 150), risk: 'Medium' } }
        } else {
          // Rejected
          const reasons = ['Suspicious win rate', 'High drawdown', 'Not enough trades']
          return { ...w, status: 'rejected' as const, stats: { wr: 0, pf: 0, trades: 0, risk: '' }, reason: reasons[Math.floor(Math.random() * reasons.length)] }
        }
      }))
    }, 2000)
  }, [walletInput, wallets])

  const removeWallet = useCallback((addr: string) => {
    setWallets(prev => prev.filter(w => w.address !== addr))
  }, [])

  const truncAddr = (addr: string) => {
    if (addr.length <= 14) return addr
    return addr.slice(0, 6) + '...' + addr.slice(-4)
  }

  const PacksTab = () => {
    const packs = [
      
    ]

    const approvedWallets = wallets.filter(w => w.status === 'approved' || w.status === 'watchlist')
    const avgWr = approvedWallets.length > 0 ? Math.round(approvedWallets.reduce((s, w) => s + w.stats.wr, 0) / approvedWallets.length) : 0
    const avgPf = approvedWallets.length > 0 ? +(approvedWallets.reduce((s, w) => s + w.stats.pf, 0) / approvedWallets.length).toFixed(1) : 0
    const packRisk = avgWr >= 60 ? 'Low' : avgWr >= 50 ? 'Medium' : 'High'

    const supportedSources = [
      { name: 'Hyperliquid', label: 'wallet address' },
      { name: 'OKX', label: 'profile link' },
      { name: 'Bitget', label: 'trader URL' },
      { name: 'Bybit', label: 'profile' },
      { name: 'Binance', label: 'leaderboard link' },
    ]

    return (
      <div style={{ ...S.pad, paddingBottom: 0 }}>
        <div style={{ fontSize: 18, fontWeight: 700, margin: '16px 0 4px' }}>Build Pack</div>
        <div style={{ ...S.body, marginTop: 0 }}>

          {/* ═══════════ BUILD YOUR PACK ═══════════ */}
          <div style={{ background: `linear-gradient(180deg, rgba(64,195,82,0.08) 0%, ${V.surface2} 100%)`, border: `1.5px solid ${V.greenLine}`, borderRadius: 16, padding: '18px 14px', marginBottom: 18 }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: V.greenFaint, border: `1px solid ${V.greenLine}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke={V.green} strokeWidth="2.2" strokeLinecap="round"/></svg>
              </div>
              <div>
                <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.02em' }}>Build Your Pack</div>
                <div style={{ color: V.sub, fontSize: 11.5, marginTop: 1 }}>Add your own traders. Atlas scores them.</div>
              </div>
            </div>

            {/* Wallet Input */}
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <div style={{ flex: 1, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 10, padding: '0 12px', display: 'flex', alignItems: 'center' }}>
                <input
                  style={{ ...S.fldInput, fontSize: 12.5, padding: '11px 0', fontFamily: "'JetBrains Mono', monospace" }}
                  value={walletInput}
                  onChange={e => setWalletInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') addWallet() }}
                  placeholder="Paste wallet address or profile URL"
                />
              </div>
              <button
                onClick={addWallet}
                style={{ background: `linear-gradient(180deg, ${V.greenBright}, ${V.greenDeep})`, border: 'none', borderRadius: 10, padding: '0 16px', color: '#06210f', fontSize: 13, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: '0 3px 10px rgba(46,168,76,.2)' }}
              >Add</button>
            </div>
            <div style={{ color: V.muted, fontSize: 10.5, marginTop: 6, display: 'flex', justifyContent: 'space-between' }}>
              <span>Add up to 30 traders per pack</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", color: wallets.length >= 30 ? V.red : V.sub }}>{wallets.length}/30 traders added</span>
            </div>

            {/* Wallets List */}
            {wallets.length > 0 && (
              <div style={{ marginTop: 12 }}>
                {wallets.map((w, i) => (
                  <div key={w.address} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, marginTop: i === 0 ? 0 : 6 }}>
                    {/* Address & status */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", color: V.text }}>{truncAddr(w.address)}</span>
                        {w.status === 'scanning' && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: 'rgba(240,178,50,.12)', color: V.amber }}>Scanning...</span>
                        )}
                        {w.status === 'approved' && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: V.greenFaint, color: V.green }}>Approved</span>
                        )}
                        {w.status === 'watchlist' && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: 'rgba(240,178,50,.12)', color: V.amber }}>Watchlist</span>
                        )}
                        {w.status === 'rejected' && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: 'rgba(240,106,106,.12)', color: V.red }}>Rejected</span>
                        )}
                      </div>
                      {/* Stats row */}
                      {w.status === 'scanning' && (
                        <div style={{ color: V.muted, fontSize: 10, fontStyle: 'italic' }}>Analyzing trading history...</div>
                      )}
                      {(w.status === 'approved' || w.status === 'watchlist') && (
                        <div style={{ display: 'flex', gap: 12, fontSize: 10, color: V.sub }}>
                          <span>WR <b style={{ color: w.status === 'approved' ? V.green : V.amber, fontFamily: "'JetBrains Mono', monospace" }}>{w.stats.wr}%</b></span>
                          <span>PF <b style={{ color: V.text, fontFamily: "'JetBrains Mono', monospace" }}>{w.stats.pf}</b></span>
                          <span>Trades <b style={{ color: V.text, fontFamily: "'JetBrains Mono', monospace" }}>{w.stats.trades}</b></span>
                          <span>Risk <b style={{ color: V.text }}>{w.stats.risk}</b></span>
                        </div>
                      )}
                      {w.status === 'rejected' && w.reason && (
                        <div style={{ color: V.red, fontSize: 10 }}>{w.reason}</div>
                      )}
                    </div>
                    {/* Remove button */}
                    <button
                      onClick={() => removeWallet(w.address)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: V.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Pack Summary — shows after 2+ traders */}
            {approvedWallets.length >= 2 && (
              <div style={{ marginTop: 14, background: V.surface2, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: '14px' }}>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 4 }}>PACK NAME</div>
                  <div style={{ background: V.bg, border: `1px solid ${V.borderSoft}`, borderRadius: 8, padding: '0 10px' }}>
                    <input
                      style={{ ...S.fldInput, fontSize: 13, fontWeight: 600, padding: '9px 0' }}
                      value={packName}
                      onChange={e => setPackName(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: V.green, fontFamily: "'JetBrains Mono', monospace" }}>{avgWr}%</div>
                    <div style={{ color: V.muted, fontSize: 9 }}>Avg WR</div>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{avgPf}</div>
                    <div style={{ color: V.muted, fontSize: 9 }}>Avg PF</div>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{approvedWallets.length}</div>
                    <div style={{ color: V.muted, fontSize: 9 }}>Traders</div>
                  </div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: packRisk === 'Low' ? V.green : packRisk === 'Medium' ? V.blue : V.amber }}>{packRisk}</div>
                    <div style={{ color: V.muted, fontSize: 9 }}>Risk</div>
                  </div>
                </div>
                <button style={{ ...S.btn, marginTop: 0, padding: 13, fontSize: 14 }}>Activate Pack</button>
              </div>
            )}

            {/* Supported Sources */}
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${V.borderSoft}` }}>
              <div style={{ color: V.muted, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 8 }}>SUPPORTED SOURCES</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {supportedSources.map(s => (
                  <span key={s.name} style={{ fontSize: 10, fontWeight: 600, padding: '4px 8px', borderRadius: 6, background: V.surface2, border: `1px solid ${V.borderSoft}`, color: V.sub }}>
                    {s.name} <span style={{ color: V.muted, fontWeight: 400 }}>{s.label}</span>
                  </span>
                ))}
              </div>
              <div style={{ color: V.muted, fontSize: 10, marginTop: 6, fontStyle: 'italic' }}>Any exchange. Any wallet.</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ── TAB 3: Active Trades ── */
  const TradesTab = () => {
    return (
      <div style={{ ...S.pad, paddingBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '16px 0 4px' }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Active Trades</div>
          <span style={S.badge}>{liveTrades.length} Open</span>
        </div>
        <div style={{ ...S.body, marginTop: 8 }}>
          {liveTrades.map((t, i) => {
            const direction = (t.side || t.direction || 'LONG').toUpperCase()
            const coin = t.coin || t.symbol || t.asset || 'N/A'
            const entryPrice = t.entry_price != null ? `$${Number(t.entry_price).toFixed(2)}` : (t.entry || '--')
            const pnlVal = t.unrealized_pnl != null ? t.unrealized_pnl : (t.pnl || 0)
            const pnlNum = typeof pnlVal === 'number' ? pnlVal : parseFloat(pnlVal) || 0
            const pnlStr = `${pnlNum >= 0 ? '+' : ''}$${Math.abs(pnlNum).toFixed(2)}`
            const stopVal = t.stop_loss != null ? `$${Number(t.stop_loss).toFixed(2)}` : (t.stop || '--')
            return (
              <div key={i} style={{ ...S.panel, padding: '14px', marginTop: i === 0 ? 0 : 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 16, fontWeight: 800 }}>{coin}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 700, color: direction === 'LONG' ? V.green : V.red, padding: '3px 7px', borderRadius: 6, background: direction === 'LONG' ? V.greenFaint : 'rgba(240,106,106,.12)' }}>
                      {direction === 'LONG' ? '\u2191' : '\u2193'} {direction}
                    </span>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '4px 9px', borderRadius: 7, background: 'rgba(64,195,82,.12)', color: V.green }}>OPEN</span>
                </div>
                <div style={{ display: 'flex', gap: 16, marginBottom: 10 }}>
                  <div><div style={{ fontSize: 12, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>{entryPrice}</div><div style={{ color: V.muted, fontSize: 9.5 }}>Entry</div></div>
                  <div><div style={{ fontSize: 12, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", color: pnlNum >= 0 ? V.green : V.red }}>{pnlStr}</div><div style={{ color: V.muted, fontSize: 9.5 }}>P&L</div></div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ color: V.sub, fontSize: 11 }}>Stop: <span style={{ fontFamily: "'JetBrains Mono', monospace", color: V.red, fontWeight: 500 }}>{stopVal}</span></div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button style={{ flex: 1, background: 'rgba(240,106,106,.12)', border: `1px solid rgba(240,106,106,.3)`, borderRadius: 9, padding: '9px 0', color: V.red, fontSize: 12, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' }}>Close</button>
                  <button style={{ flex: 1, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 9, padding: '9px 0', color: V.sub, fontSize: 12, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' }}>Reduce 50%</button>
                </div>
              </div>
            )
          })}

          {liveTrades.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: V.muted }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>No active trades</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>Atlas will open positions when opportunities match your risk profile.</div>
            </div>
          )}
        </div>
      </div>
    )
  }

  /* ── TAB 4: Training Tracker ── */
  // Training state
  const [selectedChain, setSelectedChain] = useState('BTC')
  const [selectedTrack, setSelectedTrack] = useState<number | null>(null)
  const [selectedSession, setSelectedSession] = useState<number | null>(null)
  const [lessonStarted, setLessonStarted] = useState(false)
  const [lessonStep, setLessonStep] = useState(0)
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null)
  const [quizCorrect, setQuizCorrect] = useState<boolean | null>(null)
  const [practiceIndex, setPracticeIndex] = useState(0)
  const [practiceScore, setPracticeScore] = useState(0)
  const [lessonComplete, setLessonComplete] = useState(false)
  const [dailyMinutes, setDailyMinutes] = useState(45)
  const [streakDays] = useState(3)
  const [trainerLevel] = useState(1)
  const [trainerXp] = useState(125)

  const TRACK_DATA = [
    { name: 'Chart Reading', totalSessions: 6, sessions: [
      { name: 'Candlestick Basics', status: 'complete' as const, timeSpent: 1.8 },
      { name: 'Support & Resistance', status: 'in-progress' as const, timeSpent: 0.5, timeTotal: 2 },
      { name: 'Trend Identification', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Moving Averages', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Pattern Recognition', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Putting It All Together', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
    ]},
    { name: 'Dip Analysis', totalSessions: 8, sessions: [
      { name: 'Dip vs Crash', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Historical Dips 2023-24', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Historical Dips 2025-26', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Recovery Patterns', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'False Dips', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Dip Buying Strategy', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Risk on Dip Entries', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Dip Case Studies', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
    ]},
    { name: 'Volume Analysis', totalSessions: 4, sessions: [
      { name: 'Volume Basics', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Volume & Price Action', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Volume Profiles', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Volume Divergence', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
    ]},
    { name: 'Funding & OI', totalSessions: 4, sessions: [
      { name: 'Funding Rate Basics', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'OI Interpretation', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Funding + OI Combos', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Trading with Funding', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
    ]},
    { name: 'Liquidation Patterns', totalSessions: 4, sessions: [
      { name: 'Liquidation Basics', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Liquidation Cascades', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Liquidation Heatmaps', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Trading Liquidation Zones', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
    ]},
    { name: 'Regime Analysis', totalSessions: 4, sessions: [
      { name: 'Market Regimes 101', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Identifying Bull/Bear', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Chop Detection', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
      { name: 'Regime-Based Strategy', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
    ]},
    { name: 'Correlation Study', totalSessions: 3, sessions: [
      { name: 'Crypto Correlations', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Cross-Asset Signals', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Correlation Breakdown', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
    ]},
    { name: 'Trader Behavior', totalSessions: 3, sessions: [
      { name: 'Psychology Basics', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Bias Recognition', status: 'locked' as const, timeSpent: 0, timeTotal: 2 },
      { name: 'Discipline Framework', status: 'locked' as const, timeSpent: 0, timeTotal: 1.5 },
    ]},
  ]

  const CHAINS: Record<string, { name: string; status: 'active' | 'locked'; tracks: typeof TRACK_DATA }> = {
    BTC: { name: 'Bitcoin', status: 'active', tracks: TRACK_DATA },
    ETH: { name: 'Ethereum', status: 'locked', tracks: TRACK_DATA },
    SOL: { name: 'Solana', status: 'locked', tracks: TRACK_DATA },
    BNB: { name: 'BNB', status: 'locked', tracks: TRACK_DATA },
    XRP: { name: 'XRP', status: 'locked', tracks: TRACK_DATA },
  }

  const getTrackStatus = (trackIndex: number): 'active' | 'locked' | 'complete' => {
    if (trackIndex === 0) {
      const t = TRACK_DATA[0]
      const done = t.sessions.filter(s => s.status === 'complete').length
      return done === t.totalSessions ? 'complete' : 'active'
    }
    // Previous track must be complete
    const prev = TRACK_DATA[trackIndex - 1]
    const prevDone = prev.sessions.filter(s => s.status === 'complete').length
    if (prevDone >= prev.totalSessions) return 'active'
    return 'locked'
  }

  const getCompletedSessions = (trackIndex: number) => {
    return TRACK_DATA[trackIndex].sessions.filter(s => s.status === 'complete').length
  }

  const dailyLimitReached = dailyMinutes >= 120

  const resetLesson = () => { setLessonStarted(false); setLessonStep(0); setQuizAnswer(null); setQuizCorrect(null); setPracticeIndex(0); setPracticeScore(0); setLessonComplete(false) }
  const nextLessonStep = () => { setLessonStep(s => s + 1); setQuizAnswer(null); setQuizCorrect(null) }

  /* ── SVG: Single Candlestick Diagram ── */
  const CandleDiagram = () => (
    <svg width="100%" viewBox="0 0 320 220" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="220" rx="10" fill={V.surface} />
      {/* Green candle */}
      <line x1="90" y1="30" x2="90" y2="60" stroke={V.green} strokeWidth="2" />
      <rect x="76" y="60" width="28" height="70" rx="3" fill={V.green} />
      <line x1="90" y1="130" x2="90" y2="160" stroke={V.green} strokeWidth="2" />
      <text x="130" y="35" fill={V.sub} fontSize="10" fontFamily="Inter">High</text>
      <line x1="104" y1="33" x2="126" y2="33" stroke={V.muted} strokeWidth="0.5" strokeDasharray="3" />
      <text x="130" y="68" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="600">Close (higher)</text>
      <line x1="104" y1="65" x2="126" y2="65" stroke={V.muted} strokeWidth="0.5" strokeDasharray="3" />
      <text x="130" y="135" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="600">Open (lower)</text>
      <line x1="104" y1="132" x2="126" y2="132" stroke={V.muted} strokeWidth="0.5" strokeDasharray="3" />
      <text x="130" y="165" fill={V.sub} fontSize="10" fontFamily="Inter">Low</text>
      <line x1="104" y1="162" x2="126" y2="162" stroke={V.muted} strokeWidth="0.5" strokeDasharray="3" />
      {/* Labels */}
      <text x="22" y="45" fill={V.muted} fontSize="9" fontFamily="Inter">Upper</text>
      <text x="22" y="55" fill={V.muted} fontSize="9" fontFamily="Inter">Wick</text>
      <path d="M55 33 L55 57 L62 57" stroke={V.muted} strokeWidth="0.7" fill="none" />
      <text x="30" y="100" fill={V.muted} fontSize="9" fontFamily="Inter">Body</text>
      <path d="M55 97 L62 97" stroke={V.muted} strokeWidth="0.7" fill="none" />
      <text x="22" y="150" fill={V.muted} fontSize="9" fontFamily="Inter">Lower</text>
      <text x="22" y="160" fill={V.muted} fontSize="9" fontFamily="Inter">Wick</text>
      <path d="M55 133 L55 157 L62 157" stroke={V.muted} strokeWidth="0.7" fill="none" />
      {/* Red candle */}
      <line x1="240" y1="30" x2="240" y2="55" stroke={V.red} strokeWidth="2" />
      <rect x="226" y="55" width="28" height="70" rx="3" fill={V.red} />
      <line x1="240" y1="125" x2="240" y2="160" stroke={V.red} strokeWidth="2" />
      <text x="240" y="185" fill={V.red} fontSize="11" fontFamily="Inter" fontWeight="600" textAnchor="middle">Bearish</text>
      <text x="90" y="185" fill={V.green} fontSize="11" fontFamily="Inter" fontWeight="600" textAnchor="middle">Bullish</text>
      <text x="160" y="210" fill={V.sub} fontSize="10" fontFamily="Inter" textAnchor="middle">Green = Close &gt; Open | Red = Close &lt; Open</text>
    </svg>
  )

  /* ── SVG: Body Types ── */
  const BodyTypesDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {/* Big body */}
      <line x1="60" y1="20" x2="60" y2="35" stroke={V.green} strokeWidth="2" />
      <rect x="46" y="35" width="28" height="90" rx="3" fill={V.green} />
      <line x1="60" y1="125" x2="60" y2="140" stroke={V.green} strokeWidth="2" />
      <text x="60" y="158" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="600" textAnchor="middle">Strong</text>
      <text x="60" y="170" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">Big body</text>
      {/* Small body */}
      <line x1="160" y1="30" x2="160" y2="65" stroke={V.amber} strokeWidth="2" />
      <rect x="146" y="65" width="28" height="20" rx="3" fill={V.amber} />
      <line x1="160" y1="85" x2="160" y2="130" stroke={V.amber} strokeWidth="2" />
      <text x="160" y="148" fill={V.amber} fontSize="10" fontFamily="Inter" fontWeight="600" textAnchor="middle">Indecision</text>
      <text x="160" y="160" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">Small body</text>
      {/* Doji */}
      <line x1="260" y1="25" x2="260" y2="75" stroke={V.sub} strokeWidth="2" />
      <rect x="250" y="75" width="20" height="3" rx="1" fill={V.sub} />
      <line x1="260" y1="78" x2="260" y2="135" stroke={V.sub} strokeWidth="2" />
      <text x="260" y="148" fill={V.sub} fontSize="10" fontFamily="Inter" fontWeight="600" textAnchor="middle">Doji</text>
      <text x="260" y="160" fill={V.muted} fontSize="9" fontFamily="Inter" textAnchor="middle">No body</text>
    </svg>
  )

  /* ── SVG: Wick Types ── */
  const WickTypesDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {/* Long upper wick */}
      <line x1="60" y1="15" x2="60" y2="70" stroke={V.red} strokeWidth="2" />
      <rect x="46" y="70" width="28" height="30" rx="3" fill={V.red} />
      <line x1="60" y1="100" x2="60" y2="110" stroke={V.red} strokeWidth="2" />
      <text x="60" y="128" fill={V.red} fontSize="9" fontFamily="Inter" fontWeight="600" textAnchor="middle">Long Upper</text>
      <text x="60" y="140" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Sellers pushed</text>
      <text x="60" y="150" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">price back down</text>
      {/* Long lower wick */}
      <line x1="160" y1="50" x2="160" y2="60" stroke={V.green} strokeWidth="2" />
      <rect x="146" y="60" width="28" height="30" rx="3" fill={V.green} />
      <line x1="160" y1="90" x2="160" y2="140" stroke={V.green} strokeWidth="2" />
      <text x="160" y="155" fill={V.green} fontSize="9" fontFamily="Inter" fontWeight="600" textAnchor="middle">Long Lower</text>
      <text x="160" y="167" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Buyers pushed</text>
      <text x="160" y="177" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">price back up</text>
      {/* No wicks */}
      <rect x="246" y="40" width="28" height="70" rx="3" fill={V.green} />
      <text x="260" y="128" fill={V.green} fontSize="9" fontFamily="Inter" fontWeight="600" textAnchor="middle">No Wicks</text>
      <text x="260" y="140" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Strong</text>
      <text x="260" y="150" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">conviction</text>
    </svg>
  )

  /* ── SVG: Common Patterns ── */
  const PatternsDiagram = () => (
    <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="200" rx="10" fill={V.surface} />
      {/* Hammer */}
      <line x1="50" y1="25" x2="50" y2="35" stroke={V.green} strokeWidth="2" />
      <rect x="38" y="35" width="24" height="20" rx="2" fill={V.green} />
      <line x1="50" y1="55" x2="50" y2="110" stroke={V.green} strokeWidth="2" />
      <text x="50" y="125" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Hammer</text>
      <text x="50" y="138" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Bullish reversal</text>
      <text x="50" y="148" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">at bottom</text>
      {/* Shooting Star */}
      <line x1="130" y1="25" x2="130" y2="80" stroke={V.red} strokeWidth="2" />
      <rect x="118" y="80" width="24" height="20" rx="2" fill={V.red} />
      <line x1="130" y1="100" x2="130" y2="110" stroke={V.red} strokeWidth="2" />
      <text x="130" y="125" fill={V.red} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Shooting Star</text>
      <text x="130" y="138" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Bearish reversal</text>
      <text x="130" y="148" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">at top</text>
      {/* Engulfing */}
      <rect x="193" y="50" width="16" height="35" rx="2" fill={V.red} />
      <rect x="212" y="35" width="24" height="65" rx="2" fill={V.green} />
      <text x="215" y="125" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Engulfing</text>
      <text x="215" y="138" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Strong reversal</text>
      <text x="215" y="148" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">signal</text>
      {/* Doji */}
      <line x1="290" y1="30" x2="290" y2="70" stroke={V.sub} strokeWidth="2" />
      <rect x="280" y="70" width="20" height="3" rx="1" fill="#fff" />
      <line x1="290" y1="73" x2="290" y2="110" stroke={V.sub} strokeWidth="2" />
      <text x="290" y="125" fill={V.sub} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Doji</text>
      <text x="290" y="138" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Market</text>
      <text x="290" y="148" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">indecision</text>
      <line x1="10" y1="165" x2="310" y2="165" stroke={V.borderSoft} strokeWidth="0.5" />
      <text x="160" y="185" fill={V.muted} fontSize="9" fontFamily="Inter" textAnchor="middle">Learn to spot these patterns in live BTC charts</text>
    </svg>
  )

  /* ── SVG: Support line chart ── */
  const SupportDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {/* Support line */}
      <line x1="20" y1="130" x2="300" y2="130" stroke={V.green} strokeWidth="1.5" strokeDasharray="6 3" />
      <text x="305" y="134" fill={V.green} fontSize="9" fontFamily="Inter">Support</text>
      {/* Price line bouncing off support */}
      <polyline points="30,50 60,80 80,130 100,90 130,60 150,100 170,130 190,85 220,55 250,95 270,130 290,70" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Bounce arrows */}
      <circle cx="80" cy="130" r="6" fill="none" stroke={V.green} strokeWidth="1.5" />
      <circle cx="170" cy="130" r="6" fill="none" stroke={V.green} strokeWidth="1.5" />
      <circle cx="270" cy="130" r="6" fill="none" stroke={V.green} strokeWidth="1.5" />
      <text x="160" y="165" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">Price bounces off the same level 3 times</text>
    </svg>
  )

  /* ── SVG: Resistance line chart ── */
  const ResistanceDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {/* Resistance line */}
      <line x1="20" y1="45" x2="300" y2="45" stroke={V.red} strokeWidth="1.5" strokeDasharray="6 3" />
      <text x="250" y="38" fill={V.red} fontSize="9" fontFamily="Inter">Resistance</text>
      {/* Price line hitting ceiling */}
      <polyline points="30,140 55,110 75,45 90,80 115,120 140,70 160,45 175,75 200,110 230,65 255,45 275,85 295,130" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Hit circles */}
      <circle cx="75" cy="45" r="6" fill="none" stroke={V.red} strokeWidth="1.5" />
      <circle cx="160" cy="45" r="6" fill="none" stroke={V.red} strokeWidth="1.5" />
      <circle cx="255" cy="45" r="6" fill="none" stroke={V.red} strokeWidth="1.5" />
      <text x="160" y="168" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">Price hits the ceiling and gets rejected 3 times</text>
    </svg>
  )

  /* ── SVG: S&R combined ── */
  const SRCombinedDiagram = () => (
    <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="200" rx="10" fill={V.surface} />
      <line x1="20" y1="50" x2="300" y2="50" stroke={V.red} strokeWidth="1.5" strokeDasharray="6 3" />
      <text x="22" y="43" fill={V.red} fontSize="9" fontFamily="Inter">Resistance $68,500</text>
      <line x1="20" y1="140" x2="300" y2="140" stroke={V.green} strokeWidth="1.5" strokeDasharray="6 3" />
      <text x="22" y="155" fill={V.green} fontSize="9" fontFamily="Inter">Support $64,200</text>
      <polyline points="30,130 50,100 70,55 85,80 100,140 120,95 145,50 160,85 180,135 200,90 225,55 240,75 265,140 285,100" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <text x="160" y="180" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">Look for 2-3 bounces at the same price level</text>
    </svg>
  )

  /* ── SVG: Breakout ── */
  const BreakoutDiagram = () => (
    <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="200" rx="10" fill={V.surface} />
      {/* Old resistance becoming support */}
      <line x1="20" y1="100" x2="300" y2="100" stroke={V.amber} strokeWidth="1.5" strokeDasharray="6 3" />
      <text x="22" y="93" fill={V.red} fontSize="8" fontFamily="Inter">Old Resistance</text>
      <text x="200" y="115" fill={V.green} fontSize="8" fontFamily="Inter">New Support</text>
      {/* Price action */}
      <polyline points="30,160 50,140 65,105 75,120 90,145 110,115 130,100 140,125 155,100 165,80 180,50 200,35 220,55 240,100 250,70 270,40 290,30" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Breakout arrow */}
      <text x="168" y="75" fill={V.green} fontSize="16" fontFamily="Inter" fontWeight="800">{'\\u2191'}</text>
      <text x="160" y="175" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="600" textAnchor="middle">Breakout!</text>
      <text x="160" y="190" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">Old resistance becomes new support</text>
    </svg>
  )

  /* ── Quiz Button ── */
  const QuizBtn = ({ label, correct, onAnswer }: { label: string; correct: boolean; onAnswer: (c: boolean) => void }) => {
    const answered = quizAnswer !== null
    const isThis = quizAnswer === label
    let bg = V.surface2
    let border = V.borderSoft
    let color = V.text
    if (answered) {
      if (correct) { bg = 'rgba(64,195,82,.15)'; border = V.green; color = V.green }
      if (isThis && !correct) { bg = 'rgba(240,106,106,.15)'; border = V.red; color = V.red }
    }
    return (
      <button
        onClick={() => { if (!answered) { setQuizAnswer(label); setQuizCorrect(correct); if (correct) setPracticeScore(s => s + 1) } onAnswer(correct) }}
        style={{ width: '100%', padding: '14px 16px', borderRadius: 11, fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: answered ? 'default' : 'pointer', background: bg, border: `1.5px solid ${border}`, color, textAlign: 'left', marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}
      >
        {label}
        {answered && correct && <span style={{ fontSize: 16 }}>{'\u2705'}</span>}
        {answered && isThis && !correct && <span style={{ fontSize: 16 }}>{'\u274C'}</span>}
      </button>
    )
  }

  /* ── Lesson Text Block ── */
  const LessonText = ({ children }: { children: React.ReactNode }) => (
    <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4', marginTop: 10 }}>{children}</div>
  )
  const LessonHighlight = ({ children }: { children: React.ReactNode }) => (
    <span style={{ color: V.green, fontWeight: 700 }}>{children}</span>
  )

  /* ── Practice candle SVGs for Session 1 ── */
  const practiceCandles = [
    { svg: <svg width="60" height="120" viewBox="0 0 60 120"><line x1="30" y1="5" x2="30" y2="25" stroke={V.green} strokeWidth="2"/><rect x="16" y="25" width="28" height="65" rx="3" fill={V.green}/><line x1="30" y1="90" x2="30" y2="110" stroke={V.green} strokeWidth="2"/></svg>, answer: 'Bullish', label: 'Big green body = strong bullish move' },
    { svg: <svg width="60" height="120" viewBox="0 0 60 120"><line x1="30" y1="5" x2="30" y2="30" stroke={V.red} strokeWidth="2"/><rect x="16" y="30" width="28" height="60" rx="3" fill={V.red}/><line x1="30" y1="90" x2="30" y2="110" stroke={V.red} strokeWidth="2"/></svg>, answer: 'Bearish', label: 'Big red body = strong bearish move' },
    { svg: <svg width="60" height="120" viewBox="0 0 60 120"><line x1="30" y1="10" x2="30" y2="50" stroke={V.sub} strokeWidth="2"/><rect x="20" y="50" width="20" height="4" rx="1" fill={V.sub}/><line x1="30" y1="54" x2="30" y2="105" stroke={V.sub} strokeWidth="2"/></svg>, answer: 'Neutral', label: 'Doji = market indecision, neutral' },
    { svg: <svg width="60" height="120" viewBox="0 0 60 120"><line x1="30" y1="15" x2="30" y2="25" stroke={V.green} strokeWidth="2"/><rect x="16" y="25" width="28" height="15" rx="3" fill={V.green}/><line x1="30" y1="40" x2="30" y2="105" stroke={V.green} strokeWidth="2"/></svg>, answer: 'Bullish', label: 'Hammer shape with long lower wick = bullish signal' },
    { svg: <svg width="60" height="120" viewBox="0 0 60 120"><line x1="30" y1="5" x2="30" y2="70" stroke={V.red} strokeWidth="2"/><rect x="16" y="70" width="28" height="30" rx="3" fill={V.red}/><line x1="30" y1="100" x2="30" y2="110" stroke={V.red} strokeWidth="2"/></svg>, answer: 'Bearish', label: 'Long upper wick + red body = bearish pressure' },
  ]

  /* ── SESSION 1 LESSON STEPS ── */
  const session1Steps = [
    // Part 1: What is a Candlestick?
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>What is a Candlestick?</div>
        <CandleDiagram />
        <LessonText>A candlestick shows <LessonHighlight>4 prices</LessonHighlight>: Open, High, Low, Close (OHLC).</LessonText>
        <LessonText><LessonHighlight>Green</LessonHighlight> = price went UP during this period. The close is higher than the open.</LessonText>
        <LessonText><LessonHighlight>Red</LessonHighlight> = price went DOWN during this period. The close is lower than the open.</LessonText>
        <LessonText>The thick middle part is the <LessonHighlight>body</LessonHighlight>. The thin lines above and below are the <LessonHighlight>wicks</LessonHighlight> (also called shadows).</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: Reading the Body + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Reading the Body</div>
        <BodyTypesDiagram />
        <LessonText>A <LessonHighlight>big body</LessonHighlight> means strong buying or selling pressure. The larger the body, the more decisive the move.</LessonText>
        <LessonText>A <LessonHighlight>small body</LessonHighlight> means indecision. Neither buyers nor sellers could take control.</LessonText>
        <LessonText>A <LessonHighlight>doji</LessonHighlight> has almost no body. Open and close are nearly the same price. The market is undecided.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Quick Quiz</div>
          <div style={{ display: 'flex', justifyContent: 'center', margin: '12px 0' }}>
            <svg width="60" height="100" viewBox="0 0 60 100"><line x1="30" y1="5" x2="30" y2="20" stroke={V.green} strokeWidth="2"/><rect x="16" y="20" width="28" height="55" rx="3" fill={V.green}/><line x1="30" y1="75" x2="30" y2="90" stroke={V.green} strokeWidth="2"/></svg>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Is this candle bullish or bearish?</div>
          <QuizBtn label="Bullish" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Bearish" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Green candle with a big body = strong bullish move.' : 'Not quite. This is a green candle (close > open) with a large body, indicating strong bullish pressure.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 3: Reading the Wicks + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Reading the Wicks</div>
        <WickTypesDiagram />
        <LessonText>A <LessonHighlight>long upper wick</LessonHighlight> means sellers pushed the price back down from its high. Bearish pressure.</LessonText>
        <LessonText>A <LessonHighlight>long lower wick</LessonHighlight> means buyers stepped in and pushed price back up from its low. Bullish pressure.</LessonText>
        <LessonText><LessonHighlight>No wicks</LessonHighlight> means strong conviction. The opening or closing price was also the extreme.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>What does a long lower wick mean?</div>
          <QuizBtn label="Sellers dominated the period" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Buyers pushed price back up" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Market was closed" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! A long lower wick shows buyers stepped in at the low and pushed price back up.' : 'Not quite. A long lower wick means price dropped low but buyers pushed it back up before the candle closed.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 4: Common Patterns + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Common Patterns</div>
        <PatternsDiagram />
        <LessonText><LessonHighlight>Hammer</LessonHighlight>: Small body at top, long lower wick. Bullish reversal signal at the bottom of a downtrend.</LessonText>
        <LessonText><LessonHighlight>Shooting Star</LessonHighlight>: Small body at bottom, long upper wick. Bearish reversal signal at the top of an uptrend.</LessonText>
        <LessonText><LessonHighlight>Engulfing</LessonHighlight>: A large candle that completely covers the previous candle. Strong reversal signal.</LessonText>
        <LessonText><LessonHighlight>Doji</LessonHighlight>: Open equals close. Shows indecision. Often appears before trend changes.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Quick Quiz</div>
          <div style={{ display: 'flex', justifyContent: 'center', margin: '12px 0' }}>
            <svg width="60" height="100" viewBox="0 0 60 100"><line x1="30" y1="5" x2="30" y2="15" stroke={V.green} strokeWidth="2"/><rect x="16" y="15" width="28" height="18" rx="2" fill={V.green}/><line x1="30" y1="33" x2="30" y2="90" stroke={V.green} strokeWidth="2"/></svg>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>What pattern is this?</div>
          <QuizBtn label="Shooting Star" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Hammer" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Doji" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Engulfing" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Small body at top with a long lower wick = Hammer. Bullish reversal signal.' : 'This is a Hammer. Notice the small body at the top and long lower wick. It signals buyers stepping in.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice
    () => {
      const candle = practiceCandles[practiceIndex]
      const allDone = practiceIndex >= practiceCandles.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 4 ? '\uD83C\uDF1F' : practiceScore >= 3 ? '\uD83D\uDC4D' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: V.green }}>{practiceScore}/5 Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 5 ? 'Perfect score! You nailed it.' : practiceScore >= 4 ? 'Great job! Almost perfect.' : practiceScore >= 3 ? 'Good work! Keep practicing.' : 'Keep studying. Review the lessons and try again.'}
            </div>
            <div style={{ marginTop: 24, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: V.green }}>+50 XP</div>
              <div style={{ fontSize: 12, color: V.sub, marginTop: 4 }}>Session complete!</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { setLessonComplete(true); resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Identify the Candle</div>
          <div style={{ fontSize: 12, color: V.sub, marginBottom: 12 }}>Question {practiceIndex + 1} of {practiceCandles.length}</div>
          <div style={{ display: 'flex', justifyContent: 'center', margin: '16px 0', padding: 20, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}` }}>
            {candle.svg}
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Is this candle bullish, bearish, or neutral?</div>
          <QuizBtn label="Bullish" correct={candle.answer === 'Bullish'} onAnswer={() => {}} />
          <QuizBtn label="Bearish" correct={candle.answer === 'Bearish'} onAnswer={() => {}} />
          <QuizBtn label="Neutral" correct={candle.answer === 'Neutral'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct!' : `The answer is ${candle.answer}.`} {candle.label}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < practiceCandles.length - 1 ? 'Next Question' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── SESSION 2 LESSON STEPS ── */
  const session2Steps = [
    // Part 1: What is Support?
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>What is Support?</div>
        <SupportDiagram />
        <LessonText><LessonHighlight>Support</LessonHighlight> is a price level where buyers consistently step in and prevent the price from falling further.</LessonText>
        <LessonText>Think of it as a <LessonHighlight>floor</LessonHighlight>. Every time price drops to this level, demand increases and pushes price back up.</LessonText>
        <LessonText>The more times price bounces off a level, the <LessonHighlight>stronger</LessonHighlight> that support becomes. Two bounces is interesting. Three is significant.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: What is Resistance?
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>What is Resistance?</div>
        <ResistanceDiagram />
        <LessonText><LessonHighlight>Resistance</LessonHighlight> is a price level where sellers push back and prevent price from rising further.</LessonText>
        <LessonText>Think of it as a <LessonHighlight>ceiling</LessonHighlight>. Every time price rises to this level, selling pressure increases and pushes it back down.</LessonText>
        <LessonText>Support and resistance are the most fundamental concepts in technical analysis. Every trader watches them.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 3: How to Draw Levels
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>How to Draw Levels</div>
        <SRCombinedDiagram />
        <LessonText>To find support and resistance levels:</LessonText>
        <LessonText>1. Look for prices where the chart <LessonHighlight>bounces or reverses</LessonHighlight> multiple times.</LessonText>
        <LessonText>2. Draw a <LessonHighlight>horizontal line</LessonHighlight> at that price. It does not need to be exact — think of it as a zone.</LessonText>
        <LessonText>3. The more <LessonHighlight>touches</LessonHighlight> at a level, the more significant it is.</LessonText>
        <LessonText>4. Focus on <LessonHighlight>recent levels</LessonHighlight> first. Old levels lose significance over time.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 4: Breakouts + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Breakouts</div>
        <BreakoutDiagram />
        <LessonText>When price <LessonHighlight>breaks above resistance</LessonHighlight>, that old resistance level often becomes <LessonHighlight>new support</LessonHighlight>.</LessonText>
        <LessonText>When price <LessonHighlight>breaks below support</LessonHighlight>, that old support often becomes <LessonHighlight>new resistance</LessonHighlight>.</LessonText>
        <LessonText>This is called a <LessonHighlight>role reversal</LessonHighlight> and is one of the most reliable patterns in all of trading.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>BTC has bounced off $60,000 three times and off $65,000 three times from above. Where is the support level?</div>
          <QuizBtn label="$60,000" correct={true} onAnswer={() => {}} />
          <QuizBtn label="$62,500" correct={false} onAnswer={() => {}} />
          <QuizBtn label="$65,000" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! $60,000 is where price bounced UP from (support). $65,000 is where price was rejected DOWN from (resistance).' : 'Support is the floor where price bounces up. $60,000 is where price bounced 3 times. $65,000 is resistance (ceiling).'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice
    () => {
      const questions = [
        { q: 'BTC is trading at $63K. It bounced at $61K twice and was rejected at $66K twice. What happens if it breaks above $66K?', choices: ['$66K becomes new support', '$61K becomes resistance', 'Nothing changes'], correct: '$66K becomes new support', explain: 'When price breaks above resistance, that level often becomes new support (role reversal).' },
        { q: 'ETH hit $3,800 four times and dropped each time. What is $3,800?', choices: ['Support', 'Resistance', 'Breakout'], correct: 'Resistance', explain: 'Price getting rejected at $3,800 repeatedly makes it a resistance level (ceiling).' },
        { q: 'SOL bounced off $140 three times over 2 weeks. What does this tell you?', choices: ['$140 is weak support', '$140 is strong support', '$140 is resistance'], correct: '$140 is strong support', explain: 'Three bounces over 2 weeks makes $140 a strong support level.' },
      ]
      const question = questions[practiceIndex]
      const allDone = practiceIndex >= questions.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 3 ? '\uD83C\uDF1F' : practiceScore >= 2 ? '\uD83D\uDC4D' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: V.green }}>{practiceScore}/3 Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 3 ? 'Perfect! You understand S&R.' : practiceScore >= 2 ? 'Great job! Almost there.' : 'Review the lesson and try again.'}
            </div>
            <div style={{ marginTop: 24, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: V.green }}>+50 XP</div>
              <div style={{ fontSize: 12, color: V.sub, marginTop: 4 }}>Session complete!</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { setLessonComplete(true); resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Test Your Knowledge</div>
          <div style={{ fontSize: 12, color: V.sub, marginBottom: 16 }}>Question {practiceIndex + 1} of {questions.length}</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, lineHeight: 1.6 }}>{question.q}</div>
          {question.choices.map(c => (
            <QuizBtn key={c} label={c} correct={c === question.correct} onAnswer={() => {}} />
          ))}
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${question.correct}". `}{question.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < questions.length - 1 ? 'Next Question' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── SVG: Trend Types (Uptrend, Downtrend, Sideways) ── */
  const TrendTypesDiagram = () => (
    <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="200" rx="10" fill={V.surface} />
      {/* Grid lines */}
      {[40,80,120,160].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* Uptrend */}
      <polyline points="15,150 35,130 45,140 65,110 75,120 95,85" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="55" y="55" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Uptrend</text>
      <text x="55" y="67" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Higher highs,</text>
      <text x="55" y="77" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">higher lows</text>
      {/* HH/HL labels */}
      <text x="65" y="106" fill={V.green} fontSize="7" fontFamily="Inter" fontWeight="600">HH</text>
      <text x="75" y="126" fill={V.green} fontSize="7" fontFamily="Inter" fontWeight="600">HL</text>
      {/* Downtrend */}
      <polyline points="120,65 140,90 150,80 170,115 180,105 200,150" fill="none" stroke={V.red} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="160" y="55" fill={V.red} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Downtrend</text>
      <text x="160" y="67" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Lower highs,</text>
      <text x="160" y="77" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">lower lows</text>
      <text x="150" y="76" fill={V.red} fontSize="7" fontFamily="Inter" fontWeight="600">LH</text>
      <text x="170" y="122" fill={V.red} fontSize="7" fontFamily="Inter" fontWeight="600">LL</text>
      {/* Sideways */}
      <polyline points="220,110 240,90 250,115 270,88 280,112 300,95" fill="none" stroke={V.amber} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="260" y="55" fill={V.amber} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Sideways</text>
      <text x="260" y="67" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Range-bound,</text>
      <text x="260" y="77" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">no clear direction</text>
      {/* Range lines for sideways */}
      <line x1="215" y1="88" x2="305" y2="88" stroke={V.amber} strokeWidth="0.7" strokeDasharray="3 2" />
      <line x1="215" y1="115" x2="305" y2="115" stroke={V.amber} strokeWidth="0.7" strokeDasharray="3 2" />
      <text x="160" y="190" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">A trend is the general direction price is moving</text>
    </svg>
  )

  /* ── SVG: Trendlines ── */
  const TrendlineDiagram = () => (
    <svg width="100%" viewBox="0 0 320 220" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="220" rx="10" fill={V.surface} />
      {[50,90,130,170].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* Uptrend with trendline */}
      <text x="80" y="25" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Uptrend Trendline</text>
      <polyline points="20,165 40,140 55,160 75,120 90,145 110,100 130,70" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Trendline connecting lows */}
      <line x1="20" y1="168" x2="130" y2="108" stroke={V.green} strokeWidth="1.5" strokeDasharray="6 3" />
      <circle cx="55" cy="160" r="5" fill="none" stroke={V.green} strokeWidth="1.5" />
      <circle cx="90" cy="145" r="5" fill="none" stroke={V.green} strokeWidth="1.5" />
      <text x="75" y="185" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Connect swing lows</text>
      {/* Downtrend with trendline */}
      <text x="240" y="25" fill={V.red} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Downtrend Trendline</text>
      <polyline points="180,60 200,90 215,70 235,110 250,85 270,130 290,160" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Trendline connecting highs */}
      <line x1="180" y1="56" x2="290" y2="126" stroke={V.red} strokeWidth="1.5" strokeDasharray="6 3" />
      <circle cx="200" cy="90" r="5" fill="none" stroke={V.red} strokeWidth="1.5" />
      <circle cx="250" cy="85" r="5" fill="none" stroke={V.red} strokeWidth="1.5" />
      <text x="235" y="185" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Connect swing highs</text>
      <text x="160" y="210" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">The more touches, the stronger the trendline</text>
    </svg>
  )

  /* ── SVG: Trend Strength ── */
  const TrendStrengthDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* Strong/steep trend */}
      <polyline points="15,140 35,110 50,125 70,70 85,90 100,35" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="55" y="155" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Strong</text>
      <text x="55" y="167" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Steep angle</text>
      {/* Weak/shallow trend */}
      <polyline points="125,125 145,118 160,122 180,112 195,117 215,108" fill="none" stroke={V.amber} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="170" y="155" fill={V.amber} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Weak</text>
      <text x="170" y="167" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Shallow angle</text>
      {/* Broken trend */}
      <polyline points="230,120 250,95 260,105 275,75 285,90 300,130" fill="none" stroke={V.red} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <line x1="230" y1="122" x2="280" y2="88" stroke={V.red} strokeWidth="1" strokeDasharray="4 2" />
      <text x="285" y="78" fill={V.red} fontSize="8" fontFamily="Inter" fontWeight="600">Break!</text>
      <text x="270" y="155" fill={V.red} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Broken</text>
      <text x="270" y="167" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Reversal signal</text>
    </svg>
  )

  /* ── SVG: Trend Reversal ── */
  const TrendReversalDiagram = () => (
    <svg width="100%" viewBox="0 0 320 220" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="220" rx="10" fill={V.surface} />
      {[50,90,130,170].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* Uptrend phase */}
      <polyline points="20,180 45,155 55,165 80,125 90,140 115,95 125,110" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {/* HH labels */}
      <text x="80" y="118" fill={V.green} fontSize="7" fontFamily="Inter" fontWeight="600">HH</text>
      <text x="115" y="88" fill={V.green} fontSize="7" fontFamily="Inter" fontWeight="600">HH</text>
      {/* Trendline */}
      <line x1="20" y1="182" x2="160" y2="118" stroke={V.green} strokeWidth="1" strokeDasharray="5 3" />
      {/* Lower high = warning */}
      <polyline points="125,110 150,105 155,100" fill="none" stroke={V.amber} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="155" y="92" fill={V.amber} fontSize="7" fontFamily="Inter" fontWeight="700">LH!</text>
      <text x="180" y="82" fill={V.amber} fontSize="8" fontFamily="Inter" fontWeight="600">Warning</text>
      {/* Break of trendline */}
      <polyline points="155,100 170,130 180,140 200,155" fill="none" stroke={V.red} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="185" y="135" fill={V.red} fontSize="8" fontFamily="Inter" fontWeight="700">Break!</text>
      {/* New downtrend */}
      <polyline points="200,155 215,140 225,150 245,170 255,160 280,185" fill="none" stroke={V.red} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="260" y="155" fill={V.red} fontSize="8" fontFamily="Inter" fontWeight="600">New downtrend</text>
      {/* Phase labels */}
      <rect x="20" y="195" width="90" height="18" rx="4" fill={V.greenFaint} />
      <text x="65" y="208" fill={V.green} fontSize="9" fontFamily="Inter" fontWeight="600" textAnchor="middle">Uptrend</text>
      <rect x="120" y="195" width="60" height="18" rx="4" fill="rgba(240,178,50,.12)" />
      <text x="150" y="208" fill={V.amber} fontSize="9" fontFamily="Inter" fontWeight="600" textAnchor="middle">Warning</text>
      <rect x="190" y="195" width="100" height="18" rx="4" fill="rgba(240,106,106,.12)" />
      <text x="240" y="208" fill={V.red} fontSize="9" fontFamily="Inter" fontWeight="600" textAnchor="middle">Reversal</text>
    </svg>
  )

  /* ── Practice charts for Session 3 ── */
  const trendPracticeCharts = [
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,120 50,100 65,110 90,80 105,90 130,60 150,45 175,30 200,20" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>, answer: 'Uptrend', label: 'Clear higher highs and higher lows = uptrend' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,25 50,45 65,35 90,65 105,55 130,85 150,95 175,110 200,120" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>, answer: 'Downtrend', label: 'Lower highs and lower lows = downtrend' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,70 50,55 65,80 90,50 105,75 130,55 150,78 175,52 200,72" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><line x1="15" y1="50" x2="205" y2="50" stroke={V.amber} strokeWidth="0.7" strokeDasharray="3 2" /><line x1="15" y1="80" x2="205" y2="80" stroke={V.amber} strokeWidth="0.7" strokeDasharray="3 2" /></svg>, answer: 'Sideways', label: 'Price bouncing within a range = sideways/consolidation' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,120 45,100 55,110 80,75 90,85 115,50 125,60 140,55 155,70 170,80 195,100 210,90 240,115" fill="none" stroke={V.text} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><line x1="20" y1="122" x2="130" y2="68" stroke={V.green} strokeWidth="0.7" strokeDasharray="4 2" /><text x="145" y="50" fill={V.amber} fontSize="8" fontFamily="Inter" fontWeight="700">LH</text></svg>, answer: 'Reversal', label: 'Uptrend followed by lower high and trendline break = reversal' },
  ]

  /* ── SVG: Moving Average Intro ── */
  const MAIntroDiagram = () => (
    <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="200" rx="10" fill={V.surface} />
      {[40,80,120,160].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* Jagged price line */}
      <polyline points="20,140 35,125 42,135 55,110 62,122 75,95 82,108 95,80 102,92 115,68 122,82 135,55 142,70 155,50 162,60 175,45 182,55 195,40 210,48 225,42 240,52 255,38 270,45 285,35 300,42" fill="none" stroke={V.text} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      {/* Smooth MA line */}
      <polyline points="20,138 45,128 70,112 95,96 120,80 145,65 170,52 195,44 220,42 245,43 270,40 300,38" fill="none" stroke={V.blue} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {/* Labels */}
      <rect x="195" y="155" width="110" height="35" rx="6" fill="rgba(110,168,255,.12)" />
      <text x="250" y="170" fill={V.blue} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Moving Average</text>
      <text x="250" y="183" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Smooths out the noise</text>
      <rect x="15" y="155" width="80" height="35" rx="6" fill="rgba(243,246,249,.08)" />
      <text x="55" y="170" fill={V.text} fontSize="10" fontFamily="Inter" fontWeight="700" textAnchor="middle">Price</text>
      <text x="55" y="183" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Noisy & jagged</text>
    </svg>
  )

  /* ── SVG: EMA as Support ── */
  const EMASupportDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* EMA line going up */}
      <polyline points="20,150 60,130 100,112 140,95 180,80 220,68 260,58 300,50" fill="none" stroke={V.blue} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Price bouncing off EMA */}
      <polyline points="20,140 40,120 60,130 80,100 100,112 120,80 140,95 160,65 180,80 200,55 220,68 240,45 260,58 280,40 300,50" fill="none" stroke={V.text} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {/* Bounce circles */}
      <circle cx="60" cy="130" r="5" fill="none" stroke={V.green} strokeWidth="1.5" />
      <circle cx="100" cy="112" r="5" fill="none" stroke={V.green} strokeWidth="1.5" />
      <circle cx="140" cy="95" r="5" fill="none" stroke={V.green} strokeWidth="1.5" />
      <circle cx="180" cy="80" r="5" fill="none" stroke={V.green} strokeWidth="1.5" />
      <circle cx="220" cy="68" r="5" fill="none" stroke={V.green} strokeWidth="1.5" />
      <text x="160" y="168" fill={V.green} fontSize="9" fontFamily="Inter" fontWeight="600" textAnchor="middle">Price bounces off EMA = dynamic support</text>
    </svg>
  )

  /* ── SVG: EMA as Resistance ── */
  const EMAResistanceDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* EMA line going down */}
      <polyline points="20,40 60,55 100,72 140,90 180,105 220,118 260,128 300,135" fill="none" stroke={V.blue} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Price rejected by EMA */}
      <polyline points="20,50 40,65 60,55 80,85 100,72 120,100 140,90 160,115 180,105 200,125 220,118 240,140 260,128 280,148 300,135" fill="none" stroke={V.text} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {/* Rejection circles */}
      <circle cx="60" cy="55" r="5" fill="none" stroke={V.red} strokeWidth="1.5" />
      <circle cx="100" cy="72" r="5" fill="none" stroke={V.red} strokeWidth="1.5" />
      <circle cx="140" cy="90" r="5" fill="none" stroke={V.red} strokeWidth="1.5" />
      <circle cx="180" cy="105" r="5" fill="none" stroke={V.red} strokeWidth="1.5" />
      <text x="160" y="168" fill={V.red} fontSize="9" fontFamily="Inter" fontWeight="600" textAnchor="middle">Price rejected at EMA = dynamic resistance</text>
    </svg>
  )

  /* ── SVG: Golden Cross ── */
  const GoldenCrossDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* Slow EMA */}
      <polyline points="20,90 60,88 100,86 140,84 180,82 220,78 260,72 300,65" fill="none" stroke={V.amber} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Fast EMA crossing above */}
      <polyline points="20,130 60,115 100,100 140,90 160,84 180,70 220,55 260,42 300,30" fill="none" stroke={V.blue} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Cross point */}
      <circle cx="152" cy="86" r="8" fill="none" stroke={V.green} strokeWidth="2" />
      <text x="152" y="110" fill={V.green} fontSize="10" fontFamily="Inter" fontWeight="800" textAnchor="middle">Golden Cross</text>
      <text x="152" y="122" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Bullish signal</text>
      {/* Legend */}
      <line x1="20" y1="150" x2="40" y2="150" stroke={V.blue} strokeWidth="2" />
      <text x="45" y="154" fill={V.sub} fontSize="9" fontFamily="Inter">Fast EMA (8)</text>
      <line x1="140" y1="150" x2="160" y2="150" stroke={V.amber} strokeWidth="2" />
      <text x="165" y="154" fill={V.sub} fontSize="9" fontFamily="Inter">Slow EMA (24)</text>
    </svg>
  )

  /* ── SVG: Death Cross ── */
  const DeathCrossDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* Slow EMA */}
      <polyline points="20,90 60,92 100,94 140,96 180,100 220,106 260,112 300,120" fill="none" stroke={V.amber} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Fast EMA crossing below */}
      <polyline points="20,50 60,65 100,80 140,90 160,96 180,110 220,128 260,142 300,155" fill="none" stroke={V.blue} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {/* Cross point */}
      <circle cx="152" cy="94" r="8" fill="none" stroke={V.red} strokeWidth="2" />
      <text x="152" y="72" fill={V.red} fontSize="10" fontFamily="Inter" fontWeight="800" textAnchor="middle">Death Cross</text>
      <text x="152" y="62" fill={V.sub} fontSize="8" fontFamily="Inter" textAnchor="middle">Bearish signal</text>
      {/* Legend */}
      <line x1="20" y1="168" x2="40" y2="168" stroke={V.blue} strokeWidth="2" />
      <text x="45" y="172" fill={V.sub} fontSize="9" fontFamily="Inter">Fast EMA (8)</text>
      <line x1="140" y1="168" x2="160" y2="168" stroke={V.amber} strokeWidth="2" />
      <text x="165" y="172" fill={V.sub} fontSize="9" fontFamily="Inter">Slow EMA (24)</text>
    </svg>
  )

  /* ── SVG: Multiple EMAs Aligned ── */
  const MultiEMAAlignedDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* EMA 120 (slow) */}
      <polyline points="20,140 60,130 100,120 140,110 180,100 220,90 260,82 300,75" fill="none" stroke={V.red} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {/* EMA 24 (medium) */}
      <polyline points="20,125 60,112 100,100 140,88 180,76 220,65 260,55 300,48" fill="none" stroke={V.amber} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {/* EMA 8 (fast) */}
      <polyline points="20,110 60,95 100,80 140,65 180,52 220,40 260,32 300,25" fill="none" stroke={V.blue} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {/* Labels */}
      <text x="160" y="155" fill={V.green} fontSize="11" fontFamily="Inter" fontWeight="700" textAnchor="middle">All EMAs aligned = Strong Trend</text>
      {/* Legend */}
      <line x1="50" y1="170" x2="65" y2="170" stroke={V.blue} strokeWidth="2" />
      <text x="70" y="173" fill={V.sub} fontSize="8" fontFamily="Inter">EMA 8</text>
      <line x1="120" y1="170" x2="135" y2="170" stroke={V.amber} strokeWidth="2" />
      <text x="140" y="173" fill={V.sub} fontSize="8" fontFamily="Inter">EMA 24</text>
      <line x1="195" y1="170" x2="210" y2="170" stroke={V.red} strokeWidth="2" />
      <text x="215" y="173" fill={V.sub} fontSize="8" fontFamily="Inter">EMA 120</text>
    </svg>
  )

  /* ── SVG: EMAs Tangled (Choppy) ── */
  const MultiEMATangledDiagram = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="310" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
      {/* EMA 120 */}
      <polyline points="20,88 60,90 100,86 140,92 180,88 220,90 260,87 300,91" fill="none" stroke={V.red} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {/* EMA 24 */}
      <polyline points="20,82 60,95 100,80 140,88 180,92 220,84 260,93 300,85" fill="none" stroke={V.amber} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {/* EMA 8 */}
      <polyline points="20,95 60,78 100,92 140,82 180,86 220,95 260,80 300,88" fill="none" stroke={V.blue} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {/* Price line weaving */}
      <polyline points="20,100 40,72 60,98 80,68 100,95 120,75 140,90 160,78 180,95 200,70 220,92 240,76 260,95 280,72 300,88" fill="none" stroke={V.text} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.5" />
      {/* Warning label */}
      <text x="160" y="140" fill={V.amber} fontSize="11" fontFamily="Inter" fontWeight="700" textAnchor="middle">EMAs tangled = Choppy Market</text>
      <text x="160" y="155" fill={V.sub} fontSize="9" fontFamily="Inter" textAnchor="middle">No clear trend. Be careful trading here.</text>
      {/* Legend */}
      <line x1="50" y1="170" x2="65" y2="170" stroke={V.blue} strokeWidth="2" />
      <text x="70" y="173" fill={V.sub} fontSize="8" fontFamily="Inter">EMA 8</text>
      <line x1="120" y1="170" x2="135" y2="170" stroke={V.amber} strokeWidth="2" />
      <text x="140" y="173" fill={V.sub} fontSize="8" fontFamily="Inter">EMA 24</text>
      <line x1="195" y1="170" x2="210" y2="170" stroke={V.red} strokeWidth="2" />
      <text x="215" y="173" fill={V.sub} fontSize="8" fontFamily="Inter">EMA 120</text>
    </svg>
  )

  /* ── Practice charts for Session 4 ── */
  const emaPracticeCharts = [
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,110 50,100 80,92 110,82 140,70 170,58 200,48 230,40" fill="none" stroke={V.amber} strokeWidth="1.5" strokeLinejoin="round" /><polyline points="20,120 50,108 80,95 110,90 125,82 140,60 170,45 200,32 230,22" fill="none" stroke={V.blue} strokeWidth="1.5" strokeLinejoin="round" /><circle cx="118" cy="85" r="6" fill="none" stroke={V.green} strokeWidth="1.5" /></svg>, answer: 'Bullish crossover', label: 'Fast EMA crosses above slow EMA = golden cross (bullish)' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,40 50,50 80,58 110,68 140,78 170,90 200,100 230,108" fill="none" stroke={V.amber} strokeWidth="1.5" strokeLinejoin="round" /><polyline points="20,30 50,42 80,55 110,62 125,68 140,85 170,100 200,112 230,122" fill="none" stroke={V.blue} strokeWidth="1.5" strokeLinejoin="round" /><circle cx="118" cy="65" r="6" fill="none" stroke={V.red} strokeWidth="1.5" /></svg>, answer: 'Bearish crossover', label: 'Fast EMA crosses below slow EMA = death cross (bearish)' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,115 50,105 80,95 110,85 140,75 170,65 200,58 230,52" fill="none" stroke="rgba(240,106,106,.7)" strokeWidth="1.5" strokeLinejoin="round" /><polyline points="20,105 50,92 80,80 110,68 140,55 170,44 200,35 230,28" fill="none" stroke={V.amber} strokeWidth="1.5" strokeLinejoin="round" /><polyline points="20,95 50,78 80,62 110,48 140,36 170,26 200,18 230,12" fill="none" stroke={V.blue} strokeWidth="1.5" strokeLinejoin="round" /></svg>, answer: 'Strong uptrend', label: 'All EMAs aligned and spread apart = strong uptrend' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,68 50,72 80,66 110,74 140,68 170,73 200,67 230,71" fill="none" stroke="rgba(240,106,106,.7)" strokeWidth="1.5" strokeLinejoin="round" /><polyline points="20,72 50,65 80,74 110,68 140,72 170,66 200,73 230,68" fill="none" stroke={V.amber} strokeWidth="1.5" strokeLinejoin="round" /><polyline points="20,65 50,75 80,68 110,72 140,66 170,74 200,70 230,72" fill="none" stroke={V.blue} strokeWidth="1.5" strokeLinejoin="round" /></svg>, answer: 'Choppy \u2014 stay out', label: 'EMAs tangled and flat = no clear trend, avoid trading' },
  ]

  /* ── SESSION 5 DIAGRAMS (Pattern Recognition) ── */
  const DoubleTopDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 280 160" style={{ display: 'block' }}>
        <rect width="280" height="160" rx="8" fill={V.surface} />
        {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        <polyline points="20,130 50,100 80,60 100,30 120,60 140,85 160,60 180,30 200,60 230,100 260,130" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" />
        <line x1="80" y1="30" x2="220" y2="30" stroke={V.amber} strokeWidth="1" strokeDasharray="4,3" />
        <text x="100" y="22" fill={V.amber} fontSize="9" fontWeight="600">Peak 1</text>
        <text x="180" y="22" fill={V.amber} fontSize="9" fontWeight="600">Peak 2</text>
        <line x1="110" y1="85" x2="200" y2="85" stroke={V.blue} strokeWidth="1.5" strokeDasharray="4,3" />
        <text x="210" y="88" fill={V.blue} fontSize="9" fontWeight="600">Neckline</text>
      </svg>
    </div>
  )

  const DoubleBottomDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 280 160" style={{ display: 'block' }}>
        <rect width="280" height="160" rx="8" fill={V.surface} />
        {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        <polyline points="20,30 50,60 80,100 100,130 120,100 140,75 160,100 180,130 200,100 230,60 260,30" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" />
        <line x1="80" y1="130" x2="220" y2="130" stroke={V.amber} strokeWidth="1" strokeDasharray="4,3" />
        <text x="95" y="145" fill={V.amber} fontSize="9" fontWeight="600">Bottom 1</text>
        <text x="175" y="145" fill={V.amber} fontSize="9" fontWeight="600">Bottom 2</text>
        <line x1="110" y1="75" x2="200" y2="75" stroke={V.blue} strokeWidth="1.5" strokeDasharray="4,3" />
        <text x="210" y="78" fill={V.blue} fontSize="9" fontWeight="600">Neckline</text>
      </svg>
    </div>
  )

  const HeadShouldersDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 280 170" style={{ display: 'block' }}>
        <rect width="280" height="170" rx="8" fill={V.surface} />
        {[40,80,120].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        <polyline points="20,130 45,100 65,55 85,100 110,90 140,20 170,90 195,100 215,55 235,100 260,140" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" />
        <text x="55" y="48" fill={V.amber} fontSize="8" fontWeight="600">L.Shoulder</text>
        <text x="127" y="14" fill={V.amber} fontSize="8" fontWeight="600">Head</text>
        <text x="203" y="48" fill={V.amber} fontSize="8" fontWeight="600">R.Shoulder</text>
        <line x1="70" y1="100" x2="250" y2="100" stroke={V.blue} strokeWidth="1.5" strokeDasharray="4,3" />
        <text x="252" y="103" fill={V.blue} fontSize="8" fontWeight="600">Neckline</text>
      </svg>
    </div>
  )

  const BullFlagDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 280 150" style={{ display: 'block' }}>
        <rect width="280" height="150" rx="8" fill={V.surface} />
        {[38,75,112].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        {/* Sharp up move */}
        <polyline points="20,130 40,120 60,90 80,50 100,30" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" />
        {/* Small pullback channel */}
        <polyline points="100,30 120,40 140,48 155,42" fill="none" stroke={V.amber} strokeWidth="1.8" strokeLinejoin="round" />
        <line x1="100" y1="30" x2="155" y2="42" stroke={V.muted} strokeWidth="1" strokeDasharray="3,3" />
        <line x1="100" y1="40" x2="155" y2="52" stroke={V.muted} strokeWidth="1" strokeDasharray="3,3" />
        {/* Continuation up */}
        <polyline points="155,42 175,28 200,15 230,8" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" />
        <text x="105" y="60" fill={V.amber} fontSize="8" fontWeight="600">Flag</text>
        <text x="35" y="140" fill={V.green} fontSize="8" fontWeight="600">Pole</text>
      </svg>
      <div style={{ fontSize: 10, color: V.sub, textAlign: 'center', marginTop: 4 }}>Bull Flag</div>
    </div>
  )

  const BearFlagDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 280 150" style={{ display: 'block' }}>
        <rect width="280" height="150" rx="8" fill={V.surface} />
        {[38,75,112].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        {/* Sharp down move */}
        <polyline points="20,20 40,30 60,60 80,100 100,120" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" />
        {/* Small bounce channel */}
        <polyline points="100,120 120,110 140,102 155,108" fill="none" stroke={V.amber} strokeWidth="1.8" strokeLinejoin="round" />
        <line x1="100" y1="110" x2="155" y2="98" stroke={V.muted} strokeWidth="1" strokeDasharray="3,3" />
        <line x1="100" y1="120" x2="155" y2="108" stroke={V.muted} strokeWidth="1" strokeDasharray="3,3" />
        {/* Continuation down */}
        <polyline points="155,108 175,122 200,135 230,142" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" />
        <text x="105" y="92" fill={V.amber} fontSize="8" fontWeight="600">Flag</text>
        <text x="35" y="15" fill={V.red} fontSize="8" fontWeight="600">Pole</text>
      </svg>
      <div style={{ fontSize: 10, color: V.sub, textAlign: 'center', marginTop: 4 }}>Bear Flag</div>
    </div>
  )

  /* ── SESSION 5 PRACTICE DATA ── */
  const patternPracticeCharts = [
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,120 50,90 80,50 100,25 120,50 140,75 160,50 180,25 200,50 230,90 260,120" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" /><line x1="80" y1="25" x2="200" y2="25" stroke={V.amber} strokeWidth="1" strokeDasharray="3,3" /></svg>, answer: 'Double Top', label: 'Two peaks at the same level then drop = Double Top (bearish)' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,25 50,50 80,90 100,115 120,90 140,65 160,90 180,115 200,90 230,50 260,25" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" /><line x1="80" y1="115" x2="200" y2="115" stroke={V.amber} strokeWidth="1" strokeDasharray="3,3" /></svg>, answer: 'Double Bottom', label: 'Two lows at the same level then rise = Double Bottom (bullish)' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,120 45,90 65,50 85,90 110,80 140,15 170,80 195,90 215,50 235,90 260,130" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" /><line x1="70" y1="90" x2="250" y2="90" stroke={V.blue} strokeWidth="1" strokeDasharray="3,3" /></svg>, answer: 'Head & Shoulders', label: 'Left shoulder, higher head, right shoulder = H&S (bearish reversal)' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,120 40,110 60,85 80,50 100,30" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" /><polyline points="100,30 115,38 130,44 145,40" fill="none" stroke={V.amber} strokeWidth="1.5" strokeLinejoin="round" /><polyline points="145,40 165,28 190,18 220,10" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" /></svg>, answer: 'Bull Flag', label: 'Sharp up, small pullback channel, then continuation up = Bull Flag' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,20 40,30 60,55 80,90 100,110" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" /><polyline points="100,110 115,102 130,96 145,100" fill="none" stroke={V.amber} strokeWidth="1.5" strokeLinejoin="round" /><polyline points="145,100 165,112 190,122 220,130" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" /></svg>, answer: 'Bear Flag', label: 'Sharp down, small bounce channel, then continuation down = Bear Flag' },
  ]

  /* ── SESSION 6 DIAGRAMS (Putting It All Together) ── */
  const FullChartDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 300 180" style={{ display: 'block' }}>
        <rect width="300" height="180" rx="8" fill={V.surface} />
        {[45,90,135].map(y => <line key={y} x1="10" y1={y} x2="290" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        {/* Price action */}
        <polyline points="15,150 35,140 55,125 75,110 95,95 115,80 135,70 155,60 175,50 195,55 215,48 235,40 255,35 275,30" fill="none" stroke={V.text} strokeWidth="1.8" strokeLinejoin="round" />
        {/* Trendline */}
        <line x1="15" y1="155" x2="275" y2="40" stroke={V.green} strokeWidth="1" strokeDasharray="5,3" />
        {/* Support */}
        <line x1="10" y1="145" x2="290" y2="145" stroke={V.blue} strokeWidth="1" strokeDasharray="3,3" />
        <text x="245" y="155" fill={V.blue} fontSize="7" fontWeight="600">Support</text>
        {/* Resistance */}
        <line x1="10" y1="30" x2="290" y2="30" stroke={V.red} strokeWidth="1" strokeDasharray="3,3" />
        <text x="240" y="25" fill={V.red} fontSize="7" fontWeight="600">Resistance</text>
        {/* EMAs */}
        <polyline points="15,155 55,135 95,110 135,88 175,68 215,58 255,48 275,42" fill="none" stroke={V.amber} strokeWidth="1.2" strokeLinejoin="round" />
        <polyline points="15,160 55,142 95,120 135,100 175,82 215,72 255,62 275,55" fill="none" stroke="rgba(240,106,106,.6)" strokeWidth="1.2" strokeLinejoin="round" />
        <text x="278" y="45" fill={V.amber} fontSize="7">EMA8</text>
        <text x="278" y="58" fill="rgba(240,106,106,.6)" fontSize="7">EMA24</text>
        <text x="15" y="12" fill={V.green} fontSize="7" fontWeight="600">Trendline</text>
      </svg>
    </div>
  )

  const BullScenarioDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 300 170" style={{ display: 'block' }}>
        <rect width="300" height="170" rx="8" fill={V.surface} />
        {[42,85,128].map(y => <line key={y} x1="10" y1={y} x2="290" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        {/* Uptrend price */}
        <polyline points="15,145 45,125 75,105 105,85 125,100 145,110 155,108 165,100 175,110 185,108 205,80 235,55 265,35" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" />
        {/* Support level */}
        <line x1="110" y1="110" x2="200" y2="110" stroke={V.blue} strokeWidth="1.5" strokeDasharray="3,3" />
        <text x="205" y="113" fill={V.blue} fontSize="7" fontWeight="600">Support</text>
        {/* EMA support */}
        <polyline points="15,150 45,135 75,115 105,100 135,108 155,105 175,100 205,88 235,68 265,50" fill="none" stroke={V.amber} strokeWidth="1.2" strokeLinejoin="round" />
        <text x="268" y="53" fill={V.amber} fontSize="7">EMA</text>
        {/* Double bottom annotation */}
        <circle cx="145" cy="110" r="4" fill="none" stroke={V.green} strokeWidth="1.5" />
        <circle cx="175" cy="110" r="4" fill="none" stroke={V.green} strokeWidth="1.5" />
        <text x="130" y="130" fill={V.green} fontSize="7" fontWeight="600">Double Bottom</text>
        <text x="220" y="28" fill={V.green} fontSize="9" fontWeight="700">BUY</text>
      </svg>
    </div>
  )

  const BearScenarioDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 300 170" style={{ display: 'block' }}>
        <rect width="300" height="170" rx="8" fill={V.surface} />
        {[42,85,128].map(y => <line key={y} x1="10" y1={y} x2="290" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        {/* Downtrend price */}
        <polyline points="15,25 35,40 55,55 75,70 90,50 105,38 115,40 130,50 140,38 155,55 175,75 205,100 235,120 265,145" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" />
        {/* Resistance */}
        <line x1="75" y1="38" x2="170" y2="38" stroke={V.red} strokeWidth="1.5" strokeDasharray="3,3" />
        <text x="172" y="35" fill={V.red} fontSize="7" fontWeight="600">Resistance</text>
        {/* EMA resistance */}
        <polyline points="15,20 45,30 75,45 105,55 135,48 155,50 175,65 205,85 235,105 265,130" fill="none" stroke={V.amber} strokeWidth="1.2" strokeLinejoin="round" />
        {/* H&S annotation */}
        <text x="82" y="30" fill={V.amber} fontSize="7" fontWeight="600">LS</text>
        <text x="125" y="30" fill={V.amber} fontSize="7" fontWeight="600">H</text>
        <text x="155" y="48" fill={V.amber} fontSize="7" fontWeight="600">RS</text>
        <text x="220" y="155" fill={V.red} fontSize="9" fontWeight="700">SELL</text>
      </svg>
    </div>
  )

  const NoTradeDiagram = () => (
    <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, margin: '12px 0' }}>
      <svg width="100%" viewBox="0 0 300 150" style={{ display: 'block' }}>
        <rect width="300" height="150" rx="8" fill={V.surface} />
        {[38,75,112].map(y => <line key={y} x1="10" y1={y} x2="290" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}
        {/* Choppy sideways price */}
        <polyline points="15,72 35,78 55,68 75,82 95,65 115,80 135,70 155,85 175,68 195,78 215,72 235,82 255,70 275,76" fill="none" stroke={V.muted} strokeWidth="2" strokeLinejoin="round" />
        {/* Tangled EMAs */}
        <polyline points="15,74 55,72 95,76 135,73 175,75 215,74 255,73 275,74" fill="none" stroke={V.amber} strokeWidth="1.2" strokeLinejoin="round" />
        <polyline points="15,76 55,78 95,72 135,77 175,73 215,76 255,77 275,75" fill="none" stroke="rgba(240,106,106,.6)" strokeWidth="1.2" strokeLinejoin="round" />
        <text x="120" y="22" fill={V.muted} fontSize="10" fontWeight="700">NO SETUP = WAIT</text>
      </svg>
    </div>
  )

  /* ── SESSION 6 PRACTICE DATA ── */
  const finalExamScenarios = [
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,120 50,100 80,80 110,65 130,80 145,88 155,85 165,78 175,88 185,85 210,60 240,40 260,28" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" /><line x1="120" y1="88" x2="195" y2="88" stroke={V.blue} strokeWidth="1" strokeDasharray="3,3" /><polyline points="20,125 80,95 130,82 155,85 185,78 240,55 260,42" fill="none" stroke={V.amber} strokeWidth="1" strokeLinejoin="round" /><circle cx="145" cy="88" r="3" fill="none" stroke={V.green} strokeWidth="1.5" /><circle cx="175" cy="88" r="3" fill="none" stroke={V.green} strokeWidth="1.5" /></svg>, trend: 'Uptrend', level: 'Support holding', answer: 'Buy', label: 'Uptrend + support + double bottom + EMA support = Buy' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,25 50,40 80,55 100,42 120,30 130,32 145,45 155,32 175,55 200,75 230,100 260,125" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" /><line x1="90" y1="30" x2="170" y2="30" stroke={V.red} strokeWidth="1" strokeDasharray="3,3" /><polyline points="20,20 80,40 130,38 155,42 200,62 260,110" fill="none" stroke={V.amber} strokeWidth="1" strokeLinejoin="round" /></svg>, trend: 'Downtrend', level: 'Resistance rejecting', answer: 'Sell', label: 'Downtrend + resistance rejection + EMA overhead = Sell' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,68 50,74 80,65 110,78 140,66 170,75 200,68 230,74 260,70" fill="none" stroke={V.muted} strokeWidth="2" strokeLinejoin="round" /><polyline points="20,70 80,72 140,69 200,73 260,71" fill="none" stroke={V.amber} strokeWidth="1" strokeLinejoin="round" /><polyline points="20,72 80,68 140,74 200,69 260,72" fill="none" stroke="rgba(240,106,106,.6)" strokeWidth="1" strokeLinejoin="round" /></svg>, trend: 'Sideways', level: 'No clear level', answer: 'Wait', label: 'Choppy + tangled EMAs + no pattern = Wait' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,110 40,100 60,80 80,55 100,35" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" /><polyline points="100,35 115,42 130,48 145,44" fill="none" stroke={V.amber} strokeWidth="1.5" strokeLinejoin="round" /><polyline points="145,44 170,30 200,20 240,12" fill="none" stroke={V.green} strokeWidth="2" strokeLinejoin="round" /><polyline points="20,115 60,90 100,55 145,48 200,30 240,22" fill="none" stroke={V.amber} strokeWidth="1" strokeLinejoin="round" /></svg>, trend: 'Uptrend', level: 'Bull flag forming', answer: 'Buy', label: 'Uptrend + bull flag + EMA support = Buy' },
    { svg: <svg width="100%" viewBox="0 0 280 140" style={{ display: 'block' }}><rect width="280" height="140" rx="8" fill={V.surface} />{[35,70,105].map(y => <line key={y} x1="10" y1={y} x2="270" y2={y} stroke={V.borderSoft} strokeWidth="0.5" />)}<polyline points="20,120 40,100 60,55 75,90 95,80 120,20 150,80 175,90 195,55 215,90 240,125 260,130" fill="none" stroke={V.red} strokeWidth="2" strokeLinejoin="round" /><line x1="60" y1="90" x2="230" y2="90" stroke={V.blue} strokeWidth="1" strokeDasharray="3,3" /><polyline points="20,125 60,75 120,45 175,75 240,110 260,120" fill="none" stroke={V.amber} strokeWidth="1" strokeLinejoin="round" /></svg>, trend: 'Reversal', level: 'Breaking neckline', answer: 'Sell', label: 'Head & Shoulders breaking neckline + EMA turning down = Sell' },
  ]

  /* ── SESSION 3 LESSON STEPS (Trend Identification) ── */
  const session3Steps = [
    // Part 1: What is a Trend?
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>What is a Trend?</div>
        <TrendTypesDiagram />
        <LessonText>A trend is the <LessonHighlight>general direction</LessonHighlight> price is moving over time.</LessonText>
        <LessonText><LessonHighlight>Uptrend</LessonHighlight>: Price makes higher highs (HH) and higher lows (HL). Buyers are in control.</LessonText>
        <LessonText><LessonHighlight>Downtrend</LessonHighlight>: Price makes lower highs (LH) and lower lows (LL). Sellers are in control.</LessonText>
        <LessonText><LessonHighlight>Sideways</LessonHighlight>: Price bounces between a range. Neither side has control.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: Drawing Trendlines
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Drawing Trendlines</div>
        <TrendlineDiagram />
        <LessonText>Connect <LessonHighlight>2+ swing lows</LessonHighlight> for an uptrend trendline. This line acts as dynamic support.</LessonText>
        <LessonText>Connect <LessonHighlight>2+ swing highs</LessonHighlight> for a downtrend trendline. This line acts as dynamic resistance.</LessonText>
        <LessonText>The more touches a trendline has, the <LessonHighlight>stronger</LessonHighlight> and more reliable it becomes.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 3: Trend Strength + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Trend Strength</div>
        <TrendStrengthDiagram />
        <LessonText><LessonHighlight>Strong trend</LessonHighlight>: Steep angle with large, consistent moves. High conviction from buyers or sellers.</LessonText>
        <LessonText><LessonHighlight>Weak trend</LessonHighlight>: Shallow angle with small moves. The trend exists but lacks momentum.</LessonText>
        <LessonText><LessonHighlight>Broken trend</LessonHighlight>: Price breaks through the trendline. This often signals a reversal or at least a pause.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <TrendStrengthDiagram />
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Look at the right-most chart above. Is this trend strong, weak, or broken?</div>
          <QuizBtn label="Strong" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Weak" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Broken" correct={true} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! The price broke through the trendline and reversed direction. This is a broken trend.' : 'Look again at the right chart. The price breaks below the trendline and drops. That is a broken trend.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 4: Trend Reversals + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Trend Reversals</div>
        <TrendReversalDiagram />
        <LessonText>A trend reversal happens when the <LessonHighlight>pattern of highs and lows breaks</LessonHighlight>.</LessonText>
        <LessonText>Look for: a <LessonHighlight>lower high in an uptrend</LessonHighlight> = warning sign. The bulls are losing strength.</LessonText>
        <LessonText>When price then breaks the trendline, the reversal is <LessonHighlight>confirmed</LessonHighlight>. The old trend is over.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>What signals a possible trend reversal in an uptrend?</div>
          <QuizBtn label="A higher high" correct={false} onAnswer={() => {}} />
          <QuizBtn label="A lower high" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Volume increasing" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! A lower high means bulls couldn\'t push higher than the last peak. It\'s the first warning sign of a reversal.' : 'A lower high in an uptrend is the key warning sign. It means buyers are weakening and couldn\'t push past the previous peak.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice
    () => {
      const chart = trendPracticeCharts[practiceIndex]
      const allDone = practiceIndex >= trendPracticeCharts.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 4 ? '\uD83C\uDF1F' : practiceScore >= 3 ? '\uD83D\uDC4D' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: V.green }}>{practiceScore}/{trendPracticeCharts.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 4 ? 'Perfect! You can read trends like a pro.' : practiceScore >= 3 ? 'Great job! Almost there.' : practiceScore >= 2 ? 'Good start. Review the lesson and try again.' : 'Keep studying. Trend identification gets easier with practice.'}
            </div>
            <div style={{ marginTop: 24, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: V.green }}>+50 XP</div>
              <div style={{ fontSize: 12, color: V.sub, marginTop: 4 }}>Session complete!</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { setLessonComplete(true); resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Identify the Trend</div>
          <div style={{ fontSize: 12, color: V.sub, marginBottom: 12 }}>Question {practiceIndex + 1} of {trendPracticeCharts.length}</div>
          <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, marginBottom: 12 }}>
            {chart.svg}
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>What type of trend is this?</div>
          <QuizBtn label="Uptrend" correct={chart.answer === 'Uptrend'} onAnswer={() => {}} />
          <QuizBtn label="Downtrend" correct={chart.answer === 'Downtrend'} onAnswer={() => {}} />
          <QuizBtn label="Sideways" correct={chart.answer === 'Sideways'} onAnswer={() => {}} />
          <QuizBtn label="Reversal" correct={chart.answer === 'Reversal'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${chart.answer}". `}{chart.label}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < trendPracticeCharts.length - 1 ? 'Next Question' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── SESSION 4 LESSON STEPS (Moving Averages) ── */
  const session4Steps = [
    // Part 1: What is a Moving Average?
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>What is a Moving Average?</div>
        <MAIntroDiagram />
        <LessonText>A moving average <LessonHighlight>smooths out price noise</LessonHighlight> to show you the underlying trend.</LessonText>
        <LessonText><LessonHighlight>EMA 8</LessonHighlight> = fast (reacts quickly to price changes). Good for short-term signals.</LessonText>
        <LessonText><LessonHighlight>EMA 24</LessonHighlight> = medium (balanced speed). The most common trend filter.</LessonText>
        <LessonText><LessonHighlight>EMA 120</LessonHighlight> = slow (smoothest line). Shows the big-picture trend direction.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: EMA as Support/Resistance
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>EMA as Support & Resistance</div>
        <EMASupportDiagram />
        <LessonText>In an uptrend, price often bounces off the EMA like a <LessonHighlight>dynamic support</LessonHighlight> line.</LessonText>
        <LessonText>Unlike fixed S&R levels, the EMA <LessonHighlight>moves with price</LessonHighlight>, creating a rising floor.</LessonText>
        <EMAResistanceDiagram />
        <LessonText>In a downtrend, the EMA acts as <LessonHighlight>dynamic resistance</LessonHighlight>. Price rallies up to it and gets rejected.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 3: EMA Crossovers + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>EMA Crossovers</div>
        <GoldenCrossDiagram />
        <LessonText>When the fast EMA crosses <LessonHighlight>above</LessonHighlight> the slow EMA = <LessonHighlight>Golden Cross</LessonHighlight> (bullish signal).</LessonText>
        <DeathCrossDiagram />
        <LessonText>When the fast EMA crosses <LessonHighlight>below</LessonHighlight> the slow EMA = <LessonHighlight>Death Cross</LessonHighlight> (bearish signal).</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Fast EMA crosses below slow EMA. What is this called?</div>
          <QuizBtn label="Golden Cross" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Death Cross" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Bullish divergence" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! When the fast EMA drops below the slow EMA, it\'s called a Death Cross. It\'s a bearish signal.' : 'That\'s a Death Cross. The fast EMA crossing below the slow EMA signals bearish momentum.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 4: Multiple EMAs + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Multiple EMAs</div>
        <MultiEMAAlignedDiagram />
        <LessonText>When all EMAs are <LessonHighlight>aligned and spread apart</LessonHighlight> (fast on top, slow on bottom in uptrend) = strong trend.</LessonText>
        <MultiEMATangledDiagram />
        <LessonText>When EMAs are <LessonHighlight>tangled together</LessonHighlight> and crossing frequently = choppy market, no clear trend.</LessonText>
        <LessonText>Rule: Trade <LessonHighlight>with the trend</LessonHighlight> when EMAs are aligned. <LessonHighlight>Stay out</LessonHighlight> when they are tangled.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <MultiEMATangledDiagram />
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>The chart above shows tangled EMAs. Should you trade this?</div>
          <QuizBtn label="Yes, buy the dips" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Yes, short the rallies" correct={false} onAnswer={() => {}} />
          <QuizBtn label="No, stay out until trend is clear" correct={true} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! When EMAs are tangled, there is no clear trend. The best move is to wait for clarity.' : 'Tangled EMAs mean no clear trend. Trading in chop leads to whipsaws and losses. Wait for EMAs to spread apart.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice
    () => {
      const chart = emaPracticeCharts[practiceIndex]
      const allDone = practiceIndex >= emaPracticeCharts.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 4 ? '\uD83C\uDF1F' : practiceScore >= 3 ? '\uD83D\uDC4D' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: V.green }}>{practiceScore}/{emaPracticeCharts.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 4 ? 'Perfect! You understand moving averages.' : practiceScore >= 3 ? 'Great job! Almost there.' : practiceScore >= 2 ? 'Good start. Review crossovers and alignment.' : 'Keep studying. Moving averages take practice.'}
            </div>
            <div style={{ marginTop: 24, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: V.green }}>+50 XP</div>
              <div style={{ fontSize: 12, color: V.sub, marginTop: 4 }}>Session complete!</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { setLessonComplete(true); resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Read the EMAs</div>
          <div style={{ fontSize: 12, color: V.sub, marginBottom: 12 }}>Question {practiceIndex + 1} of {emaPracticeCharts.length}</div>
          <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, marginBottom: 12 }}>
            {chart.svg}
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>What do you see?</div>
          <QuizBtn label="Bullish crossover" correct={chart.answer === 'Bullish crossover'} onAnswer={() => {}} />
          <QuizBtn label="Bearish crossover" correct={chart.answer === 'Bearish crossover'} onAnswer={() => {}} />
          <QuizBtn label="Strong uptrend" correct={chart.answer === 'Strong uptrend'} onAnswer={() => {}} />
          <QuizBtn label={`Choppy \u2014 stay out`} correct={chart.answer === `Choppy \u2014 stay out`} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${chart.answer}". `}{chart.label}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < emaPracticeCharts.length - 1 ? 'Next Question' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── SESSION 5 LESSON STEPS (Pattern Recognition) ── */
  const session5Steps = [
    // Part 1: Double Top
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Double Top</div>
        <DoubleTopDiagram />
        <LessonText>Double top = price tried twice to break above a level and <LessonHighlight>failed</LessonHighlight>.</LessonText>
        <LessonText>The two peaks hit the same price zone, and the dip between them forms the <LessonHighlight>neckline</LessonHighlight> (support between the peaks).</LessonText>
        <LessonText><LessonHighlight>Bearish signal</LessonHighlight> — price likely drops after the second rejection. The pattern confirms when price breaks below the neckline.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: Double Bottom + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Double Bottom</div>
        <DoubleBottomDiagram />
        <LessonText>Double bottom = price tried twice to break below a level and <LessonHighlight>failed</LessonHighlight>.</LessonText>
        <LessonText><LessonHighlight>Bullish signal</LessonHighlight> — price likely rises after the second bounce. Confirmation comes when price breaks above the neckline.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Price hits $60K twice and bounces both times. What pattern is this?</div>
          <QuizBtn label="Double Top" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Double Bottom" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Head & Shoulders" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Price bouncing off the same low twice = Double Bottom. Bullish reversal signal.' : 'That\'s a Double Bottom. Two bounces off the same low means buyers are defending that level.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 3: Head & Shoulders
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Head & Shoulders</div>
        <HeadShouldersDiagram />
        <LessonText><LessonHighlight>Head & Shoulders</LessonHighlight> = trend exhaustion. The head is the last push before reversal.</LessonText>
        <LessonText>The left shoulder makes a high, then the <LessonHighlight>head</LessonHighlight> makes a higher high, then the right shoulder makes a <LessonHighlight>lower high</LessonHighlight> — momentum is dying.</LessonText>
        <LessonText>Break of the <LessonHighlight>neckline</LessonHighlight> confirms the reversal. This is one of the most reliable reversal patterns.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 4: Flags & Wedges + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Flags & Wedges</div>
        <BullFlagDiagram />
        <BearFlagDiagram />
        <LessonText><LessonHighlight>Flags = continuation patterns</LessonHighlight>. The trend pauses briefly, then resumes in the same direction.</LessonText>
        <LessonText>A <LessonHighlight>bull flag</LessonHighlight>: sharp up move (the pole), small pullback channel (the flag), then breakout higher.</LessonText>
        <LessonText>A <LessonHighlight>bear flag</LessonHighlight>: sharp down move (the pole), small bounce channel (the flag), then breakdown lower.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>After a sharp drop, price consolidates in a small upward channel. What is this?</div>
          <QuizBtn label="Bull Flag" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Bear Flag" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Double Bottom" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! A sharp drop followed by a small upward channel = Bear Flag. The trend will likely continue down.' : 'That\'s a Bear Flag. The sharp drop is the pole, and the small upward channel is the flag — the trend usually continues down.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice
    () => {
      const chart = patternPracticeCharts[practiceIndex]
      const allDone = practiceIndex >= patternPracticeCharts.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 4 ? '\uD83C\uDF1F' : practiceScore >= 3 ? '\uD83D\uDC4D' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: V.green }}>{practiceScore}/{patternPracticeCharts.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 5 ? 'Perfect! You can spot patterns like a pro.' : practiceScore >= 4 ? 'Great job! Almost perfect.' : practiceScore >= 3 ? 'Good work! Keep practicing pattern recognition.' : 'Keep studying. Review the patterns and try again.'}
            </div>
            <div style={{ marginTop: 24, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: V.green }}>+50 XP</div>
              <div style={{ fontSize: 12, color: V.sub, marginTop: 4 }}>Session complete!</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { setLessonComplete(true); resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Identify the Pattern</div>
          <div style={{ fontSize: 12, color: V.sub, marginBottom: 12 }}>Question {practiceIndex + 1} of {patternPracticeCharts.length}</div>
          <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, marginBottom: 12 }}>
            {chart.svg}
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>What pattern do you see?</div>
          <QuizBtn label="Double Top" correct={chart.answer === 'Double Top'} onAnswer={() => {}} />
          <QuizBtn label="Double Bottom" correct={chart.answer === 'Double Bottom'} onAnswer={() => {}} />
          <QuizBtn label="Head & Shoulders" correct={chart.answer === 'Head & Shoulders'} onAnswer={() => {}} />
          <QuizBtn label="Bull Flag" correct={chart.answer === 'Bull Flag'} onAnswer={() => {}} />
          <QuizBtn label="Bear Flag" correct={chart.answer === 'Bear Flag'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${chart.answer}". `}{chart.label}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < patternPracticeCharts.length - 1 ? 'Next Question' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── SESSION 6 LESSON STEPS (Putting It All Together) ── */
  const session6Steps = [
    // Part 1: Full Chart Analysis
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Full Chart Analysis</div>
        <FullChartDiagram />
        <LessonText>Now you combine everything: <LessonHighlight>trend, S&R, EMAs, and patterns</LessonHighlight>.</LessonText>
        <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 12, padding: 14, margin: '12px 0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: V.green }}>The 4-Step Framework</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><span style={{ color: V.green, fontWeight: 700 }}>1.</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>What is the <b style={{ color: V.text }}>trend</b>? (Up / Down / Sideways)</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><span style={{ color: V.green, fontWeight: 700 }}>2.</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Where are <b style={{ color: V.text }}>key levels</b>? (Support / Resistance)</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><span style={{ color: V.green, fontWeight: 700 }}>3.</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>What do <b style={{ color: V.text }}>EMAs</b> say? (Aligned / Tangled / Cross)</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: V.green, fontWeight: 700 }}>4.</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Any <b style={{ color: V.text }}>patterns</b>? (Double top/bottom, H&S, Flag)</span></div>
        </div>
        <LessonText>When multiple signals <LessonHighlight>align</LessonHighlight>, confidence goes up. When they conflict, stay cautious.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: Bull Scenario + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Bull Scenario</div>
        <BullScenarioDiagram />
        <LessonText>Multiple signals align = <LessonHighlight>high confidence</LessonHighlight>.</LessonText>
        <LessonText>Trend: <LessonHighlight>up</LessonHighlight>. Support: <LessonHighlight>holding</LessonHighlight>. EMA: <LessonHighlight>above</LessonHighlight>. Pattern: <LessonHighlight>double bottom</LessonHighlight> = BUY signal.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Trend is up, price is at EMA support, and you see a double bottom. What do you do?</div>
          <QuizBtn label="Buy" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Sell" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Wait" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Uptrend + support holding + EMA support + double bottom = all signals align for a Buy.' : 'With uptrend, support holding, EMA support, and a double bottom, all signals align bullish — the answer is Buy.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 3: Bear Scenario + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Bear Scenario</div>
        <BearScenarioDiagram />
        <LessonText>Trend: <LessonHighlight>down</LessonHighlight>. Resistance: <LessonHighlight>rejecting</LessonHighlight>. EMA: <LessonHighlight>below</LessonHighlight>. Pattern: <LessonHighlight>H&S</LessonHighlight> = SELL signal.</LessonText>
        <LessonText>When all the evidence points in the same direction, the trade has an edge.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <BearScenarioDiagram />
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Downtrend, price rejected at resistance, EMA overhead, H&S pattern. What do you do?</div>
          <QuizBtn label="Buy" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Sell" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Wait" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! All bearish signals align — downtrend, resistance, EMA overhead, H&S = Sell.' : 'Every signal is bearish here — downtrend, resistance rejection, EMA overhead, and Head & Shoulders. The answer is Sell.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 4: No-Trade Scenario + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>No-Trade Scenario</div>
        <NoTradeDiagram />
        <LessonText>Not every chart has a trade. <LessonHighlight>Recognizing "no setup" is a skill</LessonHighlight>.</LessonText>
        <LessonText>Choppy market + tangled EMAs + no pattern = <LessonHighlight>WAIT</LessonHighlight>. The best traders know when to do nothing.</LessonText>
        <LessonText>Forcing trades in messy conditions is how accounts blow up. <LessonHighlight>Patience is alpha</LessonHighlight>.</LessonText>
        <div style={{ marginTop: 20, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>EMAs are tangled, no clear trend, price in a tight range. What do you do?</div>
          <QuizBtn label="Buy the bottom of the range" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Sell the top of the range" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Wait / No trade" correct={true} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! No clear trend, tangled EMAs, no pattern — the right move is to wait. Discipline wins.' : 'When there\'s no clear setup, the correct answer is always Wait. Trading without an edge is gambling.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Final Exam
    () => {
      const scenario = finalExamScenarios[practiceIndex]
      const allDone = practiceIndex >= finalExamScenarios.length
      if (allDone) {
        const passed = practiceScore >= 4
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{passed ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: passed ? V.green : V.amber }}>{practiceScore}/5 Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 5 ? 'Perfect score! You\'re ready for real charts.' : practiceScore === 4 ? 'Great job! You passed the final exam.' : practiceScore === 3 ? 'Close! Review the lessons and try again.' : 'Keep studying. You need 4/5 to pass.'}
            </div>
            {passed ? (
              <div style={{ marginTop: 24, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: V.green }}>Track Complete! +100 XP</div>
                <div style={{ fontSize: 12, color: V.sub, marginTop: 4 }}>Chart Reading track finished!</div>
              </div>
            ) : (
              <div style={{ marginTop: 24, background: 'rgba(240,178,50,.10)', border: '1px solid rgba(240,178,50,.3)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: V.amber }}>Review needed</div>
                <div style={{ fontSize: 12, color: V.sub, marginTop: 4 }}>You need 4/5 correct to complete the track. Try again!</div>
              </div>
            )}
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { if (passed) setLessonComplete(true); resetLesson(); setSelectedSession(null) }}>
              {passed ? 'Done' : 'Try Again'}
            </button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — FINAL EXAM</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Chart Scenario {practiceIndex + 1}/5</div>
          <div style={{ fontSize: 12, color: V.sub, marginBottom: 12 }}>Identify the trend, key level, and correct action</div>
          <div style={{ padding: 16, background: V.surface2, borderRadius: 13, border: `1px solid ${V.borderSoft}`, marginBottom: 12 }}>
            {scenario.svg}
          </div>
          <div style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 11, color: V.sub, fontWeight: 600 }}>TREND: </span><span style={{ fontSize: 12, color: V.text, fontWeight: 600 }}>{scenario.trend}</span>
            <span style={{ fontSize: 11, color: V.sub, fontWeight: 600, marginLeft: 12 }}>LEVEL: </span><span style={{ fontSize: 12, color: V.text, fontWeight: 600 }}>{scenario.level}</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>What is the correct action?</div>
          <QuizBtn label="Buy" correct={scenario.answer === 'Buy'} onAnswer={() => {}} />
          <QuizBtn label="Sell" correct={scenario.answer === 'Sell'} onAnswer={() => {}} />
          <QuizBtn label="Wait" correct={scenario.answer === 'Wait'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${scenario.answer}". `}{scenario.label}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < finalExamScenarios.length - 1 ? 'Next Scenario' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ════════════════════════════════════════════════════════════════
     TRACK 2: DIP ANALYSIS — SVG DIAGRAMS
     ════════════════════════════════════════════════════════════════ */

  /* ── SVG: Dip pattern (5-10% drop, quick recovery) ── */
  const DipSvg = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      <text x="20" y="22" fill={V.sub} fontSize="9" fontFamily="Inter">PRICE</text>
      {/* Uptrend line */}
      <polyline points="20,120 60,105 100,95 130,90 150,85 160,110 170,115 175,105 185,95 200,80 230,70 270,55 300,45" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Dip area highlight */}
      <rect x="140" y="78" width="55" height="44" rx="6" fill="rgba(240,178,50,.08)" stroke={V.amber} strokeWidth="1" strokeDasharray="4" />
      <text x="150" y="136" fill={V.amber} fontSize="10" fontWeight="600" fontFamily="Inter">-8%</text>
      {/* Recovery arrow */}
      <path d="M195,105 L195,85" stroke={V.green} strokeWidth="1.5" markerEnd="url(#arrowG2)" />
      <defs><marker id="arrowG2" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0,6 L3,0 L6,6" fill={V.green} /></marker></defs>
      <text x="200" y="90" fill={V.green} fontSize="9" fontWeight="600">Recovery</text>
      <text x="90" y="170" fill={V.sub} fontSize="10" fontFamily="Inter">Recovers in days to weeks</text>
    </svg>
  )

  /* ── SVG: Crash pattern (30-50% drop, slow/no recovery) ── */
  const CrashSvg = () => (
    <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="180" rx="10" fill={V.surface} />
      <text x="20" y="22" fill={V.sub} fontSize="9" fontFamily="Inter">PRICE</text>
      {/* Sharp decline */}
      <polyline points="20,40 50,38 80,42 100,45 115,50 125,65 130,90 133,110 136,130 140,145 160,148 180,150 200,148 220,145 240,142 260,140 280,138 300,136" fill="none" stroke={V.red} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Drop zone */}
      <rect x="105" y="35" width="50" height="120" rx="6" fill="rgba(240,106,106,.08)" stroke={V.red} strokeWidth="1" strokeDasharray="4" />
      <text x="112" y="165" fill={V.red} fontSize="10" fontWeight="600" fontFamily="Inter">-42%</text>
      {/* Flat/slow area */}
      <text x="180" y="165" fill={V.sub} fontSize="10" fontFamily="Inter">Months to recover (if ever)</text>
    </svg>
  )

  /* ── SVG: Side by side V-shape vs L-shape ── */
  const DipVsCrashSvg = () => (
    <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="200" rx="10" fill={V.surface} />
      {/* Left: V-shape dip */}
      <text x="55" y="20" fill={V.green} fontSize="11" fontWeight="700" fontFamily="Inter">DIP (V-shape)</text>
      <polyline points="20,60 45,55 65,50 80,48 95,65 100,78 105,65 115,50 130,42 145,38" fill="none" stroke={V.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="70" y="95" fill={V.sub} fontSize="9" fontFamily="Inter">Quick recovery</text>
      {/* Right: L-shape crash */}
      <text x="215" y="20" fill={V.red} fontSize="11" fontWeight="700" fontFamily="Inter">CRASH (L-shape)</text>
      <polyline points="175,40 195,42 205,55 210,80 213,110 218,130 230,135 250,132 270,130 290,128 300,127" fill="none" stroke={V.red} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="220" y="155" fill={V.sub} fontSize="9" fontFamily="Inter">Slow/no recovery</text>
      {/* Comparison table */}
      <line x1="20" y1="115" x2="150" y2="115" stroke={V.borderSoft} strokeWidth="0.5" />
      <text x="30" y="132" fill={V.sub} fontSize="9">Volume: moderate</text>
      <text x="30" y="146" fill={V.sub} fontSize="9">Duration: days</text>
      <text x="30" y="160" fill={V.sub} fontSize="9">Recovery: quick</text>
      <line x1="175" y1="160" x2="300" y2="160" stroke={V.borderSoft} strokeWidth="0.5" />
      <text x="185" y="175" fill={V.sub} fontSize="9">Volume: extreme</text>
      <text x="185" y="189" fill={V.sub} fontSize="9">Duration: months</text>
    </svg>
  )

  /* ── SVG: Warning signs of a crash ── */
  const CrashWarningSvg = () => (
    <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="200" rx="10" fill={V.surface} />
      <text x="20" y="22" fill={V.amber} fontSize="11" fontWeight="700" fontFamily="Inter">Warning Signs</text>
      {/* Support line breaking */}
      <line x1="20" y1="80" x2="200" y2="80" stroke={V.muted} strokeWidth="1" strokeDasharray="4" />
      <text x="205" y="83" fill={V.muted} fontSize="9">Support</text>
      <polyline points="20,60 50,65 80,70 110,75 130,78 145,85 155,100 165,120 175,135" fill="none" stroke={V.red} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="155" y="155" fill={V.red} fontSize="9" fontWeight="600">Break!</text>
      {/* Volume bars */}
      <rect x="30" y="170" width="12" height="15" rx="2" fill="rgba(64,195,82,.3)" />
      <rect x="50" y="165" width="12" height="20" rx="2" fill="rgba(64,195,82,.3)" />
      <rect x="70" y="168" width="12" height="17" rx="2" fill="rgba(64,195,82,.3)" />
      <rect x="90" y="163" width="12" height="22" rx="2" fill="rgba(64,195,82,.3)" />
      <rect x="130" y="110" width="12" height="75" rx="2" fill="rgba(240,106,106,.5)" />
      <rect x="150" y="100" width="12" height="85" rx="2" fill="rgba(240,106,106,.7)" />
      <text x="125" y="98" fill={V.red} fontSize="8" fontWeight="600">5x volume!</text>
      {/* Warning list */}
      <text x="205" y="40" fill={V.amber} fontSize="9" fontFamily="Inter">1. Key support breaks</text>
      <text x="205" y="58" fill={V.amber} fontSize="9" fontFamily="Inter">2. Volume spikes 5x+</text>
      <text x="205" y="76" fill={V.amber} fontSize="9" fontFamily="Inter">3. All coins drop together</text>
      <text x="205" y="94" fill={V.amber} fontSize="9" fontFamily="Inter">4. Alts drop harder than BTC</text>
    </svg>
  )

  /* ── SVG: Historical dip chart template ── */
  const HistDipSvg = ({ label, from, to, recovery, points, color = V.green }: { label: string; from: string; to: string; recovery: string; points: string; color?: string }) => (
    <svg width="100%" viewBox="0 0 320 160" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="160" rx="10" fill={V.surface} />
      <text x="20" y="20" fill={V.sub} fontSize="10" fontWeight="600" fontFamily="Inter">{label}</text>
      <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="20" y="145" fill={V.sub} fontSize="9" fontFamily="Inter">{from} → {to}</text>
      <text x="220" y="145" fill={V.green} fontSize="9" fontWeight="600" fontFamily="Inter">{recovery}</text>
    </svg>
  )

  /* ── SVG: V-Shape Recovery ── */
  const VShapeSvg = () => (
    <svg width="100%" viewBox="0 0 320 160" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="160" rx="10" fill={V.surface} />
      <text x="110" y="20" fill={V.green} fontSize="11" fontWeight="700" fontFamily="Inter">V-Shape Recovery</text>
      <polyline points="30,45 60,48 90,50 110,55 130,75 145,110 155,115 160,105 170,80 185,60 210,48 240,42 270,38 300,35" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="100" y="145" fill={V.sub} fontSize="10" fontFamily="Inter">Sharp drop, immediate bounce back</text>
    </svg>
  )

  /* ── SVG: U-Shape Recovery ── */
  const UShapeSvg = () => (
    <svg width="100%" viewBox="0 0 320 160" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="160" rx="10" fill={V.surface} />
      <text x="110" y="20" fill={V.blue} fontSize="11" fontWeight="700" fontFamily="Inter">U-Shape Recovery</text>
      <polyline points="30,45 55,48 75,55 90,70 100,90 108,105 120,112 140,115 160,114 180,112 200,105 220,92 240,75 260,60 280,50 300,44" fill="none" stroke={V.blue} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="90" y="145" fill={V.sub} fontSize="10" fontFamily="Inter">Drop, flat bottom, gradual recovery</text>
    </svg>
  )

  /* ── SVG: L-Shape (No Recovery) ── */
  const LShapeSvg = () => (
    <svg width="100%" viewBox="0 0 320 160" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="160" rx="10" fill={V.surface} />
      <text x="100" y="20" fill={V.red} fontSize="11" fontWeight="700" fontFamily="Inter">L-Shape (No Recovery)</text>
      <polyline points="30,40 55,42 75,50 90,65 100,85 108,105 115,115 130,118 150,120 170,119 190,120 210,118 230,120 250,119 270,120 300,119" fill="none" stroke={V.red} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="100" y="145" fill={V.sub} fontSize="10" fontFamily="Inter">Drop then sideways — structural break</text>
    </svg>
  )

  /* ── SVG: W-Shape (Double Bottom) ── */
  const WShapeSvg = () => (
    <svg width="100%" viewBox="0 0 320 160" style={{ display: 'block', margin: '12px 0' }}>
      <rect width="320" height="160" rx="10" fill={V.surface} />
      <text x="95" y="20" fill={V.amber} fontSize="11" fontWeight="700" fontFamily="Inter">W-Shape (Double Bottom)</text>
      <polyline points="30,45 55,50 70,60 85,80 95,100 105,110 115,100 130,80 145,70 155,65 165,75 180,95 190,108 200,100 215,80 235,60 260,48 290,42" fill="none" stroke={V.amber} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Bottom markers */}
      <line x1="105" y1="112" x2="105" y2="125" stroke={V.muted} strokeWidth="1" strokeDasharray="3" />
      <line x1="190" y1="110" x2="190" y2="125" stroke={V.muted} strokeWidth="1" strokeDasharray="3" />
      <text x="100" y="135" fill={V.sub} fontSize="8">1st</text>
      <text x="185" y="135" fill={V.sub} fontSize="8">2nd</text>
      <text x="80" y="150" fill={V.sub} fontSize="10" fontFamily="Inter">Tests the low twice before recovering</text>
    </svg>
  )

  /* ════════════════════════════════════════════════════════════════
     TRACK 2: DIP ANALYSIS — SESSION STEP ARRAYS
     ════════════════════════════════════════════════════════════════ */

  /* ── TRACK 2 SESSION 1: Dip vs Crash ── */
  const dip1Steps = [
    // Part 1: Defining a Dip
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Defining a Dip</div>
        <DipSvg />
        <LessonText>A dip is a <LessonHighlight>temporary pullback</LessonHighlight> in an uptrend. Typically a 5-15% drop that recovers within 1-2 weeks.</LessonText>
        <LessonText>Dips are <LessonHighlight>normal and healthy</LessonHighlight>. They let new buyers enter and reset overheated momentum.</LessonText>
        <LessonText>BTC has dipped 10%+ dozens of times in every bull market and continued higher after each one.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: Defining a Crash
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Defining a Crash</div>
        <CrashSvg />
        <LessonText>A crash is a <LessonHighlight>structural breakdown</LessonHighlight>. 30%+ drop that may take months or years to recover.</LessonText>
        <LessonText>Crashes are driven by <LessonHighlight>systemic events</LessonHighlight>: exchange collapses, regulatory bans, macro panic, or leverage blowups.</LessonText>
        <LessonText>The difference matters because your <LessonHighlight>response</LessonHighlight> should be completely different. Buying dips is smart. Buying crashes can wreck you.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 3: Key Differences + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Key Differences</div>
        <DipVsCrashSvg />
        {/* Comparison table */}
        <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 12, padding: 14, margin: '12px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, fontSize: 11 }}>
            <div style={{ color: V.muted, fontWeight: 600 }}>Metric</div>
            <div style={{ color: V.green, fontWeight: 700, textAlign: 'center' }}>Dip</div>
            <div style={{ color: V.red, fontWeight: 700, textAlign: 'center' }}>Crash</div>
            <div style={{ color: V.sub }}>Volume</div>
            <div style={{ color: '#c6cdd4', textAlign: 'center' }}>Moderate</div>
            <div style={{ color: '#c6cdd4', textAlign: 'center' }}>Extreme</div>
            <div style={{ color: V.sub }}>Duration</div>
            <div style={{ color: '#c6cdd4', textAlign: 'center' }}>Days</div>
            <div style={{ color: '#c6cdd4', textAlign: 'center' }}>Months</div>
            <div style={{ color: V.sub }}>Recovery</div>
            <div style={{ color: '#c6cdd4', textAlign: 'center' }}>Quick</div>
            <div style={{ color: '#c6cdd4', textAlign: 'center' }}>Slow/None</div>
            <div style={{ color: V.sub }}>Depth</div>
            <div style={{ color: '#c6cdd4', textAlign: 'center' }}>5-15%</div>
            <div style={{ color: '#c6cdd4', textAlign: 'center' }}>30%+</div>
          </div>
        </div>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Price drops 8% over 3 days with normal volume. Dip or crash?</div>
          <QuizBtn label="Dip" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Crash" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! 8% drop with normal volume over a few days = classic dip. Nothing to panic about.' : 'An 8% drop with normal volume over 3 days is a dip, not a crash. Crashes involve extreme volume and much larger drops.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 4: How to Tell Early + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>How to Tell Early</div>
        <CrashWarningSvg />
        <LessonText>If BTC drops AND alts drop harder AND volume explodes = <LessonHighlight>likely crash, not dip</LessonHighlight>.</LessonText>
        <LessonText>Key warning signs: breaking <LessonHighlight>key support levels</LessonHighlight>, volume spike 5x+ normal, multiple coins dropping together.</LessonText>
        <LessonText>In a dip, BTC drops but alts hold relatively well. In a crash, <LessonHighlight>everything correlates to 1</LessonHighlight>.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>BTC drops 12%, alts drop 30%, volume is 10x normal. What is this?</div>
          <QuizBtn label="A healthy dip" correct={false} onAnswer={() => {}} />
          <QuizBtn label="A crash / structural breakdown" correct={true} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Alts dropping 2-3x harder than BTC with 10x volume = crash signals. This is not a buy-the-dip moment.' : 'When alts drop much harder than BTC and volume is 10x normal, this is a crash, not a dip. Do not buy blindly.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice
    () => {
      const scenarios = [
        { desc: 'BTC drops 6% over 2 days. Volume is slightly above average. Alts are flat.', answer: 'Dip', explain: 'Small drop, normal volume, alts unaffected = textbook dip.' },
        { desc: 'BTC drops 35% in a week. ETH drops 50%. Volume is 8x normal. Major exchange goes bankrupt.', answer: 'Crash', explain: 'Massive drop with extreme volume and systemic catalyst = crash.' },
        { desc: 'BTC drops 10% after making a new all-time high. Volume is moderate. Alts barely move.', answer: 'Dip', explain: 'Post-ATH pullback with moderate volume = healthy dip.' },
        { desc: 'BTC drops 28% in 3 days. All top-50 coins are down 40%+. Social media is in panic.', answer: 'Crash', explain: '28% in 3 days with everything correlated and panic = crash.' },
      ]
      const scenario = scenarios[practiceIndex]
      const allDone = practiceIndex >= scenarios.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 3 ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: practiceScore >= 3 ? V.green : V.amber }}>{practiceScore}/{scenarios.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 4 ? 'Perfect! You can tell dips from crashes.' : practiceScore === 3 ? 'Great job! You understand the difference.' : 'Review the material and try again.'}
            </div>
            <div style={{ marginTop: 20, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: V.green }}>Session Complete! +25 XP</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Scenario {practiceIndex + 1}/{scenarios.length}</div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4' }}>{scenario.desc}</div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Dip or Crash?</div>
          <QuizBtn label="Dip" correct={scenario.answer === 'Dip'} onAnswer={() => {}} />
          <QuizBtn label="Crash" correct={scenario.answer === 'Crash'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${scenario.answer}". `}{scenario.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < scenarios.length - 1 ? 'Next Scenario' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── TRACK 2 SESSION 2: Historical BTC Dips 2023-2024 ── */
  const dip2Steps = [
    // Part 1: March 2023 Banking Crisis
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>March 2023: Banking Crisis Dip</div>
        <HistDipSvg label="BTC Mar 2023" from="$28K" to="$20K" recovery="Recovered in ~2 months" points="20,50 50,52 70,55 90,60 110,70 125,90 135,105 145,110 160,108 180,100 200,90 220,75 250,60 280,50 300,45" color={V.green} />
        <LessonText>Silicon Valley Bank collapsed, triggering a <LessonHighlight>25% BTC dip</LessonHighlight> from ~$28K to ~$20K.</LessonText>
        <LessonText>Despite the fear, BTC recovered within <LessonHighlight>2 months</LessonHighlight>. The banking crisis actually reinforced the "be your own bank" narrative.</LessonText>
        <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 12, padding: 14, margin: '12px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: V.green, marginBottom: 6 }}>Key Stats</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, fontSize: 11 }}>
            <div><span style={{ color: V.sub }}>Depth:</span> <span style={{ color: V.text, fontWeight: 600 }}>-25%</span></div>
            <div><span style={{ color: V.sub }}>Duration:</span> <span style={{ color: V.text, fontWeight: 600 }}>~3 wks</span></div>
            <div><span style={{ color: V.sub }}>Recovery:</span> <span style={{ color: V.green, fontWeight: 600 }}>~2 mo</span></div>
          </div>
        </div>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: August 2023 Summer Dip
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>August 2023: Summer Pullback</div>
        <HistDipSvg label="BTC Aug 2023" from="$30K" to="$25K" recovery="Recovered in ~3 weeks" points="20,45 50,48 80,50 100,55 120,65 135,80 145,90 155,88 170,78 190,65 210,55 240,48 270,44 300,42" color={V.green} />
        <LessonText>A <LessonHighlight>low-volume summer dip</LessonHighlight> from ~$30K to ~$25K. No major catalyst, just seasonal weakness.</LessonText>
        <LessonText>Volume was below average during the decline = <LessonHighlight>no panic</LessonHighlight>. This is a textbook dip to buy.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Was this a dip or crash based on the recovery pattern?</div>
          <QuizBtn label="Dip — V-shape recovery with low volume" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Crash — took too long to recover" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Low volume, quick V-shape recovery = textbook dip.' : 'This was a dip. Low volume and quick recovery are hallmarks of a healthy pullback.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 3: Jan 2024 ETF Sell-the-News
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>January 2024: ETF Sell-the-News</div>
        <HistDipSvg label="BTC Jan 2024" from="$49K" to="$38K" recovery="Recovered + new ATH in 2 months" points="20,80 40,70 55,55 65,42 75,38 80,35 85,55 95,70 105,85 115,90 130,88 145,82 165,70 185,58 210,48 240,40 270,35 300,30" color={V.green} />
        <LessonText>BTC <LessonHighlight>pumped to $49K</LessonHighlight> on the spot ETF approval, then immediately dipped to $38K. Classic <LessonHighlight>sell-the-news</LessonHighlight> event.</LessonText>
        <LessonText>This pattern is predictable: big event gets priced in during the run-up, then profit-taking causes a dip. The trend continues after.</LessonText>
        <LessonText>Lesson: <LessonHighlight>Don't FOMO into catalysts</LessonHighlight>. Wait for the inevitable dip after the event.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 4: April 2024 Pre-Halving Dip + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>April 2024: Pre-Halving Dip</div>
        <HistDipSvg label="BTC Apr 2024" from="$73K" to="$56K" recovery="Strong recovery post-halving" points="20,30 40,32 55,35 70,40 85,50 95,62 105,78 115,90 125,95 140,92 155,85 175,72 195,60 220,50 250,42 280,35 300,30" color={V.green} />
        <LessonText>BTC dropped from its ATH of <LessonHighlight>$73K to $56K</LessonHighlight> — a 23% pullback right before the halving.</LessonText>
        <LessonText>Historical pattern: BTC often dips before halvings as traders take profits ahead of the event, then rallies after.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>A 23% drop before a known catalyst (halving). How should you treat this?</div>
          <QuizBtn label="Panic sell — it's crashing" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Dip-buy opportunity — catalyst is bullish" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Ignore it completely" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! A dip before a historically bullish catalyst = opportunity. The halving reduces supply, which is fundamentally positive.' : 'With a bullish catalyst approaching (halving reduces supply), a 23% dip is an opportunity, not a reason to panic.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice
    () => {
      const scenarios = [
        { desc: 'March 2023 — SVB collapse. BTC drops 25%, recovers in 2 months.', event: 'Banking Crisis', answer: 'Dip', explain: 'Despite the scary catalyst, BTC recovered quickly. The banking narrative actually helped crypto.' },
        { desc: 'January 2024 — ETF approved. BTC pumps to $49K then drops to $38K.', event: 'ETF Launch', answer: 'Sell-the-news dip', explain: 'Classic sell-the-news. The event was priced in, smart money sold into the hype.' },
        { desc: 'April 2024 — BTC drops 23% from $73K ATH before halving.', event: 'Pre-Halving', answer: 'Pre-catalyst dip', explain: 'Profit-taking before a known event. Historically, post-halving rallies follow.' },
      ]
      const scenario = scenarios[practiceIndex]
      const allDone = practiceIndex >= scenarios.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 2 ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: practiceScore >= 2 ? V.green : V.amber }}>{practiceScore}/{scenarios.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 3 ? 'Perfect! You know your BTC dip history.' : practiceScore === 2 ? 'Good! You understand the key events.' : 'Review the historical dips and try again.'}
            </div>
            <div style={{ marginTop: 20, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: V.green }}>Session Complete! +25 XP</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Match the Dip {practiceIndex + 1}/{scenarios.length}</div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: V.amber, marginBottom: 6 }}>{scenario.event}</div>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4' }}>{scenario.desc}</div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>What type of dip is this?</div>
          <QuizBtn label="Dip" correct={scenario.answer === 'Dip'} onAnswer={() => {}} />
          <QuizBtn label="Sell-the-news dip" correct={scenario.answer === 'Sell-the-news dip'} onAnswer={() => {}} />
          <QuizBtn label="Pre-catalyst dip" correct={scenario.answer === 'Pre-catalyst dip'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${scenario.answer}". `}{scenario.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < scenarios.length - 1 ? 'Next Event' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── TRACK 2 SESSION 3: Historical BTC Dips 2025-2026 ── */
  const dip3Steps = [
    // Part 1: 2025 Q1 Correction
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>2025 Q1 Correction</div>
        <HistDipSvg label="BTC Q1 2025" from="Post-halving high" to="Correction low" recovery="Recovered as macro stabilized" points="20,35 45,38 65,42 85,50 100,62 115,78 125,85 140,82 160,75 180,65 200,55 225,48 250,42 280,38 300,35" color={V.amber} />
        <LessonText>After the post-halving rally, BTC saw a <LessonHighlight>meaningful correction</LessonHighlight> in early 2025 as macro uncertainty increased.</LessonText>
        <LessonText>Key lesson: even in bull markets, <LessonHighlight>corrections of 20-30%</LessonHighlight> are normal. They reset sentiment and build stronger support.</LessonText>
        <LessonText>Traders who understood this as a dip (not a crash) were rewarded as BTC resumed its uptrend.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: 2025 Summer Seasonality
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>2025 Summer Dip</div>
        <HistDipSvg label="BTC Summer 2025" from="Spring high" to="Summer low" recovery="Seasonal pattern" points="20,40 40,42 60,48 80,55 100,60 115,68 130,75 145,80 160,82 180,78 200,70 220,62 245,55 270,48 300,42" color={V.blue} />
        <LessonText>Crypto markets often weaken in summer. <LessonHighlight>Seasonal patterns</LessonHighlight> are real — lower volume + vacation mode = drifting prices.</LessonText>
        <LessonText>"Sell in May and go away" isn't just a stock market saying. BTC has historically <LessonHighlight>underperformed in Q3</LessonHighlight> compared to Q4.</LessonText>
        <LessonText>Smart traders use summer dips to <LessonHighlight>accumulate before Q4</LessonHighlight>, which is historically BTC's strongest quarter.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 3: 2026 Recent Activity
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>2026 Recent Activity</div>
        <HistDipSvg label="BTC 2026 YTD" from="Jan 2026" to="Current" recovery="Ongoing" points="20,60 40,55 60,48 80,45 100,42 115,40 130,38 145,42 160,48 175,52 190,48 205,44 220,40 240,38 260,42 280,40 300,38" color={V.green} />
        <LessonText>As of mid-2026, BTC continues to show its characteristic <LessonHighlight>staircase pattern</LessonHighlight> — rally, dip, consolidate, rally higher.</LessonText>
        <LessonText>The market has matured significantly with institutional adoption. Dips tend to be <LessonHighlight>shallower and shorter</LessonHighlight> than in previous cycles.</LessonText>
        <LessonText>Current context matters: use the dip framework from this track to evaluate <LessonHighlight>any new pullback in real-time</LessonHighlight>.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 4: Patterns Across All Dips + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Patterns Across All Dips</div>
        <svg width="100%" viewBox="0 0 320 160" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="160" rx="10" fill={V.surface} />
          <text x="80" y="22" fill={V.green} fontSize="11" fontWeight="700" fontFamily="Inter">Average BTC Dip Profile</text>
          {/* Average dip shape */}
          <polyline points="30,55 70,58 100,65 130,80 155,95 170,100 185,92 210,78 240,65 270,55 300,50" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Stats */}
          <text x="40" y="130" fill={V.sub} fontSize="10" fontFamily="Inter">Avg depth: 15-25%</text>
          <text x="170" y="130" fill={V.sub} fontSize="10" fontFamily="Inter">Avg recovery: 2-8 weeks</text>
          <text x="80" y="148" fill={V.green} fontSize="10" fontWeight="600" fontFamily="Inter">Bull market dip profile</text>
        </svg>
        <LessonText>BTC dips in bull markets <LessonHighlight>average 15-25%</LessonHighlight> and recover within <LessonHighlight>2-8 weeks</LessonHighlight>.</LessonText>
        <LessonText>Each cycle, dips get slightly shallower as the market matures and institutional buyers step in earlier.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Based on historical data, what is the average BTC dip recovery time in bull markets?</div>
          <QuizBtn label="2-3 days" correct={false} onAnswer={() => {}} />
          <QuizBtn label="2-8 weeks" correct={true} onAnswer={() => {}} />
          <QuizBtn label="6-12 months" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! BTC bull market dips typically recover within 2-8 weeks. Patience pays.' : 'Historical data shows BTC bull market dips recover in 2-8 weeks on average. Not days, not months.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Timeline Practice
    () => {
      const scenarios = [
        { event: 'SVB bank collapse triggers crypto fear', answer: 'March 2023', explain: 'Silicon Valley Bank collapse in March 2023 caused a 25% BTC dip.' },
        { event: 'Spot BTC ETF approved, price pumps then dumps', answer: 'January 2024', explain: 'The ETF sell-the-news event happened in January 2024.' },
        { event: 'BTC drops 23% from ATH before the halving', answer: 'April 2024', explain: 'The pre-halving dip from $73K to $56K was in April 2024.' },
      ]
      const scenario = scenarios[practiceIndex]
      const allDone = practiceIndex >= scenarios.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 2 ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: practiceScore >= 2 ? V.green : V.amber }}>{practiceScore}/{scenarios.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 3 ? 'Perfect! You know your timeline.' : practiceScore === 2 ? 'Good job! Most events matched.' : 'Review the timeline and try again.'}
            </div>
            <div style={{ marginTop: 20, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: V.green }}>Session Complete! +25 XP</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Timeline Quiz {practiceIndex + 1}/{scenarios.length}</div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4' }}>{scenario.event}</div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>When did this happen?</div>
          <QuizBtn label="March 2023" correct={scenario.answer === 'March 2023'} onAnswer={() => {}} />
          <QuizBtn label="January 2024" correct={scenario.answer === 'January 2024'} onAnswer={() => {}} />
          <QuizBtn label="April 2024" correct={scenario.answer === 'April 2024'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${scenario.answer}". `}{scenario.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < scenarios.length - 1 ? 'Next Event' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── TRACK 2 SESSION 4: Recovery Patterns ── */
  const dip4Steps = [
    // Part 1: V-Shape Recovery
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>V-Shape Recovery</div>
        <VShapeSvg />
        <LessonText>V-shape = <LessonHighlight>strong buying pressure</LessonHighlight>. The dip gets bought aggressively and price snaps right back.</LessonText>
        <LessonText>Usually happens when <LessonHighlight>fundamentals are unchanged</LessonHighlight>. The drop was caused by a temporary fear, not a real problem.</LessonText>
        <LessonText>V-shapes are the <LessonHighlight>hardest to trade</LessonHighlight> because they recover so fast you barely have time to buy the dip.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: U-Shape Recovery
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>U-Shape Recovery</div>
        <UShapeSvg />
        <LessonText>U-shape = the market needs <LessonHighlight>time to digest</LessonHighlight> the drop. Price bottoms, consolidates, then gradually recovers.</LessonText>
        <LessonText>This is the <LessonHighlight>most tradeable pattern</LessonHighlight>. You have time to analyze, enter, and set up properly during the flat bottom period.</LessonText>
        <LessonText>Look for volume drying up at the bottom = <LessonHighlight>sellers exhausted</LessonHighlight>. Then volume picking up on the recovery = buyers stepping in.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 3: L-Shape (No Recovery)
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>L-Shape (No Recovery)</div>
        <LShapeSvg />
        <LessonText>L-shape = the drop was <LessonHighlight>structural</LessonHighlight>. No bounce. This is what crashes look like after the dust settles.</LessonText>
        <LessonText>Common after: exchange collapses (FTX), regulatory bans, or fundamental narrative breaks.</LessonText>
        <LessonText>The key warning: <LessonHighlight>if price hasn't bounced after 4-6 weeks</LessonHighlight>, it's probably not going to. Cut losses and reassess.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 4: W-Shape (Double Bottom) + Quiz
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>W-Shape (Double Bottom)</div>
        <WShapeSvg />
        <LessonText>W-shape = market <LessonHighlight>tests the low twice</LessonHighlight> before recovering. Common and very tradeable.</LessonText>
        <LessonText>The second test of the low is your <LessonHighlight>confirmation signal</LessonHighlight>. If price holds the same level, it's a strong support.</LessonText>
        <LessonText>Entry: buy on the <LessonHighlight>second bounce</LessonHighlight> with a stop just below the double bottom level.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Price drops to $60K, bounces to $64K, drops back to $60K, then rallies. What recovery pattern is this?</div>
          <QuizBtn label="V-Shape" correct={false} onAnswer={() => {}} />
          <QuizBtn label="U-Shape" correct={false} onAnswer={() => {}} />
          <QuizBtn label="W-Shape (Double Bottom)" correct={true} onAnswer={() => {}} />
          <QuizBtn label="L-Shape" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Two tests of the same low ($60K) then a rally = classic W-shape / double bottom. Very tradeable.' : 'Price testing the same low twice ($60K) before rallying = W-shape / double bottom pattern.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice — Identify Recovery Shapes
    () => {
      const shapes = [
        { svg: <VShapeSvg />, answer: 'V-Shape', explain: 'Sharp drop, immediate bounce = V-shape.' },
        { svg: <LShapeSvg />, answer: 'L-Shape', explain: 'Drop then sideways with no recovery = L-shape.' },
        { svg: <WShapeSvg />, answer: 'W-Shape', explain: 'Two tests of the low then recovery = W-shape double bottom.' },
        { svg: <UShapeSvg />, answer: 'U-Shape', explain: 'Drop, flat bottom, gradual recovery = U-shape.' },
      ]
      const shape = shapes[practiceIndex]
      const allDone = practiceIndex >= shapes.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 3 ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: practiceScore >= 3 ? V.green : V.amber }}>{practiceScore}/{shapes.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 4 ? 'Perfect! You can identify all 4 recovery patterns.' : practiceScore === 3 ? 'Great! You know most recovery shapes.' : 'Review the patterns and try again.'}
            </div>
            <div style={{ marginTop: 20, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: V.green }}>Session Complete! +25 XP</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Identify the Shape {practiceIndex + 1}/{shapes.length}</div>
          {shape.svg}
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>What recovery pattern is this?</div>
          <QuizBtn label="V-Shape" correct={shape.answer === 'V-Shape'} onAnswer={() => {}} />
          <QuizBtn label="U-Shape" correct={shape.answer === 'U-Shape'} onAnswer={() => {}} />
          <QuizBtn label="W-Shape" correct={shape.answer === 'W-Shape'} onAnswer={() => {}} />
          <QuizBtn label="L-Shape" correct={shape.answer === 'L-Shape'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${shape.answer}". `}{shape.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < shapes.length - 1 ? 'Next Shape' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── TRACK 2 SESSION 5: Volume During Dips ── */
  const dip5Steps = [
    // Part 1: Normal Volume vs Panic Volume
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Normal Volume vs Panic Volume</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          {/* Left: Normal volume dip */}
          <text x="45" y="20" fill={V.blue} fontSize="10" fontWeight="700" fontFamily="Inter">Normal Volume Dip</text>
          <polyline points="20,50 40,52 60,55 80,60 95,70 105,80 115,75 130,60 145,50" fill="none" stroke={V.blue} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="25" y="100" width="10" height="18" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="45" y="102" width="10" height="16" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="65" y="98" width="10" height="20" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="85" y="96" width="10" height="22" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="105" y="95" width="10" height="23" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="125" y="100" width="10" height="18" rx="2" fill="rgba(100,160,220,.3)" />
          <text x="45" y="135" fill={V.sub} fontSize="9">Normal volume</text>
          {/* Right: Panic volume dip */}
          <text x="205" y="20" fill={V.red} fontSize="10" fontWeight="700" fontFamily="Inter">Panic Volume Dip</text>
          <polyline points="175,50 195,52 215,58 230,68 245,85 255,95 265,80 280,65 300,50" fill="none" stroke={V.red} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="180" y="100" width="10" height="18" rx="2" fill="rgba(240,106,106,.3)" />
          <rect x="200" y="98" width="10" height="20" rx="2" fill="rgba(240,106,106,.3)" />
          <rect x="220" y="92" width="10" height="26" rx="2" fill="rgba(240,106,106,.4)" />
          <rect x="240" y="55" width="10" height="63" rx="2" fill="rgba(240,106,106,.7)" />
          <rect x="260" y="60" width="10" height="58" rx="2" fill="rgba(240,106,106,.6)" />
          <rect x="280" y="88" width="10" height="30" rx="2" fill="rgba(240,106,106,.3)" />
          <text x="230" y="50" fill={V.red} fontSize="8" fontWeight="600">5x spike!</text>
          <text x="200" y="135" fill={V.sub} fontSize="9">Panic volume = capitulation</text>
          <text x="60" y="185" fill={V.sub} fontSize="10" fontFamily="Inter">High volume during a dip can signal a bottom</text>
        </svg>
        <LessonText>High volume during a dip = <LessonHighlight>panic selling</LessonHighlight>. Can signal a bottom (capitulation).</LessonText>
        <LessonText>When weak hands dump all at once on huge volume, it often means <LessonHighlight>the sellers are exhausted</LessonHighlight> and a reversal is near.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: Volume Divergence
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Volume Divergence</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          <text x="75" y="20" fill={V.amber} fontSize="11" fontWeight="700" fontFamily="Inter">Volume Divergence Signal</text>
          {/* Price making lower lows */}
          <polyline points="30,40 60,45 80,55 100,70 115,80 125,72 140,60 155,70 175,85 190,95 200,88 220,75 235,82 255,100 275,108" fill="none" stroke={V.red} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="15" y="35" fill={V.sub} fontSize="8">PRICE</text>
          {/* Arrows showing lower lows */}
          <text x="110" y="95" fill={V.red} fontSize="8">Low 1</text>
          <text x="180" y="110" fill={V.red} fontSize="8">Low 2</text>
          <text x="250" y="123" fill={V.red} fontSize="8">Low 3</text>
          {/* Volume bars - decreasing */}
          <text x="15" y="135" fill={V.sub} fontSize="8">VOL</text>
          <rect x="100" y="140" width="20" height="45" rx="2" fill="rgba(240,106,106,.5)" />
          <rect x="175" y="152" width="20" height="33" rx="2" fill="rgba(240,106,106,.4)" />
          <rect x="250" y="162" width="20" height="23" rx="2" fill="rgba(240,106,106,.3)" />
          {/* Divergence arrow */}
          <line x1="110" y1="145" x2="260" y2="165" stroke={V.green} strokeWidth="1.5" strokeDasharray="4" />
          <text x="170" y="195" fill={V.green} fontSize="9" fontWeight="600">Volume declining = sellers exhausted</text>
        </svg>
        <LessonText>Falling volume on new lows = <LessonHighlight>sellers exhausted</LessonHighlight>. Potential bottom forming.</LessonText>
        <LessonText>This is called <LessonHighlight>volume divergence</LessonHighlight> — price goes lower but fewer people are selling. The drop is losing momentum.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Price hits a new low but volume is lower than the previous low. What does this suggest?</div>
          <QuizBtn label="More downside ahead — bearish signal" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Sellers are exhausting — potential bottom" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Volume doesn't matter during dips" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Declining volume on new lows means fewer sellers remain. The selling pressure is drying up.' : 'When volume decreases on new lows, it means sellers are exhausting. This is a bullish divergence signal.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 3: Volume on Recovery
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Volume on Recovery</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          <text x="80" y="20" fill={V.green} fontSize="11" fontWeight="700" fontFamily="Inter">Strong Recovery Volume</text>
          {/* Price dip then recovery */}
          <polyline points="30,50 50,52 70,58 90,68 110,85 125,100 135,105 145,98 160,85 180,70 200,58 225,48 250,42 280,38 300,35" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Volume bars - low during dip, increasing on recovery */}
          <rect x="35" y="135" width="14" height="20" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="60" y="138" width="14" height="17" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="85" y="140" width="14" height="15" rx="2" fill="rgba(240,106,106,.3)" />
          <rect x="110" y="142" width="14" height="13" rx="2" fill="rgba(240,106,106,.3)" />
          <rect x="135" y="130" width="14" height="25" rx="2" fill="rgba(64,195,82,.4)" />
          <rect x="160" y="122" width="14" height="33" rx="2" fill="rgba(64,195,82,.5)" />
          <rect x="185" y="112" width="14" height="43" rx="2" fill="rgba(64,195,82,.6)" />
          <rect x="210" y="105" width="14" height="50" rx="2" fill="rgba(64,195,82,.7)" />
          <rect x="240" y="110" width="14" height="45" rx="2" fill="rgba(64,195,82,.5)" />
          {/* Arrow showing increasing volume */}
          <line x1="135" y1="165" x2="225" y2="165" stroke={V.green} strokeWidth="1.5" />
          <path d="M222,162 L228,165 L222,168" fill={V.green} />
          <text x="140" y="180" fill={V.green} fontSize="9" fontWeight="600">Rising volume = real buyers</text>
        </svg>
        <LessonText>Rising volume on recovery = <LessonHighlight>real buyers stepping in</LessonHighlight>, not just a dead cat bounce.</LessonText>
        <LessonText>Compare the volume on the way down vs the way up. If recovery volume exceeds dip volume, <LessonHighlight>conviction is real</LessonHighlight>.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 4: Volume Traps
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Volume Traps</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          <text x="95" y="20" fill={V.red} fontSize="11" fontWeight="700" fontFamily="Inter">Low Volume Bounce = Trap</text>
          {/* Price: dip, weak bounce, then drop lower */}
          <polyline points="30,45 50,48 70,55 85,68 100,85 115,100 125,105 135,95 145,88 155,85 165,90 175,100 190,115 210,125 230,130" fill="none" stroke={V.red} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Fake bounce zone */}
          <rect x="120" y="78" width="50" height="32" rx="6" fill="rgba(240,178,50,.08)" stroke={V.amber} strokeWidth="1" strokeDasharray="4" />
          <text x="125" y="75" fill={V.amber} fontSize="9" fontWeight="600">Fake bounce</text>
          {/* Volume bars - low on bounce */}
          <rect x="35" y="148" width="12" height="20" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="60" y="146" width="12" height="22" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="85" y="140" width="12" height="28" rx="2" fill="rgba(240,106,106,.4)" />
          <rect x="110" y="135" width="12" height="33" rx="2" fill="rgba(240,106,106,.5)" />
          <rect x="135" y="155" width="12" height="13" rx="2" fill="rgba(64,195,82,.2)" />
          <rect x="155" y="157" width="12" height="11" rx="2" fill="rgba(64,195,82,.2)" />
          <rect x="180" y="138" width="12" height="30" rx="2" fill="rgba(240,106,106,.5)" />
          <rect x="205" y="130" width="12" height="38" rx="2" fill="rgba(240,106,106,.6)" />
          <text x="128" y="180" fill={V.red} fontSize="8">Low vol</text>
          <text x="175" y="180" fill={V.red} fontSize="8">Breakdown</text>
        </svg>
        <LessonText>Low volume bounce = <LessonHighlight>no conviction</LessonHighlight>. Often fails and makes a new low.</LessonText>
        <LessonText>If a bounce happens on thin volume, it means only a few buyers stepped in. <LessonHighlight>The crowd isn't convinced</LessonHighlight> and more selling is likely.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Price bounces 5% on very low volume. Should you trust this recovery?</div>
          <QuizBtn label="Yes — any bounce is good" correct={false} onAnswer={() => {}} />
          <QuizBtn label="No — low volume bounce often fails" correct={true} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! A 5% bounce on low volume lacks conviction. Wait for volume confirmation before trusting a recovery.' : 'Low volume bounces frequently fail. Always check if buyers are actually stepping in with real volume.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice — 4 dip scenarios with volume data
    () => {
      const scenarios = [
        { desc: 'BTC drops 10%. Volume spikes 4x on the drop, then recovery starts with increasing volume above average.', answer: 'Real', explain: 'Capitulation volume on dip + strong recovery volume = real bottom. Sellers exhausted, buyers stepping in.' },
        { desc: 'BTC drops 8%. Volume is average on the drop. Bounces 4% but volume is 60% below average.', answer: 'Fake', explain: 'Low volume bounce = no conviction. Likely to fail and retest lows.' },
        { desc: 'BTC drops 12%. Each new low has less volume than the previous. Recovery candle has 3x average volume.', answer: 'Real', explain: 'Volume divergence on lows + high volume recovery = textbook real bottom signal.' },
        { desc: 'BTC drops 15%. Volume is moderate. Bounces 6% on thin volume, then drifts sideways on low volume.', answer: 'Fake', explain: 'Thin volume bounce with no follow-through = fake recovery. Real recoveries need volume conviction.' },
      ]
      const scenario = scenarios[practiceIndex]
      const allDone = practiceIndex >= scenarios.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 3 ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: practiceScore >= 3 ? V.green : V.amber }}>{practiceScore}/{scenarios.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 4 ? 'Perfect! You can read volume like a pro.' : practiceScore === 3 ? 'Great job! Volume analysis is clicking.' : 'Review the volume signals and try again.'}
            </div>
            <div style={{ marginTop: 20, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: V.green }}>Session Complete! +25 XP</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Real or Fake Recovery? {practiceIndex + 1}/{scenarios.length}</div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4' }}>{scenario.desc}</div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Real recovery or fake bounce?</div>
          <QuizBtn label="Real Recovery" correct={scenario.answer === 'Real'} onAnswer={() => {}} />
          <QuizBtn label="Fake Bounce" correct={scenario.answer === 'Fake'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${scenario.answer} ${scenario.answer === 'Real' ? 'Recovery' : 'Bounce'}". `}{scenario.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < scenarios.length - 1 ? 'Next Scenario' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── TRACK 2 SESSION 6: Funding Rate During Dips ── */
  const dip6Steps = [
    // Part 1: What Happens to Funding in a Dip
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>What Happens to Funding in a Dip</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          <text x="60" y="20" fill={V.amber} fontSize="11" fontWeight="700" fontFamily="Inter">Price Drop vs Funding Rate</text>
          {/* Price line dropping */}
          <text x="15" y="42" fill={V.sub} fontSize="8">PRICE</text>
          <polyline points="30,50 60,52 90,55 120,62 150,75 180,90 210,100 240,108 270,112 300,110" fill="none" stroke={V.red} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Zero line for funding */}
          <line x1="30" y1="145" x2="300" y2="145" stroke={V.muted} strokeWidth="0.5" strokeDasharray="3" />
          <text x="302" y="148" fill={V.muted} fontSize="7">0%</text>
          {/* Funding rate going negative */}
          <text x="15" y="140" fill={V.sub} fontSize="8">FR</text>
          <polyline points="30,143 60,144 90,146 120,150 150,158 180,165 210,172 240,178 270,180 300,175" fill="none" stroke={V.amber} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="230" y="195" fill={V.red} fontSize="9" fontWeight="600">Negative funding</text>
        </svg>
        <LessonText>Negative funding = <LessonHighlight>shorts are paying longs</LessonHighlight>. Market is extremely bearish.</LessonText>
        <LessonText>Historically, extreme negative funding often marks the bottom. When everyone is paying to be short, <LessonHighlight>the crowd is usually wrong</LessonHighlight>.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: Funding Rate Extremes
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Funding Rate Extremes</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          <text x="80" y="20" fill={V.amber} fontSize="11" fontWeight="700" fontFamily="Inter">Funding Rate Zones</text>
          {/* Zero line */}
          <line x1="60" y1="100" x2="300" y2="100" stroke={V.muted} strokeWidth="1" />
          <text x="305" y="103" fill={V.muted} fontSize="8">0%</text>
          {/* Zone backgrounds */}
          <rect x="60" y="30" width="240" height="25" rx="4" fill="rgba(240,106,106,.08)" />
          <rect x="60" y="55" width="240" height="20" rx="4" fill="rgba(240,178,50,.06)" />
          <rect x="60" y="75" width="240" height="50" rx="4" fill="rgba(64,195,82,.05)" />
          <rect x="60" y="125" width="240" height="20" rx="4" fill="rgba(240,178,50,.06)" />
          <rect x="60" y="145" width="240" height="25" rx="4" fill="rgba(240,106,106,.08)" />
          {/* Zone labels */}
          <text x="10" y="47" fill={V.red} fontSize="9" fontWeight="600">+0.05%+</text>
          <text x="10" y="68" fill={V.amber} fontSize="9">+0.01%</text>
          <text x="10" y="103" fill={V.green} fontSize="9" fontWeight="600">Normal</text>
          <text x="10" y="138" fill={V.amber} fontSize="9">-0.01%</text>
          <text x="10" y="163" fill={V.red} fontSize="9" fontWeight="600">-0.05%+</text>
          {/* Zone descriptions */}
          <text x="130" y="47" fill={V.red} fontSize="9" fontWeight="600">EXTREME LONG — Overheated</text>
          <text x="140" y="68" fill={V.amber} fontSize="9">Elevated — longs paying</text>
          <text x="120" y="103" fill={V.green} fontSize="9">Normal range — balanced</text>
          <text x="140" y="138" fill={V.amber} fontSize="9">Elevated — shorts paying</text>
          <text x="125" y="163" fill={V.red} fontSize="9" fontWeight="600">EXTREME SHORT — Capitulation</text>
          {/* Funding line */}
          <polyline points="70,95 100,98 130,102 160,110 190,130 220,150 250,160 280,155" fill="none" stroke={V.amber} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="100" y="190" fill={V.sub} fontSize="10">Extreme = below -0.05% or above +0.05%</text>
        </svg>
        <LessonText>Normal funding: <LessonHighlight>-0.01% to +0.01%</LessonHighlight>. This is balanced — no signal.</LessonText>
        <LessonText>Extreme: below <LessonHighlight>-0.05%</LessonHighlight> or above <LessonHighlight>+0.05%</LessonHighlight>. These extremes often precede reversals.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 3: Funding as a Contrarian Signal
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Funding as a Contrarian Signal</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          <text x="70" y="20" fill={V.green} fontSize="11" fontWeight="700" fontFamily="Inter">Extreme Negative → Reversal</text>
          {/* Price drops then reverses */}
          <polyline points="30,40 60,48 90,60 120,78 150,95 170,105 185,110 195,105 210,90 230,72 255,55 280,42 300,35" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Funding rate extreme then normalizes */}
          <line x1="30" y1="145" x2="300" y2="145" stroke={V.muted} strokeWidth="0.5" strokeDasharray="3" />
          <polyline points="30,142 60,148 90,155 120,165 150,175 170,180 185,178 195,170 210,158 230,150 255,146 280,143 300,142" fill="none" stroke={V.amber} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Extreme zone highlight */}
          <rect x="130" y="170" width="70" height="18" rx="4" fill="rgba(240,106,106,.12)" stroke={V.red} strokeWidth="0.5" strokeDasharray="3" />
          <text x="138" y="183" fill={V.red} fontSize="8" fontWeight="600">-0.08% extreme</text>
          {/* Reversal arrow */}
          <path d="M195,115 L195,95" stroke={V.green} strokeWidth="2" />
          <path d="M191,98 L195,90 L199,98" fill={V.green} />
          <text x="200" y="100" fill={V.green} fontSize="9" fontWeight="600">Squeeze!</text>
        </svg>
        <LessonText>When everyone is short (extreme negative funding), the <LessonHighlight>squeeze potential is highest</LessonHighlight>.</LessonText>
        <LessonText>Short squeeze mechanics: shorts must buy to close their positions, which <LessonHighlight>accelerates the reversal</LessonHighlight> and creates explosive moves up.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Funding rate hits -0.08%. What does this historically suggest?</div>
          <QuizBtn label="More downside — shorts are right" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Potential bottom — extreme bearishness often reverses" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Funding rate doesn't predict anything" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Extreme negative funding (-0.08%) historically precedes reversals. The crowd is max bearish = contrarian buy signal.' : 'Extreme negative funding has historically marked bottoms. When everyone is already short, there are few sellers left.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 4: Funding + Price + Volume Together
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>The Triple Signal</div>
        <svg width="100%" viewBox="0 0 320 220" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="220" rx="10" fill={V.surface} />
          <text x="80" y="18" fill={V.green} fontSize="10" fontWeight="700" fontFamily="Inter">Capitulation Signal (Triple)</text>
          {/* Price dip */}
          <text x="15" y="38" fill={V.sub} fontSize="7">PRICE</text>
          <polyline points="30,40 60,42 90,48 120,58 145,72 160,85 170,92 180,88 195,78 215,65 240,55 265,48 290,42" fill="none" stroke={V.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="145" y="105" fill={V.red} fontSize="8" fontWeight="600">-15% dip</text>
          {/* Volume spike */}
          <text x="15" y="125" fill={V.sub} fontSize="7">VOL</text>
          <rect x="40" y="128" width="10" height="15" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="65" y="130" width="10" height="13" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="90" y="126" width="10" height="17" rx="2" fill="rgba(100,160,220,.3)" />
          <rect x="120" y="120" width="10" height="23" rx="2" fill="rgba(240,106,106,.4)" />
          <rect x="145" y="100" width="10" height="43" rx="2" fill="rgba(240,106,106,.7)" />
          <rect x="165" y="108" width="10" height="35" rx="2" fill="rgba(240,106,106,.6)" />
          <text x="138" y="155" fill={V.amber} fontSize="7" fontWeight="600">4x avg</text>
          {/* Funding rate */}
          <text x="15" y="172" fill={V.sub} fontSize="7">FR</text>
          <line x1="30" y1="175" x2="290" y2="175" stroke={V.muted} strokeWidth="0.5" strokeDasharray="3" />
          <polyline points="30,174 60,175 90,178 120,183 145,192 160,198 170,195 195,185 215,180 240,177 265,175 290,174" fill="none" stroke={V.amber} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="138" y="212" fill={V.red} fontSize="7" fontWeight="600">-0.06% extreme</text>
          {/* Convergence arrow */}
          <rect x="135" y="35" width="50" height="180" rx="6" fill="rgba(64,195,82,.05)" stroke={V.green} strokeWidth="1" strokeDasharray="4" />
        </svg>
        <LessonText>The triple signal: price dip + negative funding + volume spike = <LessonHighlight>high probability bottom</LessonHighlight>.</LessonText>
        <LessonText>When all three align, it means: panic selling is maxed, shorts are overcrowded, and <LessonHighlight>capitulation is happening</LessonHighlight>. This is where smart money buys.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Price drops 15%, funding is -0.06%, volume is 4x average. What signal is this?</div>
          <QuizBtn label="Bull trap — more downside" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Capitulation — high probability bottom" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Inconclusive — need more data" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! All three capitulation signals firing together = high probability bottom. This is the triple signal.' : 'This is a capitulation / triple signal. Price dip + extreme negative funding + volume spike = the crowd has max panic sold.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice — 3 scenarios with funding data
    () => {
      const scenarios = [
        { desc: 'BTC drops 18%. Funding rate is -0.09%. Volume is 5x average. Social media is screaming "it\'s over".', answer: 'Bottom', explain: 'Triple signal: extreme dip + extreme negative funding + massive volume = capitulation bottom. Max fear = opportunity.' },
        { desc: 'BTC drops 7%. Funding rate is -0.02% (slightly negative). Volume is 1.5x average.', answer: 'Not yet', explain: 'Funding is only slightly negative and volume isn\'t extreme. This is a normal dip, not capitulation. Could go lower.' },
        { desc: 'BTC drops 22%. Funding hits -0.07%. Volume spikes 6x then immediately drops. First green candle appears.', answer: 'Bottom', explain: 'Extreme funding + massive volume spike + exhaustion + first green candle = strong capitulation signal. Classic bottom setup.' },
      ]
      const scenario = scenarios[practiceIndex]
      const allDone = practiceIndex >= scenarios.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 2 ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: practiceScore >= 2 ? V.green : V.amber }}>{practiceScore}/{scenarios.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 3 ? 'Perfect! You understand funding rate signals.' : practiceScore === 2 ? 'Good! Funding analysis is clicking.' : 'Review funding rate concepts and try again.'}
            </div>
            <div style={{ marginTop: 20, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: V.green }}>Session Complete! +25 XP</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Bottom Signal? {practiceIndex + 1}/{scenarios.length}</div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4' }}>{scenario.desc}</div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Is this a bottom signal?</div>
          <QuizBtn label="Bottom signal — capitulation" correct={scenario.answer === 'Bottom'} onAnswer={() => {}} />
          <QuizBtn label="Not yet — could go lower" correct={scenario.answer === 'Not yet'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${scenario.answer}". `}{scenario.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < scenarios.length - 1 ? 'Next Scenario' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── TRACK 2 SESSION 7: When to Buy the Dip ── */
  const dip7Steps = [
    // Part 1: The Checklist
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>The Dip-Buying Checklist</div>
        <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
          {[
            { icon: '\u2705', text: 'Uptrend still intact (higher timeframe)' },
            { icon: '\u2705', text: 'Price at key support level' },
            { icon: '\u2705', text: 'Volume declining on the dip' },
            { icon: '\u2705', text: 'Funding going negative' },
            { icon: '\u2705', text: 'Recovery candle forming' },
          ].map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: i < 4 ? `1px solid ${V.borderSoft}` : 'none' }}>
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              <span style={{ fontSize: 13, color: '#c6cdd4', lineHeight: 1.5 }}>{item.text}</span>
            </div>
          ))}
        </div>
        <LessonText>Don't buy every dip. Wait for <LessonHighlight>3+ of these signals</LessonHighlight> before entering.</LessonText>
        <LessonText>The more boxes checked, the higher probability the dip is <LessonHighlight>buyable</LessonHighlight>. One or two signals alone isn't enough.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 2: Entry Timing
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Entry Timing</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          <text x="100" y="20" fill={V.amber} fontSize="11" fontWeight="700" fontFamily="Inter">Entry Points</text>
          {/* Price line with dip */}
          <polyline points="30,50 55,52 80,58 100,68 120,82 140,100 155,115 165,120 175,112 190,98 210,82 235,68 260,58 285,50" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Entry point markers */}
          {/* Too early */}
          <circle cx="130" cy="90" r="5" fill="none" stroke={V.red} strokeWidth="2" />
          <text x="100" y="78" fill={V.red} fontSize="9" fontWeight="600">Too Early</text>
          <text x="95" y="88" fill={V.red} fontSize="7">(catching knife)</text>
          {/* Just right */}
          <circle cx="180" cy="108" r="5" fill="none" stroke={V.green} strokeWidth="2" />
          <text x="185" y="130" fill={V.green} fontSize="9" fontWeight="600">Just Right</text>
          <text x="182" y="140" fill={V.green} fontSize="7">(confirmation)</text>
          {/* Too late */}
          <circle cx="250" cy="62" r="5" fill="none" stroke={V.amber} strokeWidth="2" />
          <text x="255" y="60" fill={V.amber} fontSize="9" fontWeight="600">Too Late</text>
          <text x="252" y="70" fill={V.amber} fontSize="7">(already recovered)</text>
          {/* First green candle marker */}
          <rect x="170" y="108" width="8" height="16" rx="1" fill={V.green} opacity="0.6" />
          <text x="150" y="155" fill={V.sub} fontSize="8">First green candle</text>
        </svg>
        <LessonText>Don't catch the falling knife. Wait for the <LessonHighlight>first green candle</LessonHighlight> after the dip as confirmation.</LessonText>
        <LessonText>The "just right" entry is after the bottom forms and you see the <LessonHighlight>first sign of recovery</LessonHighlight>. You won't get the exact bottom, and that's fine.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Where is the safest entry on a dip?</div>
          <QuizBtn label="During the drop — catch the knife" correct={false} onAnswer={() => {}} />
          <QuizBtn label="After the first green candle — confirmation" correct={true} onAnswer={() => {}} />
          <QuizBtn label="After full recovery — be safe" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Wait for confirmation (first green candle) to avoid catching the knife. You miss the exact bottom but reduce risk significantly.' : 'The safest entry is after the first green candle. Buying during the drop is catching a knife, and waiting for full recovery means you missed the trade.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 3: Position Sizing on Dips
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Position Sizing on Dips</div>
        <LessonText>Never go all-in on a dip. <LessonHighlight>Scale in</LessonHighlight> to manage risk:</LessonText>
        <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="180" rx="10" fill={V.surface} />
          <text x="90" y="22" fill={V.green} fontSize="11" fontWeight="700" fontFamily="Inter">Scale-In Strategy</text>
          {/* Price line with 3 entry levels */}
          <polyline points="30,40 60,45 90,55 120,70 145,90 160,105 170,110 180,105 195,95 210,85 235,70 260,58 290,48" fill="none" stroke={V.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Entry 1: First signal */}
          <line x1="130" y1="78" x2="290" y2="78" stroke={V.blue} strokeWidth="0.8" strokeDasharray="4" />
          <circle cx="130" cy="78" r="4" fill={V.blue} />
          <text x="200" y="75" fill={V.blue} fontSize="9" fontWeight="600">Entry 1: 25% (first signal)</text>
          {/* Entry 2: Confirmation */}
          <line x1="160" y1="105" x2="290" y2="105" stroke={V.amber} strokeWidth="0.8" strokeDasharray="4" />
          <circle cx="160" cy="105" r="4" fill={V.amber} />
          <text x="200" y="102" fill={V.amber} fontSize="9" fontWeight="600">Entry 2: 25% (confirmation)</text>
          {/* Reserve */}
          <text x="200" y="130" fill={V.muted} fontSize="9">Reserve: 50% (dry powder)</text>
          {/* Totals */}
          <text x="60" y="165" fill={V.sub} fontSize="10" fontFamily="Inter">Scale in. Never go all-in. Keep reserves.</text>
        </svg>
        <LessonText><LessonHighlight>25%</LessonHighlight> at first signal, <LessonHighlight>25%</LessonHighlight> at confirmation, hold <LessonHighlight>50% in reserve</LessonHighlight>.</LessonText>
        <LessonText>Why? Because the dip might go deeper. Scaling in means your <LessonHighlight>average entry improves</LessonHighlight> if it dips more, and you're still positioned if it bounces immediately.</LessonText>
        <button style={{ ...S.btn, marginTop: 20 }} onClick={nextLessonStep}>Next</button>
      </div>
    ),
    // Part 4: When NOT to Buy
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>When NOT to Buy the Dip</div>
        <svg width="100%" viewBox="0 0 320 200" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="200" rx="10" fill={V.surface} />
          <text x="70" y="20" fill={V.red} fontSize="11" fontWeight="700" fontFamily="Inter">Downtrend Dips = Traps</text>
          {/* Downtrend with lower highs and lower lows */}
          <polyline points="30,35 50,40 65,50 75,55 85,48 100,55 115,68 130,75 140,65 155,72 170,88 185,98 195,85 210,92 225,108 240,118 250,105 265,112 280,128 300,140" fill="none" stroke={V.red} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Lower high markers */}
          <text x="80" y="43" fill={V.amber} fontSize="7">LH</text>
          <text x="135" y="60" fill={V.amber} fontSize="7">LH</text>
          <text x="190" y="80" fill={V.amber} fontSize="7">LH</text>
          <text x="245" y="100" fill={V.amber} fontSize="7">LH</text>
          {/* 120 EMA */}
          <polyline points="30,45 80,52 130,62 180,75 230,90 280,108 300,115" fill="none" stroke={V.muted} strokeWidth="1.5" strokeDasharray="5" />
          <text x="250" y="155" fill={V.muted} fontSize="8">120 EMA</text>
          {/* Trap labels */}
          <text x="105" y="82" fill={V.red} fontSize="8" fontWeight="600">Trap!</text>
          <text x="160" y="105" fill={V.red} fontSize="8" fontWeight="600">Trap!</text>
          <text x="215" y="125" fill={V.red} fontSize="8" fontWeight="600">Trap!</text>
          <text x="40" y="185" fill={V.sub} fontSize="10">Below 120 EMA + lower highs = don't buy dips</text>
        </svg>
        <LessonText>Don't buy dips in a downtrend. That's not a dip — <LessonHighlight>that's a trend</LessonHighlight>.</LessonText>
        <LessonText>If BTC is below the <LessonHighlight>120 EMA</LessonHighlight>, most dips are traps. Each bounce makes a lower high, confirming the downtrend.</LessonText>
        <div style={{ marginTop: 16, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Quick Quiz</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>BTC is below all EMAs and each bounce makes a lower high. Should you buy this dip?</div>
          <QuizBtn label="Yes — buying dips always works" correct={false} onAnswer={() => {}} />
          <QuizBtn label="No — this is a downtrend, not a dip" correct={true} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Below EMAs + lower highs = downtrend. Buying dips in a downtrend is how traders blow up accounts.' : 'Below all EMAs with lower highs is a downtrend. You should NOT buy dips in a downtrend — wait for the trend to reverse first.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Practice — 4 scenarios Buy/Wait/Avoid
    () => {
      const scenarios = [
        { desc: 'BTC dips 8% to the 50 EMA. Higher timeframe uptrend intact. Volume declining on dip. Funding slightly negative. First green candle forming.', answer: 'Buy', explain: '4 out of 5 checklist items confirmed. Uptrend intact + support + volume declining + funding negative + green candle = strong buy signal.' },
        { desc: 'BTC drops 12%. It\'s below the 120 EMA. Each bounce this month has made a lower high. Funding is neutral.', answer: 'Avoid', explain: 'Below 120 EMA + lower highs = downtrend. This is NOT a dip — it\'s a trend. Avoid completely.' },
        { desc: 'BTC dips 10% to a key support level. Volume is high but funding is barely negative. No recovery candle yet — still dropping.', answer: 'Wait', explain: 'Only 2/5 checklist items (support + slight negative funding). No recovery candle yet. Wait for more confirmation before entering.' },
        { desc: 'BTC dips 15% with capitulation volume. Funding is -0.07%. Price at major support. Large green candle forming on the 4h chart.', answer: 'Buy', explain: 'All 5 signals firing: support, volume capitulation, extreme funding, green candle, uptrend likely intact at this support. Strong buy.' },
      ]
      const scenario = scenarios[practiceIndex]
      const allDone = practiceIndex >= scenarios.length
      if (allDone) {
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{practiceScore >= 3 ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: practiceScore >= 3 ? V.green : V.amber }}>{practiceScore}/{scenarios.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {practiceScore === 4 ? 'Perfect! You know exactly when to buy the dip.' : practiceScore === 3 ? 'Great job! Your dip-buying instincts are solid.' : 'Review the checklist and try again.'}
            </div>
            <div style={{ marginTop: 20, background: V.greenFaint, border: `1px solid ${V.greenLine}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: V.green }}>Session Complete! +25 XP</div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — PRACTICE</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Buy / Wait / Avoid? {practiceIndex + 1}/{scenarios.length}</div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4' }}>{scenario.desc}</div>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>What's your call?</div>
          <QuizBtn label="Buy — signals are strong" correct={scenario.answer === 'Buy'} onAnswer={() => {}} />
          <QuizBtn label="Wait — need more confirmation" correct={scenario.answer === 'Wait'} onAnswer={() => {}} />
          <QuizBtn label="Avoid — this is a trap" correct={scenario.answer === 'Avoid'} onAnswer={() => {}} />
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : `The answer is "${scenario.answer}". `}{scenario.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < scenarios.length - 1 ? 'Next Scenario' : 'See Results'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── TRACK 2 SESSION 8: Dip Analysis Final Exam ── */
  const dip8Steps = [
    // Part 1: Scenario Analysis
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 1 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Scenario Analysis</div>
        <svg width="100%" viewBox="0 0 320 220" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="220" rx="10" fill={V.surface} />
          <text x="100" y="18" fill={V.amber} fontSize="10" fontWeight="700" fontFamily="Inter">EXAM: Analyze This Dip</text>
          {/* Price line - complex dip pattern */}
          <polyline points="20,45 40,42 60,40 80,42 100,48 115,55 130,68 145,82 155,95 162,100 168,98 178,92 188,88 198,92 208,98 215,95 225,85 240,72 260,60 280,52 300,48" fill="none" stroke={V.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Volume bars */}
          <rect x="25" y="130" width="10" height="15" rx="1" fill="rgba(100,160,220,.3)" />
          <rect x="55" y="128" width="10" height="17" rx="1" fill="rgba(100,160,220,.3)" />
          <rect x="85" y="125" width="10" height="20" rx="1" fill="rgba(100,160,220,.3)" />
          <rect x="115" y="118" width="10" height="27" rx="1" fill="rgba(240,106,106,.4)" />
          <rect x="145" y="105" width="10" height="40" rx="1" fill="rgba(240,106,106,.6)" />
          <rect x="165" y="115" width="10" height="30" rx="1" fill="rgba(64,195,82,.4)" />
          <rect x="195" y="120" width="10" height="25" rx="1" fill="rgba(64,195,82,.3)" />
          <rect x="225" y="112" width="10" height="33" rx="1" fill="rgba(64,195,82,.5)" />
          <rect x="255" y="118" width="10" height="27" rx="1" fill="rgba(64,195,82,.4)" />
          {/* Info panel */}
          <rect x="20" y="155" width="280" height="55" rx="6" fill={V.surface2} />
          <text x="30" y="172" fill={V.sub} fontSize="9">Drop: -18% over 4 days</text>
          <text x="170" y="172" fill={V.sub} fontSize="9">Volume: 3x on dip, rising on recovery</text>
          <text x="30" y="188" fill={V.sub} fontSize="9">Funding: -0.04%</text>
          <text x="170" y="188" fill={V.sub} fontSize="9">Pattern: W-shape forming</text>
          <text x="30" y="204" fill={V.sub} fontSize="9">Uptrend on weekly: intact</text>
        </svg>
        <div style={{ marginTop: 12, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Question 1: Is this a dip or a crash?</div>
          <QuizBtn label="Dip — 18% drop with intact weekly uptrend" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Crash — 18% is too deep" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! 18% with intact weekly uptrend, W-shape forming, and volume patterns all point to a dip, not a crash.' : '18% drops with intact uptrend, organized volume, and W-shape forming = dip. Crashes break structure and show no recovery pattern.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 2: Historical Match
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 2 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Historical Match</div>
        <svg width="100%" viewBox="0 0 320 180" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="180" rx="10" fill={V.surface} />
          <text x="85" y="20" fill={V.amber} fontSize="10" fontWeight="700" fontFamily="Inter">EXAM: Match the Pattern</text>
          {/* Current dip pattern */}
          <polyline points="30,50 55,48 75,52 95,58 110,68 120,82 128,90 135,88 145,80 155,72 170,62 190,55 210,50 240,48" fill="none" stroke={V.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Stats */}
          <rect x="20" y="110" width="280" height="55" rx="6" fill={V.surface2} />
          <text x="30" y="128" fill={V.sub} fontSize="9">Drop: -22% from ATH</text>
          <text x="170" y="128" fill={V.sub} fontSize="9">Before a major catalyst</text>
          <text x="30" y="144" fill={V.sub} fontSize="9">Recovery: V-shape</text>
          <text x="170" y="144" fill={V.sub} fontSize="9">Duration: 3 weeks</text>
          <text x="30" y="160" fill={V.sub} fontSize="9">Preceded by FOMO pump</text>
        </svg>
        <div style={{ marginTop: 12, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Which historical dip does this most resemble?</div>
          <QuizBtn label="March 2023 — Banking crisis dip" correct={false} onAnswer={() => {}} />
          <QuizBtn label="January 2024 — ETF sell-the-news dip" correct={true} onAnswer={() => {}} />
          <QuizBtn label="August 2023 — Summer low-volume dip" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! FOMO pump to ATH → sell-the-news drop → V-shape recovery before a catalyst = matches the Jan 2024 ETF pattern perfectly.' : 'The pattern (pump to ATH, drop before catalyst, V-shape recovery) most closely matches the Jan 2024 ETF sell-the-news event.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 3: Entry Decision
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 3 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Entry Decision</div>
        <svg width="100%" viewBox="0 0 320 220" style={{ display: 'block', margin: '12px 0' }}>
          <rect width="320" height="220" rx="10" fill={V.surface} />
          <text x="90" y="18" fill={V.amber} fontSize="10" fontWeight="700" fontFamily="Inter">EXAM: Make the Call</text>
          {/* Chart */}
          <polyline points="20,40 50,42 80,50 100,60 120,75 140,92 155,105 165,110 172,108 182,100 195,88 210,78" fill="none" stroke={V.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Support line */}
          <line x1="20" y1="108" x2="210" y2="108" stroke={V.muted} strokeWidth="1" strokeDasharray="4" />
          <text x="215" y="112" fill={V.muted} fontSize="8">Support</text>
          {/* Data panel */}
          <rect x="20" y="125" width="280" height="80" rx="6" fill={V.surface2} />
          <text x="30" y="143" fill={V.sub} fontSize="9" fontWeight="600">Setup Data:</text>
          <text x="30" y="160" fill={V.sub} fontSize="9">Drop: -14% | At major support</text>
          <text x="30" y="175" fill={V.sub} fontSize="9">Volume: 3.5x spike on dip, declining now</text>
          <text x="30" y="190" fill={V.sub} fontSize="9">Funding: -0.05% | Weekly uptrend intact</text>
          <text x="30" y="205" fill={V.sub} fontSize="9">First green 4h candle just closed</text>
        </svg>
        <div style={{ marginTop: 12, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>What's your decision?</div>
          <QuizBtn label="Buy now — all signals confirmed" correct={true} onAnswer={() => {}} />
          <QuizBtn label="Wait for confirmation — not enough data" correct={false} onAnswer={() => {}} />
          <QuizBtn label="Stay out — too risky" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! All 5 checklist items confirmed: support level, volume capitulation, negative funding, weekly uptrend intact, first green candle. This is a textbook buy.' : 'All 5 checklist items are confirmed here: at support, volume spike, -0.05% funding, uptrend intact, green candle formed. This is a buy signal.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 4: Risk Assessment
    () => (
      <div>
        <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 4 OF 5</div>
        <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Risk Assessment</div>
        <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: V.amber, marginBottom: 10 }}>Scenario</div>
          <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4' }}>
            You have <span style={{ color: V.green, fontWeight: 700 }}>$10,000</span> in your account. BTC dips <span style={{ color: V.red, fontWeight: 700 }}>12%</span> to a major support level. Volume is 3x average. Funding is -0.04%. Your checklist shows 4/5 signals confirmed.
          </div>
        </div>
        <div style={{ marginTop: 12, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>How much do you deploy?</div>
          <QuizBtn label="$10,000 — all in, signals are strong" correct={false} onAnswer={() => {}} />
          <QuizBtn label="$2,500 now, $2,500 on confirmation, hold $5,000 reserve" correct={true} onAnswer={() => {}} />
          <QuizBtn label="$1,000 — barely commit" correct={false} onAnswer={() => {}} />
          {quizAnswer && (
            <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
              {quizCorrect ? 'Correct! Scale in: 25% ($2,500) at first signal, 25% ($2,500) on confirmation, keep 50% ($5,000) as reserve. Never go all-in even with strong signals.' : 'The correct approach is scaling in: 25% now, 25% on confirmation, 50% reserve. Going all-in is reckless. $1,000 on 4/5 signals is too timid.'}
            </div>
          )}
        </div>
        {quizAnswer && <button style={{ ...S.btn, marginTop: 16 }} onClick={nextLessonStep}>Next</button>}
      </div>
    ),
    // Part 5: Final Score — 5 comprehensive questions
    () => {
      const questions = [
        { q: 'Price drops 8% with 5x volume spike and immediate V-shape recovery. Dip or crash?', choices: ['Dip', 'Crash'], answer: 'Dip', explain: 'V-shape recovery with quick bounce = dip. Crashes don\'t recover quickly.' },
        { q: 'Volume is declining on each new low during a dip. What does this signal?', choices: ['More downside coming', 'Sellers exhausting — potential bottom'], answer: 'Sellers exhausting — potential bottom', explain: 'Volume divergence (declining volume on new lows) = sellers running out.' },
        { q: 'Funding rate is -0.07% during a dip. This is a:', choices: ['Bearish confirmation to sell', 'Contrarian buy signal — extreme shorts'], answer: 'Contrarian buy signal — extreme shorts', explain: 'Extreme negative funding historically marks bottoms and squeeze setups.' },
        { q: 'BTC is below the 120 EMA making lower highs. A 10% dip occurs. You should:', choices: ['Buy the dip — 10% is attractive', 'Avoid — downtrend dips are traps'], answer: 'Avoid — downtrend dips are traps', explain: 'Below 120 EMA + lower highs = downtrend. Don\'t buy dips in downtrends.' },
        { q: 'You have $20K. BTC dips 15% at support with 4/5 signals confirmed. Correct sizing?', choices: ['$20K all in', '$5K first, $5K confirm, $10K reserve'], answer: '$5K first, $5K confirm, $10K reserve', explain: '25% / 25% / 50% reserve. Scale in, never go all-in.' },
      ]
      const question = questions[practiceIndex]
      const allDone = practiceIndex >= questions.length
      if (allDone) {
        const passed = practiceScore >= 4
        return (
          <div style={{ textAlign: 'center', paddingTop: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>{passed ? '\uD83C\uDF89' : '\uD83D\uDCDA'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: passed ? V.green : V.amber }}>{practiceScore}/{questions.length} Correct</div>
            <div style={{ fontSize: 14, color: V.sub, marginTop: 8 }}>
              {passed ? 'Dip Analysis Track Complete! +100 XP \uD83C\uDF89' : 'You need 4/5 to pass. Review the material and try again.'}
            </div>
            <div style={{ marginTop: 20, background: passed ? V.greenFaint : 'rgba(240,178,50,.08)', border: `1px solid ${passed ? V.greenLine : V.amber}`, borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: passed ? V.green : V.amber }}>
                {passed ? 'Track Complete! You are a dip analysis expert.' : 'Review needed — revisit Sessions 5-7 and try again.'}
              </div>
            </div>
            <button style={{ ...S.btn, marginTop: 20 }} onClick={() => { resetLesson(); setSelectedSession(null) }}>Done</button>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>PART 5 OF 5 — FINAL EXAM</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Question {practiceIndex + 1}/{questions.length}</div>
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, margin: '12px 0' }}>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: '#c6cdd4' }}>{question.q}</div>
          </div>
          {question.choices.map((c, i) => (
            <QuizBtn key={i} label={c} correct={c === question.answer} onAnswer={() => {}} />
          ))}
          {quizAnswer && (
            <>
              <div style={{ marginTop: 12, padding: 12, background: quizCorrect ? 'rgba(64,195,82,.1)' : 'rgba(240,106,106,.1)', borderRadius: 10, fontSize: 13, color: quizCorrect ? V.green : V.red }}>
                {quizCorrect ? 'Correct! ' : 'Incorrect. '}{question.explain}
              </div>
              <button style={{ ...S.btn, marginTop: 16 }} onClick={() => { setPracticeIndex(i => i + 1); setQuizAnswer(null); setQuizCorrect(null) }}>
                {practiceIndex < questions.length - 1 ? 'Next Question' : 'See Final Score'}
              </button>
            </>
          )}
        </div>
      )
    },
  ]

  /* ── Get lesson steps for a session ── */
  const getLessonSteps = (trackIndex: number, sessionIndex: number) => {
    // Track 1: Chart Reading
    if (trackIndex === 0) {
      if (sessionIndex === 0) return session1Steps
      if (sessionIndex === 1) return session2Steps
      if (sessionIndex === 2) return session3Steps
      if (sessionIndex === 3) return session4Steps
      if (sessionIndex === 4) return session5Steps
      if (sessionIndex === 5) return session6Steps
    }
    // Track 2: Dip Analysis
    if (trackIndex === 1) {
      if (sessionIndex === 0) return dip1Steps
      if (sessionIndex === 1) return dip2Steps
      if (sessionIndex === 2) return dip3Steps
      if (sessionIndex === 3) return dip4Steps
      if (sessionIndex === 4) return dip5Steps
      if (sessionIndex === 5) return dip6Steps
      if (sessionIndex === 6) return dip7Steps
      if (sessionIndex === 7) return dip8Steps
    }
    return null
  }

  const TrainTab = () => {
    const chain = CHAINS[selectedChain]
    const chainKeys = Object.keys(CHAINS)
    const dailyHours = Math.floor(dailyMinutes / 60)
    const dailyMins = dailyMinutes % 60
    const dailyDisplay = dailyHours > 0 ? `${dailyHours}h ${dailyMins}m` : `${dailyMins} min`

    // Active session view
    if (selectedSession !== null && selectedTrack !== null) {
      const track = TRACK_DATA[selectedTrack]
      const session = track.sessions[selectedSession]
      const lessonSteps = getLessonSteps(selectedTrack, selectedSession)
      const progress = session.status === 'complete' ? 100 : session.status === 'in-progress' ? Math.round((session.timeSpent / (session.timeTotal || 2)) * 100) : 0
      const timeRemaining = dailyLimitReached ? 0 : (120 - dailyMinutes)
      const trMins = timeRemaining % 60
      const trHours = Math.floor(timeRemaining / 60)
      const desc = `Learn to master ${session.name.toLowerCase()} on ${selectedChain} charts`

      // LESSON MODE: show interactive content
      if (lessonStarted && lessonSteps && lessonStep < lessonSteps.length) {
        const StepContent = lessonSteps[lessonStep]
        const totalSteps = lessonSteps.length
        const lessonProgress = Math.round((lessonStep / totalSteps) * 100)
        return (
          <div style={{ ...S.pad, paddingBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 8px' }}>
              <button onClick={() => { if (lessonStep > 0) { setLessonStep(s => s - 1); setQuizAnswer(null); setQuizCorrect(null) } else { resetLesson() } }} style={{ ...S.ib, margin: 0 }}><BackIcon /></button>
              <div style={{ fontSize: 14, fontWeight: 700, flex: 1 }}>{session.name}</div>
              <span style={{ fontSize: 11, color: V.sub, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>Part {lessonStep + 1}/{totalSteps}</span>
            </div>
            {/* Lesson progress bar */}
            <div style={{ height: 4, background: '#192330', borderRadius: 3, overflow: 'hidden', marginBottom: 16 }}>
              <div style={{ height: '100%', background: `linear-gradient(90deg, ${V.greenDeep}, ${V.greenBright})`, borderRadius: 3, width: `${lessonProgress}%`, transition: 'width .3s' }} />
            </div>
            <div style={{ flex: 1 }}>
              <StepContent />
            </div>
          </div>
        )
      }

      // COMING SOON for non-Chart-Reading tracks
      if (lessonStarted && !lessonSteps) {
        return (
          <div style={{ ...S.pad, paddingBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 8px' }}>
              <button onClick={() => resetLesson()} style={{ ...S.ib, margin: 0 }}><BackIcon /></button>
              <div style={{ fontSize: 16, fontWeight: 700, flex: 1 }}>{session.name}</div>
            </div>
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>{'\uD83D\uDEA7'}</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>Coming Soon</div>
              <div style={{ fontSize: 13, color: V.sub, marginTop: 8, lineHeight: 1.6 }}>This lesson is being built. Complete the available sessions to unlock more content.</div>
              <button style={{ ...S.btn, marginTop: 24 }} onClick={() => resetLesson()}>Go Back</button>
            </div>
          </div>
        )
      }

      return (
        <div style={{ ...S.pad, paddingBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 8px' }}>
            <button onClick={() => { setSelectedSession(null); resetLesson() }} style={{ ...S.ib, margin: 0 }}><BackIcon /></button>
            <div style={{ fontSize: 16, fontWeight: 700, flex: 1 }}>{session.name}</div>
          </div>
          <div style={{ ...S.body, marginTop: 0 }}>
            {/* Progress ring */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '20px 0' }}>
              <div style={{ position: 'relative', width: 120, height: 120 }}>
                <svg width="120" height="120" viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx="60" cy="60" r="52" fill="none" stroke={V.border} strokeWidth="8" />
                  <circle cx="60" cy="60" r="52" fill="none" stroke={V.green} strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 52}`}
                    strokeDashoffset={`${2 * Math.PI * 52 * (1 - progress / 100)}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: V.green, fontFamily: "'JetBrains Mono', monospace" }}>{progress}%</div>
                  <div style={{ fontSize: 10, color: V.sub }}>complete</div>
                </div>
              </div>
            </div>

            {/* Description */}
            <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, marginBottom: 14 }}>
              <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 6 }}>DESCRIPTION</div>
              <div style={{ fontSize: 13, lineHeight: 1.6, color: '#c6cdd4' }}>{desc}</div>
            </div>

            {/* What you'll learn */}
            {selectedTrack === 0 && selectedSession !== null && selectedSession <= 5 && (
              <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 16, marginBottom: 14 }}>
                <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 10 }}>WHAT YOU WILL LEARN</div>
                {selectedSession === 0 ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'1.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>How to read OHLC candlestick data</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'2.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Body size and what it tells you</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'3.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Reading wicks for buyer/seller pressure</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'4.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Common reversal patterns</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: V.green }}>{'5.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Practice identifying candles</span></div>
                  </>
                ) : selectedSession === 1 ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'1.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>What support levels are</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'2.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>What resistance levels are</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'3.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>How to draw S&R on charts</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'4.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Breakouts and role reversals</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: V.green }}>{'5.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Practice identifying levels</span></div>
                  </>
                ) : selectedSession === 2 ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'1.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>What uptrends, downtrends, and sideways look like</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'2.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>How to draw trendlines</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'3.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Measuring trend strength</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'4.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Spotting trend reversals</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: V.green }}>{'5.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Practice identifying trends</span></div>
                  </>
                ) : selectedSession === 3 ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'1.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>What moving averages are and EMA speeds</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'2.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>EMA as dynamic support and resistance</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'3.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Golden Cross and Death Cross signals</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'4.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Reading multiple EMA alignment</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: V.green }}>{'5.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Practice identifying EMA patterns</span></div>
                  </>
                ) : selectedSession === 4 ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'1.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Double Top pattern and neckline</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'2.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Double Bottom reversal signal</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'3.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Head & Shoulders trend exhaustion</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'4.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Bull and Bear flag continuation</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: V.green }}>{'5.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Practice identifying chart patterns</span></div>
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'1.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Full chart analysis framework</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'2.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Reading bullish setups with confluence</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'3.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Reading bearish setups with confluence</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><span style={{ color: V.green }}>{'4.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Recognizing no-trade conditions</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: V.green }}>{'5.'}</span><span style={{ fontSize: 13, color: '#c6cdd4' }}>Final exam — complete chart scenarios</span></div>
                  </>
                )}
              </div>
            )}

            {/* Time info */}
            <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 14, marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em' }}>TIME REMAINING TODAY</div>
                  <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4, fontFamily: "'JetBrains Mono', monospace", color: dailyLimitReached ? V.muted : V.text }}>{dailyLimitReached ? '0m' : `${trHours > 0 ? trHours + 'h ' : ''}${trMins}m`}</div>
                </div>
                {session.status === 'in-progress' && (
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em' }}>SESSION TIME</div>
                    <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4, fontFamily: "'JetBrains Mono', monospace", color: V.green }}>{session.timeSpent}h / {session.timeTotal}h</div>
                  </div>
                )}
              </div>
            </div>

            {/* Daily limit banner */}
            {dailyLimitReached && (
              <div style={{ background: 'rgba(240,178,50,.10)', border: '1px solid rgba(240,178,50,.3)', borderRadius: 12, padding: 14, textAlign: 'center', marginBottom: 14 }}>
                <div style={{ fontSize: 22, marginBottom: 4 }}>{'\uD83D\uDD25'}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: V.amber }}>Daily limit reached</div>
                <div style={{ fontSize: 12, color: V.sub, marginTop: 4 }}>Come back tomorrow! {'\uD83D\uDD25'}</div>
              </div>
            )}

            <div style={S.sp} />

            {/* Action button */}
            {session.status === 'complete' ? (
              <div style={{ ...S.btn, background: V.surface2, color: V.green, boxShadow: 'none', textAlign: 'center' }}>
                {'\u2705'} Completed
              </div>
            ) : (
              <button
                style={{ ...S.btn, opacity: dailyLimitReached ? 0.4 : 1, cursor: dailyLimitReached ? 'not-allowed' : 'pointer' }}
                disabled={dailyLimitReached}
                onClick={() => { if (!dailyLimitReached) { resetLesson(); setLessonStarted(true) } }}
              >
                {session.status === 'in-progress' ? 'Resume Training' : 'Start Training'}
              </button>
            )}
          </div>
        </div>
      )
    }

    // Sessions list view
    if (selectedTrack !== null) {
      const track = TRACK_DATA[selectedTrack]
      const completed = getCompletedSessions(selectedTrack)
      return (
        <div style={{ ...S.pad, paddingBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 8px' }}>
            <button onClick={() => setSelectedTrack(null)} style={{ ...S.ib, margin: 0 }}><BackIcon /></button>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{track.name}</div>
              <div style={{ color: V.sub, fontSize: 11 }}>{completed}/{track.totalSessions} sessions complete</div>
            </div>
            <span style={S.badge}>{selectedChain}</span>
          </div>
          <div style={{ ...S.body, marginTop: 4 }}>
            {/* Track progress bar */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ height: 6, background: '#192330', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', background: `linear-gradient(90deg, ${V.greenDeep}, ${V.greenBright})`, borderRadius: 4, width: `${Math.round(completed / track.totalSessions * 100)}%`, transition: 'width .3s' }} />
              </div>
            </div>

            {track.sessions.map((session, i) => {
              const isAvailable = session.status !== 'locked' || (i === 0 && getTrackStatus(selectedTrack) === 'active')
              // First non-complete session in an active track is available
              const firstAvailable = i > 0 && session.status === 'locked' && track.sessions[i - 1].status === 'complete'

              const canTap = session.status === 'complete' || session.status === 'in-progress' || firstAvailable
              return (
                <div
                  key={i}
                  onClick={() => canTap ? setSelectedSession(i) : null}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    background: V.surface2, border: `1px solid ${session.status === 'in-progress' ? V.greenLine : V.borderSoft}`,
                    borderRadius: 12, padding: '13px 14px', marginTop: i === 0 ? 0 : 8,
                    cursor: canTap ? 'pointer' : 'default',
                    opacity: session.status === 'locked' && !firstAvailable ? 0.45 : 1,
                  }}
                >
                  {/* Status icon */}
                  <div style={{
                    width: 32, height: 32, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    background: session.status === 'complete' ? V.greenFaint : session.status === 'in-progress' ? 'rgba(110,168,255,.12)' : '#192330',
                    border: `1px solid ${session.status === 'complete' ? V.greenLine : session.status === 'in-progress' ? 'rgba(110,168,255,.3)' : V.borderSoft}`,
                  }}>
                    {session.status === 'complete' && <span style={{ color: V.green, fontSize: 14 }}>{'\u2705'}</span>}
                    {session.status === 'in-progress' && <span style={{ color: V.blue, fontSize: 12 }}>{'\uD83D\uDD04'}</span>}
                    {(session.status === 'locked' && !firstAvailable) && <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="5" y="11" width="14" height="10" rx="2" stroke={V.muted} strokeWidth="1.5"/><path d="M8 11V7a4 4 0 018 0v4" stroke={V.muted} strokeWidth="1.5" strokeLinecap="round"/></svg>}
                    {firstAvailable && <span style={{ color: V.green, fontSize: 14 }}>{'\u25B6'}</span>}
                  </div>

                  {/* Session info */}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: session.status === 'locked' && !firstAvailable ? V.muted : V.text }}>
                      Session {i + 1}: {session.name}
                    </div>
                    <div style={{ fontSize: 11, color: V.muted, marginTop: 2 }}>
                      {session.status === 'complete' && `Completed (${session.timeSpent}h)`}
                      {session.status === 'in-progress' && `In Progress (${session.timeSpent}h / ${session.timeTotal}h)`}
                      {session.status === 'locked' && (firstAvailable ? 'Ready to start' : 'Locked')}
                    </div>
                  </div>

                  {canTap && <span style={{ color: V.muted }}><ChevRight /></span>}
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    // Main training view - chains + tracks
    return (
      <div style={{ ...S.pad, paddingBottom: 0 }}>
        {/* Header */}
        <div style={{ margin: '16px 0 0' }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Atlas Training</div>

          {/* Daily progress */}
          <div style={{ background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 13, padding: 14, marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: V.sub }}>{dailyDisplay} / 2 hr today</span>
              <span style={{ fontSize: 12, color: V.sub }}>{Math.round(dailyMinutes / 120 * 100)}%</span>
            </div>
            <div style={{ height: 6, background: '#192330', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', background: `linear-gradient(90deg, ${V.greenDeep}, ${V.greenBright})`, borderRadius: 4, width: `${Math.round(dailyMinutes / 120 * 100)}%`, transition: 'width .3s' }} />
            </div>
          </div>

          {/* Stats row */}
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <div style={{ flex: 1, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: '10px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{'\uD83D\uDD25'} {streakDays}</div>
              <div style={{ fontSize: 10, color: V.muted, marginTop: 2 }}>day streak</div>
            </div>
            <div style={{ flex: 1, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: '10px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: V.green }}>Lvl {trainerLevel}</div>
              <div style={{ fontSize: 10, color: V.muted, marginTop: 2 }}>Beginner</div>
            </div>
            <div style={{ flex: 1, background: V.surface2, border: `1px solid ${V.borderSoft}`, borderRadius: 11, padding: '10px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 14, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{trainerXp}</div>
              <div style={{ fontSize: 10, color: V.muted, marginTop: 2 }}>/500 XP</div>
            </div>
          </div>
        </div>

        <div style={{ ...S.body, marginTop: 14 }}>
          {/* Chain selection pills */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 8 }}>SELECT CHAIN</div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
              {chainKeys.map(key => {
                const c = CHAINS[key]
                const isActive = key === selectedChain
                const isLocked = c.status === 'locked' && key !== 'BTC'
                return (
                  <button
                    key={key}
                    onClick={() => !isLocked && setSelectedChain(key)}
                    style={{
                      padding: '8px 16px', borderRadius: 20, fontSize: 12, fontWeight: 700, fontFamily: 'inherit',
                      cursor: isLocked ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
                      background: isActive ? V.greenFaint : V.surface2,
                      border: `1.5px solid ${isActive ? V.green : isLocked ? V.borderSoft : V.borderSoft}`,
                      color: isActive ? V.green : isLocked ? V.muted : V.text,
                      opacity: isLocked ? 0.5 : 1,
                    }}
                  >
                    {isLocked && <span style={{ marginRight: 4 }}>{'\uD83D\uDD12'}</span>}
                    {key}
                  </button>
                )
              })}
              <button style={{
                padding: '8px 14px', borderRadius: 20, fontSize: 14, fontWeight: 700, fontFamily: 'inherit',
                cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
                background: V.surface2, border: `1.5px dashed ${V.borderSoft}`, color: V.muted,
              }}>+</button>
            </div>
          </div>

          {/* Training tracks */}
          <div style={{ color: V.sub, fontSize: 10, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 8 }}>TRAINING TRACKS — {selectedChain}</div>

          {chain && chain.status === 'locked' ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: V.muted }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{'\uD83D\uDD12'}</div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Complete BTC training first</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>{selectedChain} tracks unlock after you finish all BTC tracks.</div>
            </div>
          ) : (
            TRACK_DATA.map((track, i) => {
              const status = getTrackStatus(i)
              const completed = getCompletedSessions(i)
              const isLocked = status === 'locked'
              return (
                <div
                  key={i}
                  onClick={() => !isLocked && setSelectedTrack(i)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    background: V.surface2, border: `1px solid ${status === 'active' ? V.greenLine : V.borderSoft}`,
                    borderRadius: 13, padding: '13px 14px', marginTop: i === 0 ? 0 : 8,
                    cursor: isLocked ? 'default' : 'pointer',
                    opacity: isLocked ? 0.45 : 1,
                  }}
                >
                  {/* Track number */}
                  <div style={{
                    width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    background: status === 'active' ? V.greenFaint : status === 'complete' ? V.greenFaint : '#192330',
                    border: `1px solid ${status === 'active' ? V.greenLine : status === 'complete' ? V.greenLine : V.borderSoft}`,
                    color: status === 'active' ? V.green : status === 'complete' ? V.green : V.muted,
                    fontWeight: 800, fontSize: 14, fontFamily: "'JetBrains Mono', monospace",
                  }}>
                    {status === 'complete' ? <CheckSvg size={16} stroke={V.green} /> : isLocked ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="5" y="11" width="14" height="10" rx="2" stroke={V.muted} strokeWidth="1.5"/><path d="M8 11V7a4 4 0 018 0v4" stroke={V.muted} strokeWidth="1.5" strokeLinecap="round"/></svg> : (i + 1)}
                  </div>

                  {/* Track info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: isLocked ? V.muted : V.text }}>{track.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}>
                      {/* Mini progress bar */}
                      <div style={{ flex: 1, height: 4, background: '#192330', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: `linear-gradient(90deg, ${V.greenDeep}, ${V.greenBright})`, borderRadius: 3, width: `${Math.round(completed / track.totalSessions * 100)}%` }} />
                      </div>
                      <span style={{ fontSize: 10, color: isLocked ? V.muted : V.sub, fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, flexShrink: 0 }}>
                        {completed}/{track.totalSessions}
                      </span>
                    </div>
                  </div>

                  {/* Status badge */}
                  <div>
                    {status === 'active' && <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: V.greenFaint, color: V.green }}>Active</span>}
                    {status === 'locked' && <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#192330', color: V.muted }}>Locked</span>}
                    {status === 'complete' && <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: V.greenFaint, color: V.green }}>Done</span>}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    )
  }

  /* ── TAB 5: Settings ── */
  const SettingsTab = () => (
    <div style={{ ...S.pad, paddingBottom: 0 }}>
      <div style={{ fontSize: 18, fontWeight: 700, margin: '16px 0 4px' }}>Settings</div>
      <div style={{ ...S.body, marginTop: 8 }}>
        {/* Exchange connection */}
        <div style={{ ...S.panel, padding: '0 14px', marginTop: 0 }}>
          <div style={S.row}>
            <span style={S.rowK}>Exchange</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: V.green, display: 'inline-block' }} />
              <span style={S.rowV}>Hyperliquid</span>
            </span>
          </div>
          <div style={{ ...S.row, cursor: 'pointer' }}>
            <span style={S.rowK}>Risk Level</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={S.rowV}>{riskOption.charAt(0).toUpperCase() + riskOption.slice(1)}</span>
              <span style={{ color: V.muted }}><ChevRight /></span>
            </span>
          </div>
          <div style={{ ...S.row, cursor: 'pointer' }}>
            <span style={S.rowK}>Capital Allocation</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={S.rowVg}>{capitalOption}</span>
              <span style={{ color: V.muted }}><ChevRight /></span>
            </span>
          </div>
          <div style={{ ...S.row, cursor: 'pointer' }}>
            <span style={S.rowK}>Position Size</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={S.rowV}>{positionOption}</span>
              <span style={{ color: V.muted }}><ChevRight /></span>
            </span>
          </div>
          <div style={S.row}>
            <span style={S.rowK}>Mode</span>
            <div style={{ display: 'flex', gap: 0, borderRadius: 8, overflow: 'hidden', border: `1px solid ${V.borderSoft}` }}>
              <button onClick={() => { setSettingsMode('guided'); }} style={{ padding: '5px 10px', fontSize: 11, fontWeight: 600, fontFamily: 'inherit', border: 'none', cursor: 'pointer', background: settingsMode === 'guided' ? V.green : V.surface2, color: settingsMode === 'guided' ? '#06210f' : V.sub }}>Guided</button>
              <button onClick={() => { setSettingsMode('autopilot'); }} style={{ padding: '5px 10px', fontSize: 11, fontWeight: 600, fontFamily: 'inherit', border: 'none', cursor: 'pointer', background: settingsMode === 'autopilot' ? V.green : V.surface2, color: settingsMode === 'autopilot' ? '#06210f' : V.sub }}>Autopilot</button>
            </div>
          </div>
          <div style={S.rowLast}>
            <span style={S.rowK}>Notifications</span>
            <div onClick={() => setSettingsNotifs(!settingsNotifs)} style={{ width: 38, height: 22, borderRadius: 12, background: settingsNotifs ? V.green : V.muted, position: 'relative', cursor: 'pointer', flexShrink: 0 }}>
              <div style={{ position: 'absolute', width: 16, height: 16, borderRadius: '50%', background: '#fff', top: 3, transition: 'left .15s, right .15s', ...(settingsNotifs ? { right: 3 } : { left: 3 }) }} />
            </div>
          </div>
        </div>

        <button style={{ ...S.btnGhost, marginTop: 24, color: V.red, fontSize: 13 }} onClick={() => { setOnboardingDone(false); setStep(1) }}>Restart Setup</button>
        <button style={{ ...S.btnGhost, marginTop: 10, color: V.red, fontSize: 13 }} onClick={() => { localStorage.removeItem('surge_token'); setToken(''); setOnboardingDone(false); setStep(1) }}>Log Out</button>
      </div>
    </div>
  )

  /* ──────────────────────  RENDER  ────────────────────── */
  const steps = [null, Step1, Step2, Step3, Step4, Step5, Step6, Step7, Step9, Step10, Step12]

  const dashboardTabs: Record<typeof dashboardTab, () => React.JSX.Element> = {
    portfolio: PortfolioTab,
    packs: PacksTab,
    trades: TradesTab,
    train: TrainTab,
    settings: SettingsTab,
  }

  if (onboardingDone) {
    const ActiveTab = dashboardTabs[dashboardTab]
    return (
      <div style={S.wrap}>
        <div style={{ ...S.container, paddingBottom: 0 }}>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <ActiveTab />
          </div>
          <BottomTabs />
        </div>
      </div>
    )
  }

  const CurrentStep = steps[step]!
  return (
    <div style={S.wrap}>
      <div style={S.container}>
        <ProgressBar />
        <CurrentStep />
      </div>
    </div>
  )
}
