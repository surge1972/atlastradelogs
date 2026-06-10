import { useState, useEffect } from 'react'

const B = '#1a8fff'
const BG = '#0a0e17'
const CARD = '#0f1420'
const BORDER = '#1a1f2e'
const PURPLE = '#8b5cf6'
const ORANGE = '#f59e0b'
const GREEN = '#22c55e'
const RED = '#ef4444'
const PINK = '#ec4899'
const CYAN = '#06b6d4'

/* ─── Step 1: Objectives ─── */
const OBJECTIVES = [
  { id: 'buy_dips', label: 'Find The Best Time\nTo Buy Dips', desc: 'Identify high-probability dip-buying opportunities for maximum upside with managed risk.', color: ORANGE, icon: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm0-14v8m-4-4h8' },
  { id: 'risk_mgmt', label: 'Master\nRisk Management', desc: 'Protect capital and minimize losses in all market conditions.', color: B, icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
  { id: 'entries', label: 'Learn High\nProbability Entries', desc: 'Find and refine high-confidence entry setups across markets.', color: GREEN, icon: 'M12 2L2 12h4v8h12v-8h4L12 2zm0 6v6m-3-3h6' },
  { id: 'swing', label: 'Build A Swing\nTrading Strategy', desc: 'Develop a complete multi-day trading strategy with clear rules.', color: PURPLE, icon: 'M3 17l4-4 4 4 4-8 5 6' },
  { id: 'better', label: 'Become A\nBetter Trader', desc: 'Improve decision making, discipline, and consistency.', color: CYAN, icon: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z' },
  { id: 'custom', label: 'Create My\nOwn Objective', desc: 'Define a custom goal tailored to your needs.', color: PINK, icon: 'M12 5v14m-7-7h14' },
]

/* ─── Step 2: Skills ─── */
const SKILLS = [
  { id: 'technical', label: 'Technical Analysis', desc: 'Charts, patterns, indicators and price action mastery.', color: B, icon: 'M3 17l4-4 4 4 4-8 5 6' },
  { id: 'structure', label: 'Market Structure', desc: 'Support, resistance, liquidity zones and order flow.', color: PURPLE, icon: 'M3 21h18M3 10h18M3 3h18M7 14v7M12 6v15M17 10v11' },
  { id: 'volume', label: 'Volume Analysis', desc: 'Volume profiles, delta analysis, and money flow.', color: ORANGE, icon: 'M4 20h2v-6h-2v6zm5 0h2v-10h-2v10zm5 0h2v-14h-2v14zm5 0h2v-8h-2v8z' },
  { id: 'risk', label: 'Risk Management', desc: 'Position sizing, risk/reward, and portfolio protection.', color: RED, icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
  { id: 'trade_mgmt', label: 'Trade Management', desc: 'Entries, exits, scaling, and stop management.', color: GREEN, icon: 'M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 004.561 21h14.878a2 2 0 001.94-1.515L22 17' },
  { id: 'psychology', label: 'Market Psychology', desc: 'Emotional control, bias recognition, and discipline.', color: PINK, icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z' },
  { id: 'crypto', label: 'Crypto Market', desc: 'Token analysis, DeFi protocols, and on-chain data.', color: ORANGE, icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z' },
  { id: 'macro', label: 'Macro & Economy', desc: 'Global markets, interest rates, and economic data.', color: B, icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12h16M12 4a15.3 15.3 0 014 8 15.3 15.3 0 01-4 8 15.3 15.3 0 01-4-8 15.3 15.3 0 014-8z' },
  { id: 'quant', label: 'Algo & Quant', desc: 'Algorithmic strategies, backtesting, and automation.', color: CYAN, icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4' },
]

/* ─── Step 3: Research Intensity ─── */
const INTENSITIES = [
  { id: 'quick', label: 'Quick Scan', time: '5 Minutes', desc: 'Quick overview of current market conditions and confirmations.', color: GREEN, icon: 'M13 10V3L4 14h7v7l9-11h-7z' },
  { id: 'focused', label: 'Focused Study', time: '30 Minutes', desc: 'Analyze recent data, identify patterns, and update confidence levels.', color: B, icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  { id: 'deep', label: 'Deep Research', time: '2 Hours', desc: 'Backtested strategies, historical pattern examples and discover insights.', color: PURPLE, icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
  { id: 'institutional', label: 'Institutional Research', time: '6 Hours', desc: 'Multi-timeframe analysis, cross-market correlation, strategy validation and refinement.', color: ORANGE, icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
  { id: 'maximum', label: 'Maximum Research', time: '24 Hours', desc: 'Continuous research, advanced simulations and anomaly detection.', color: RED, icon: 'M17.657 18.657A8 8 0 016.343 7.343M20 12h-2.5m-11 0H4m8 8v-2.5m0-11V4m5.657 2.343l-1.768 1.768M8.111 15.889l-1.768 1.768m9.314 0l-1.768-1.768M8.111 8.111L6.343 6.343' },
]

const FREQUENCIES = [
  { id: 'once', label: 'Run Once' },
  { id: 'daily', label: 'Daily' },
  { id: 'every4h', label: 'Every 4 Hours' },
  { id: 'hourly', label: 'Every Hour' },
  { id: 'continuous', label: 'Continuous' },
]

/* ─── Step 4: Knowledge Sources ─── */
const BUILTIN_SOURCES = [
  { id: 'market_data', label: 'Market Data', items: ['Crypto, Stocks, Forex', 'Live & Historical Data', 'Market Cap & Volume', 'Onchain DL'], color: B, icon: 'M3 17l4-4 4 4 4-8 5 6' },
  { id: 'chart_patterns', label: 'Chart Patterns\n& Indicators', items: ['Candlestick Patterns', 'Multi-Timeframe Signals', 'Technical Indicators', 'Trends DL'], color: PURPLE, icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { id: 'market_news', label: 'Market News\n& Sentiment', items: ['Financial News', 'Community Sentiment', 'Social Monitoring', 'Professional Analysis'], color: GREEN, icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z' },
  { id: 'core_knowledge', label: 'Atlas Core\nKnowledge', items: ['Trading Strategies', 'Risk Models', 'Position Management', 'Active Learning'], color: ORANGE, icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
]

const CUSTOM_SOURCES = [
  { id: 'strategy', label: 'My Strategy / Playbook', desc: 'Upload your trading strategy, playbook, or trading plan.', action: 'Upload File', color: PURPLE },
  { id: 'notes', label: 'My Notes & Journals', desc: 'Upload your trading notes, journal entries, or logs.', action: 'Upload File', color: B },
  { id: 'research', label: 'Research Materials', desc: 'Upload articles, reports, whitepapers, and research.', action: 'Upload File', color: GREEN },
  { id: 'instructions', label: 'Custom Instructions', desc: 'Teach Atlas your approach, rules, and preferences.', action: 'Add Instructions', color: ORANGE },
]

const STEPS = ['Define Goal', 'Skills & Topics', 'Research Intensity', 'Knowledge Sources', 'Review & Launch']

export default function TrainingCenter() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  const [step, setStep] = useState(() => {
    const s = localStorage.getItem('atlas_wizard_step')
    return s ? parseInt(s) : 0
  })

  // Step 1 state
  const [objective, setObjective] = useState(() => localStorage.getItem('atlas_objective') || '')
  const [objectiveDesc, setObjectiveDesc] = useState(() => localStorage.getItem('atlas_objective_desc') || '')
  const [trainingType, setTrainingType] = useState<'guided' | 'custom'>(() =>
    (localStorage.getItem('atlas_training_type') as 'guided' | 'custom') || 'guided'
  )

  // Step 2 state
  const [selectedSkills, setSelectedSkills] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('atlas_skills')
    return saved ? new Set(JSON.parse(saved)) : new Set<string>()
  })
  const [customSkill, setCustomSkill] = useState('')

  // Step 3 state
  const [intensity, setIntensity] = useState(() => localStorage.getItem('atlas_intensity') || '')
  const [frequency, setFrequency] = useState(() => localStorage.getItem('atlas_frequency') || 'once')

  // Step 4 state
  const [customSources, setCustomSources] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('atlas_custom_sources')
    return saved ? new Set(JSON.parse(saved)) : new Set<string>()
  })
  const [customInstructions, setCustomInstructions] = useState(() => localStorage.getItem('atlas_custom_instructions') || '')

  // Training state
  const [isTraining, setIsTraining] = useState(() => localStorage.getItem('atlas_is_training') === 'true')

  // Persist all state
  useEffect(() => { localStorage.setItem('atlas_wizard_step', String(step)) }, [step])
  useEffect(() => { localStorage.setItem('atlas_objective', objective) }, [objective])
  useEffect(() => { localStorage.setItem('atlas_objective_desc', objectiveDesc) }, [objectiveDesc])
  useEffect(() => { localStorage.setItem('atlas_training_type', trainingType) }, [trainingType])
  useEffect(() => { localStorage.setItem('atlas_skills', JSON.stringify([...selectedSkills])) }, [selectedSkills])
  useEffect(() => { localStorage.setItem('atlas_intensity', intensity) }, [intensity])
  useEffect(() => { localStorage.setItem('atlas_frequency', frequency) }, [frequency])
  useEffect(() => { localStorage.setItem('atlas_custom_sources', JSON.stringify([...customSources])) }, [customSources])
  useEffect(() => { localStorage.setItem('atlas_custom_instructions', customInstructions) }, [customInstructions])

  const toggleSkill = (id: string) => {
    setSelectedSkills(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleSource = (id: string) => {
    setCustomSources(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const addCustomSkillItem = () => {
    const s = customSkill.trim()
    if (!s) return
    setSelectedSkills(prev => new Set([...prev, `custom_${s}`]))
    setCustomSkill('')
  }

  const launchAtlas = () => {
    setIsTraining(true)
    localStorage.setItem('atlas_is_training', 'true')
    localStorage.setItem('atlas_training_start', String(Date.now()))
  }

  const stopTraining = () => {
    setIsTraining(false)
    localStorage.setItem('atlas_is_training', 'false')
  }

  const canNext = (s: number) => {
    if (s === 0) return objective !== ''
    if (s === 1) return selectedSkills.size > 0
    if (s === 2) return intensity !== ''
    return true
  }

  const selectedObj = OBJECTIVES.find(o => o.id === objective)
  const selectedIntensity = INTENSITIES.find(i => i.id === intensity)
  const selectedFreq = FREQUENCIES.find(f => f.id === frequency)

  // Summary sidebar content
  const SidebarSummary = () => (
    <div style={{ width: 260, flexShrink: 0 }}>
      {/* Mission card */}
      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 20, marginBottom: 16 }}>
        {step === 0 ? (
          <>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#fff', marginBottom: 8 }}>Atlas is built to learn.</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', lineHeight: 1.6 }}>
              The clearer your goal, the smarter Atlas becomes. Select a mission objective to start building your personalized training plan.
            </div>
          </>
        ) : step === 1 ? (
          <>
            <div style={{ fontSize: 12, color: PURPLE, fontWeight: 600, letterSpacing: 1, marginBottom: 10 }}>YOUR MISSION</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 4 }}>{selectedObj?.label.replace('\n', ' ')}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginBottom: 16 }}>{selectedObj?.desc}</div>
            <div style={{ fontSize: 12, color: PURPLE, fontWeight: 600, letterSpacing: 1, marginBottom: 10 }}>SELECTED SKILLS</div>
            {[...selectedSkills].map(id => {
              const sk = SKILLS.find(s => s.id === id)
              return (
                <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: sk?.color || B }} />
                  <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{sk?.label || id.replace('custom_', '')}</span>
                </div>
              )
            })}
          </>
        ) : (
          <>
            <div style={{ fontSize: 12, color: PURPLE, fontWeight: 600, letterSpacing: 1, marginBottom: 10 }}>SESSION SUMMARY</div>
            {selectedObj && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginBottom: 2 }}>Mission</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{selectedObj.label.replace('\n', ' ')}</div>
              </div>
            )}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginBottom: 2 }}>Skills</div>
              <div style={{ fontSize: 13, color: '#fff' }}>{selectedSkills.size} selected</div>
            </div>
            {selectedIntensity && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginBottom: 2 }}>Research</div>
                <div style={{ fontSize: 13, color: '#fff' }}>{selectedIntensity.label} · {selectedIntensity.time}</div>
              </div>
            )}
            {selectedFreq && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginBottom: 2 }}>Frequency</div>
                <div style={{ fontSize: 13, color: '#fff' }}>{selectedFreq.label}</div>
              </div>
            )}
            <div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginBottom: 2 }}>Knowledge Sources</div>
              <div style={{ fontSize: 13, color: '#fff' }}>{4 + customSources.size} active</div>
            </div>
          </>
        )}
      </div>
    </div>
  )

  /* ─── Progress Bar ─── */
  const ProgressBar = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: isMobile ? 16 : 36, padding: isMobile ? '0 0 12px' : '0 0 20px', borderBottom: `1px solid ${BORDER}`, overflowX: isMobile ? 'auto' : 'visible', scrollbarWidth: 'none' }}>
      {STEPS.map((s, i) => {
        const active = i === step
        const done = i < step
        const dotColor = done ? GREEN : active ? PURPLE : 'rgba(255,255,255,0.1)'
        return (
          <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
            <div
              onClick={() => i < step && setStep(i)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, cursor: i < step ? 'pointer' : 'default',
                opacity: active || done ? 1 : 0.35,
              }}
            >
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: dotColor,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700, color: done || active ? '#fff' : 'rgba(255,255,255,0.3)',
                border: active ? `2px solid ${PURPLE}` : 'none',
                boxShadow: active ? `0 0 12px ${PURPLE}40` : 'none',
              }}>
                {done ? '✓' : i + 1}
              </div>
              {!isMobile && <span style={{
                fontSize: 12, fontWeight: active ? 600 : 400,
                color: active ? '#fff' : done ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.3)',
                whiteSpace: 'nowrap',
              }}>{s}</span>}
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                flex: 1, height: 1, margin: '0 12px',
                background: i < step ? GREEN : 'rgba(255,255,255,0.08)',
              }} />
            )}
          </div>
        )
      })}
    </div>
  )

  /* ─── Step Renderers ─── */

  const renderStep0 = () => (
    <>
      <div style={{ fontSize: 11, color: PURPLE, letterSpacing: 2, fontWeight: 600, marginBottom: 8 }}>STEP 1 OF 5</div>
      <div style={{ fontSize: isMobile ? 20 : 28, fontWeight: 700, color: '#fff', marginBottom: 6 }}>What do you want Atlas to master?</div>
      <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, lineHeight: 1.5 }}>
        Define your primary objective. Atlas will build a customized training plan to help you achieve it.
      </div>

      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 14 }}>CHOOSE YOUR TRAINING OBJECTIVE</div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)', gap: 12, marginBottom: 28 }}>
        {OBJECTIVES.map(obj => {
          const active = objective === obj.id
          return (
            <button
              key={obj.id}
              onClick={() => setObjective(obj.id)}
              style={{
                padding: 20, borderRadius: 14, textAlign: 'left',
                border: `1px solid ${active ? obj.color : BORDER}`,
                background: active ? `${obj.color}10` : CARD,
                cursor: 'pointer', transition: 'all .2s',
                boxShadow: active ? `0 0 20px ${obj.color}15` : 'none',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = `${obj.color}40` }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = BORDER }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: 10,
                background: `${obj.color}15`, border: `1px solid ${obj.color}30`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 14,
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={obj.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d={obj.icon} />
                </svg>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: active ? '#fff' : 'rgba(255,255,255,0.7)', whiteSpace: 'pre-line', lineHeight: 1.3, marginBottom: 6 }}>
                {obj.label}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', lineHeight: 1.4 }}>{obj.desc}</div>
            </button>
          )
        })}
      </div>

      {/* Describe objective */}
      {objective && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 10 }}>DESCRIBE YOUR OBJECTIVE</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', marginBottom: 10 }}>
            Describe exactly what you want Atlas to learn and achieve...
          </div>
          <textarea
            value={objectiveDesc}
            onChange={e => setObjectiveDesc(e.target.value)}
            placeholder={objective === 'buy_dips' ? 'e.g. Learn how to identify BTC dips that recover at least 10%...' : 'Describe your objective in detail...'}
            rows={3}
            style={{
              width: '100%', padding: '14px 16px', borderRadius: 12,
              background: 'rgba(255,255,255,0.03)', border: `1px solid ${BORDER}`,
              color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none',
              resize: 'vertical', boxSizing: 'border-box',
            }}
          />
        </div>
      )}

      {/* Training type toggle */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 12 }}>TRAINING TYPE</div>
        <div style={{ display: 'flex', gap: 12 }}>
          {(['guided', 'custom'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTrainingType(t)}
              style={{
                flex: 1, padding: '14px 16px', borderRadius: 12,
                border: `1px solid ${trainingType === t ? PURPLE : BORDER}`,
                background: trainingType === t ? `${PURPLE}10` : CARD,
                cursor: 'pointer', textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{
                  width: 16, height: 16, borderRadius: '50%',
                  border: `2px solid ${trainingType === t ? PURPLE : 'rgba(255,255,255,0.15)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {trainingType === t && <div style={{ width: 8, height: 8, borderRadius: '50%', background: PURPLE }} />}
                </div>
                <span style={{ fontSize: 14, fontWeight: 600, color: trainingType === t ? '#fff' : 'rgba(255,255,255,0.5)' }}>
                  {t === 'guided' ? 'Atlas Guided' : 'Custom Mission'}
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', paddingLeft: 26 }}>
                {t === 'guided' ? 'Atlas picks the goals, skills, and resources for you.' : 'You choose the goals, skills, and resources.'}
              </div>
            </button>
          ))}
        </div>
      </div>
    </>
  )

  const renderStep1 = () => (
    <>
      <div style={{ fontSize: 11, color: PURPLE, letterSpacing: 2, fontWeight: 600, marginBottom: 8 }}>STEP 2 OF 5</div>
      <div style={{ fontSize: isMobile ? 20 : 28, fontWeight: 700, color: '#fff', marginBottom: 6 }}>What skills and topics should Atlas learn?</div>
      <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, lineHeight: 1.5 }}>
        Choose the key skills, concepts, and areas of knowledge Atlas should master to achieve your goal.
      </div>

      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 14 }}>RECOMMENDED SKILLS (SELECT OR ADD YOUR OWN)</div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        {SKILLS.map(sk => {
          const active = selectedSkills.has(sk.id)
          return (
            <button
              key={sk.id}
              onClick={() => toggleSkill(sk.id)}
              style={{
                padding: 18, borderRadius: 14, textAlign: 'left',
                border: `1px solid ${active ? sk.color : BORDER}`,
                background: active ? `${sk.color}10` : CARD,
                cursor: 'pointer', transition: 'all .2s',
                position: 'relative',
                boxShadow: active ? `0 0 16px ${sk.color}12` : 'none',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = `${sk.color}30` }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = active ? sk.color : BORDER }}
            >
              {active && (
                <div style={{ position: 'absolute', top: 10, right: 10, width: 20, height: 20, borderRadius: '50%', background: sk.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M5 13l4 4L19 7" /></svg>
                </div>
              )}
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: `${sk.color}15`, border: `1px solid ${sk.color}25`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 12,
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={sk.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d={sk.icon} />
                </svg>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: active ? '#fff' : 'rgba(255,255,255,0.6)', marginBottom: 4 }}>{sk.label}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', lineHeight: 1.4 }}>{sk.desc}</div>
            </button>
          )
        })}

        {/* Add Custom Skill card */}
        <div style={{
          padding: 18, borderRadius: 14, textAlign: 'left',
          border: `1px dashed rgba(255,255,255,0.1)`,
          background: 'transparent',
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
          minHeight: 140,
        }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'rgba(255,255,255,0.04)', border: '1px dashed rgba(255,255,255,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2"><path d="M12 5v14m-7-7h14" /></svg>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.3)', marginBottom: 8 }}>Add Custom Skill</div>
          <div style={{ display: 'flex', gap: 6, width: '100%' }}>
            <input
              value={customSkill}
              onChange={e => setCustomSkill(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCustomSkillItem()}
              placeholder="Type skill..."
              style={{
                flex: 1, padding: '6px 10px', borderRadius: 8,
                background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`,
                color: '#fff', fontSize: 11, fontFamily: 'inherit', outline: 'none',
                minWidth: 0,
              }}
            />
            <button onClick={addCustomSkillItem} style={{
              padding: '6px 10px', borderRadius: 8, border: `1px solid ${PURPLE}30`,
              background: `${PURPLE}15`, color: PURPLE, fontSize: 11, cursor: 'pointer',
              fontFamily: 'inherit', fontWeight: 600,
            }}>+</button>
          </div>
        </div>
      </div>

      {/* Custom skill badges */}
      {[...selectedSkills].filter(s => s.startsWith('custom_')).length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          {[...selectedSkills].filter(s => s.startsWith('custom_')).map(s => (
            <span key={s} style={{
              padding: '5px 12px', borderRadius: 20, background: `${PURPLE}12`, border: `1px solid ${PURPLE}25`,
              color: 'rgba(255,255,255,0.6)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6,
            }}>
              {s.replace('custom_', '')}
              <span onClick={() => toggleSkill(s)} style={{ cursor: 'pointer', color: RED, fontWeight: 700, fontSize: 14 }}>×</span>
            </span>
          ))}
        </div>
      )}

      <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.2)', marginTop: 4 }}>
        {selectedSkills.size} skills selected
      </div>
    </>
  )

  const renderStep2 = () => (
    <>
      <div style={{ fontSize: 11, color: PURPLE, letterSpacing: 2, fontWeight: 600, marginBottom: 8 }}>STEP 3 OF 5</div>
      <div style={{ fontSize: isMobile ? 20 : 28, fontWeight: 700, color: '#fff', marginBottom: 6 }}>How long should Atlas study?</div>
      <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, lineHeight: 1.5 }}>
        Choose how much time Atlas should spend on this training mission.
      </div>

      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 14 }}>RESEARCH INTENSITY</div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(5, 1fr)', gap: 10, marginBottom: 32 }}>
        {INTENSITIES.map(item => {
          const active = intensity === item.id
          return (
            <button
              key={item.id}
              onClick={() => setIntensity(item.id)}
              style={{
                padding: '20px 12px', borderRadius: 14, textAlign: 'center',
                border: `1px solid ${active ? item.color : BORDER}`,
                background: active ? `${item.color}10` : CARD,
                cursor: 'pointer', transition: 'all .2s',
                boxShadow: active ? `0 0 16px ${item.color}15` : 'none',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = `${item.color}30` }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = active ? item.color : BORDER }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: '50%', margin: '0 auto 12px',
                background: `${item.color}15`, border: `1px solid ${item.color}25`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={item.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d={item.icon} />
                </svg>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: active ? '#fff' : 'rgba(255,255,255,0.5)', marginBottom: 2 }}>{item.label}</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: active ? item.color : 'rgba(255,255,255,0.3)', marginBottom: 6 }}>{item.time}</div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', lineHeight: 1.4 }}>{item.desc}</div>
            </button>
          )
        })}
      </div>

      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 14 }}>RESEARCH FREQUENCY</div>
      <div style={{ display: 'flex', gap: 10, flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
        {FREQUENCIES.map(f => {
          const active = frequency === f.id
          return (
            <button
              key={f.id}
              onClick={() => setFrequency(f.id)}
              style={{
                flex: 1, padding: '14px 12px', borderRadius: 12,
                border: `1px solid ${active ? PURPLE : BORDER}`,
                background: active ? `${PURPLE}10` : CARD,
                cursor: 'pointer', transition: 'all .15s',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: active ? 600 : 400, color: active ? '#fff' : 'rgba(255,255,255,0.4)' }}>{f.label}</div>
            </button>
          )
        })}
      </div>

      {intensity && (
        <div style={{ marginTop: 20, fontSize: 12, color: 'rgba(255,255,255,0.25)' }}>
          Estimated first results · {intensity === 'quick' ? '~2 min' : intensity === 'focused' ? '~12 min' : intensity === 'deep' ? '~45 min' : intensity === 'institutional' ? '~2 hrs' : '~6 hrs'}
          <span style={{ margin: '0 8px' }}>·</span>
          After completion, Results & Insights will be added to Atlas Memory
        </div>
      )}
    </>
  )

  const renderStep3 = () => (
    <>
      <div style={{ fontSize: 11, color: PURPLE, letterSpacing: 2, fontWeight: 600, marginBottom: 8 }}>STEP 4 OF 5</div>
      <div style={{ fontSize: isMobile ? 20 : 28, fontWeight: 700, color: '#fff', marginBottom: 6 }}>What should Atlas learn from?</div>
      <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, lineHeight: 1.5 }}>
        Give Atlas the best information, data, and your own insights so it can learn how you think and trade.
      </div>

      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 14 }}>BUILT-IN MARKET KNOWLEDGE (ALWAYS INCLUDED)</div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)', gap: 12, marginBottom: 32 }}>
        {BUILTIN_SOURCES.map(src => (
          <div key={src.id} style={{
            padding: 18, borderRadius: 14,
            border: `1px solid ${src.color}25`,
            background: `${src.color}06`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 8,
                background: `${src.color}15`, border: `1px solid ${src.color}25`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={src.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d={src.icon} />
                </svg>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', whiteSpace: 'pre-line', lineHeight: 1.2 }}>{src.label}</div>
            </div>
            {src.items.map(item => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.5"><path d="M5 13l4 4L19 7" /></svg>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{item}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, fontWeight: 600, marginBottom: 14 }}>YOUR CUSTOM SOURCES (OPTIONAL)</div>
      <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)', marginBottom: 16 }}>
        Upload your own data to give Atlas your unique edge.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
        {CUSTOM_SOURCES.map(src => {
          const active = customSources.has(src.id)
          return (
            <div key={src.id} style={{
              padding: 18, borderRadius: 14,
              border: `1px solid ${active ? src.color : BORDER}`,
              background: active ? `${src.color}08` : CARD,
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 6 }}>{src.label}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 14, lineHeight: 1.4 }}>{src.desc}</div>
              <button
                onClick={() => toggleSource(src.id)}
                style={{
                  padding: '8px 16px', borderRadius: 8, width: '100%',
                  border: `1px solid ${src.color}40`,
                  background: active ? `${src.color}15` : `${src.color}08`,
                  color: src.color, fontSize: 12, fontWeight: 600,
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                {active ? '✓ Added' : src.action}
              </button>
            </div>
          )
        })}
      </div>

      {/* Custom instructions textarea */}
      {customSources.has('instructions') && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginBottom: 8 }}>CUSTOM INSTRUCTIONS</div>
          <textarea
            value={customInstructions}
            onChange={e => setCustomInstructions(e.target.value)}
            placeholder="Tell Atlas your approach, rules, risk tolerance, preferred setups, or anything else it should know..."
            rows={4}
            style={{
              width: '100%', padding: '14px 16px', borderRadius: 12,
              background: 'rgba(255,255,255,0.03)', border: `1px solid ${BORDER}`,
              color: '#fff', fontSize: 13, fontFamily: 'inherit', outline: 'none',
              resize: 'vertical', boxSizing: 'border-box',
            }}
          />
        </div>
      )}

      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.2)', lineHeight: 1.5, padding: '12px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: `1px solid ${BORDER}` }}>
        The more relevant knowledge you provide, the smarter and more aligned Atlas will become. You can add or remove sources anytime. Atlas will prioritize high-quality, relevant information.
      </div>
    </>
  )

  const renderStep4 = () => (
    <>
      <div style={{ fontSize: 11, color: PURPLE, letterSpacing: 2, fontWeight: 600, marginBottom: 8 }}>STEP 5 OF 5</div>
      <div style={{ fontSize: isMobile ? 20 : 28, fontWeight: 700, color: '#fff', marginBottom: 6 }}>Review your mission & launch Atlas</div>
      <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28, lineHeight: 1.5 }}>
        Review all settings before starting. Atlas will begin researching, analyzing, and building knowledge based on your mission.
      </div>

      {/* Summary sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Mission Goal */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: `${selectedObj?.color || PURPLE}15`, border: `1px solid ${selectedObj?.color || PURPLE}25`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={selectedObj?.color || PURPLE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d={selectedObj?.icon || 'M12 5v14m-7-7h14'} />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', letterSpacing: 1 }}>MISSION GOAL</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#fff' }}>{selectedObj?.label.replace('\n', ' ') || 'Not set'}</div>
            </div>
          </div>
          {objectiveDesc && <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', paddingLeft: 48 }}>{objectiveDesc}</div>}
        </div>

        {/* Skills */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: `${CYAN}15`, border: `1px solid ${CYAN}25`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={CYAN} strokeWidth="1.5"><path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', letterSpacing: 1 }}>SKILLS & TOPICS ({selectedSkills.size})</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingLeft: 48 }}>
            {[...selectedSkills].map(id => {
              const sk = SKILLS.find(s => s.id === id)
              return (
                <span key={id} style={{
                  padding: '5px 12px', borderRadius: 20,
                  background: `${sk?.color || PURPLE}10`, border: `1px solid ${sk?.color || PURPLE}20`,
                  color: 'rgba(255,255,255,0.6)', fontSize: 12,
                }}>{sk?.label || id.replace('custom_', '')}</span>
              )
            })}
          </div>
        </div>

        {/* Research */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: `${ORANGE}15`, border: `1px solid ${ORANGE}25`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={ORANGE} strokeWidth="1.5"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', letterSpacing: 1 }}>RESEARCH INTENSITY & FREQUENCY</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#fff' }}>
                {selectedIntensity?.label || 'Not set'} · {selectedIntensity?.time || ''}
                <span style={{ color: 'rgba(255,255,255,0.3)', fontWeight: 400 }}> · {selectedFreq?.label || ''}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Knowledge Sources */}
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: `${GREEN}15`, border: `1px solid ${GREEN}25`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="1.5"><path d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" /></svg>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', letterSpacing: 1 }}>KNOWLEDGE SOURCES ({4 + customSources.size})</div>
            </div>
          </div>
          <div style={{ paddingLeft: 48 }}>
            {BUILTIN_SOURCES.map(s => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth="2.5"><path d="M5 13l4 4L19 7" /></svg>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>{s.label.replace('\n', ' ')}</span>
              </div>
            ))}
            {[...customSources].map(id => {
              const src = CUSTOM_SOURCES.find(s => s.id === id)
              return (
                <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={PURPLE} strokeWidth="2.5"><path d="M5 13l4 4L19 7" /></svg>
                  <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>{src?.label || id}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )

  // If training is active, show status overlay
  if (isTraining) {
    return (
      <div style={{ minHeight: '100%', background: BG, fontFamily: "'Inter', sans-serif", color: '#e2e8f0', padding: '40px 48px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: 500 }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%', margin: '0 auto 24px',
            background: `${GREEN}15`, border: `2px solid ${GREEN}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', background: GREEN, animation: 'pulse 2s infinite' }} />
          </div>
          <div style={{ fontSize: isMobile ? 20 : 28, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Atlas is training...</div>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>
            {selectedObj?.label.replace('\n', ' ')} · {selectedSkills.size} skills · {selectedIntensity?.label}
          </div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.25)', marginBottom: 32 }}>
            {selectedFreq?.label} · Results & insights will be added to Atlas Memory
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button onClick={stopTraining} style={{
              padding: '12px 32px', borderRadius: 10,
              border: `1px solid ${RED}30`, background: `${RED}08`,
              color: RED, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            }}>Stop Training</button>
            <button onClick={() => { stopTraining(); setStep(0) }} style={{
              padding: '12px 32px', borderRadius: 10,
              border: `1px solid ${BORDER}`, background: CARD,
              color: 'rgba(255,255,255,0.5)', fontSize: 14, fontWeight: 400, cursor: 'pointer', fontFamily: 'inherit',
            }}>New Mission</button>
          </div>
        </div>
        <style>{`@keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }`}</style>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', background: BG, fontFamily: "'Inter', sans-serif", color: '#e2e8f0', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: isMobile ? '16px 16px 0' : '24px 32px 0', flexShrink: 0 }}>
        <ProgressBar />
      </div>

      <div style={{ flex: 1, overflow: 'auto', display: 'flex', gap: isMobile ? 0 : 32, padding: isMobile ? '0 12px' : '0 32px' }}>
        {/* Main content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {step === 0 && renderStep0()}
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </div>

        {/* Sidebar */}
        {!isMobile && <SidebarSummary />}
      </div>

      {/* Navigation — always visible at bottom */}
      <div style={{ padding: isMobile ? '10px 12px 12px' : '12px 32px 16px', flexShrink: 0, borderTop: `1px solid ${BORDER}`, background: BG }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {step > 0 ? (
              <button
                onClick={() => setStep(step - 1)}
                style={{
                  padding: '12px 28px', borderRadius: 10,
                  border: `1px solid ${BORDER}`, background: 'transparent',
                  color: 'rgba(255,255,255,0.5)', fontSize: 14,
                  cursor: 'pointer', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', gap: 8,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5m7-7l-7 7 7 7" /></svg>
                Back
              </button>
            ) : <div />}

            {step < 4 ? (
              <button
                onClick={() => canNext(step) && setStep(step + 1)}
                disabled={!canNext(step)}
                style={{
                  padding: '12px 32px', borderRadius: 10,
                  border: 'none',
                  background: canNext(step) ? '#fff' : 'rgba(255,255,255,0.06)',
                  color: canNext(step) ? '#000' : 'rgba(255,255,255,0.2)',
                  fontSize: 14, fontWeight: 600,
                  cursor: canNext(step) ? 'pointer' : 'default',
                  fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: canNext(step) ? `0 0 24px ${PURPLE}30` : 'none',
                }}
              >
                {step === 0 ? 'Build Training Plan' : 'Next Step'}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14m-7-7l7 7-7 7" /></svg>
              </button>
            ) : (
              <button
                onClick={launchAtlas}
                style={{
                  padding: '14px 48px', borderRadius: 12,
                  border: 'none',
                  background: `linear-gradient(135deg, ${GREEN}, #059669)`,
                  color: '#fff', fontSize: 16, fontWeight: 700,
                  cursor: 'pointer', fontFamily: 'inherit',
                  boxShadow: `0 0 30px ${GREEN}30`,
                  display: 'flex', alignItems: 'center', gap: 10,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                Launch Atlas
              </button>
            )}
        </div>
      </div>
    </div>
  )
}
