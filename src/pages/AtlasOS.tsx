import { useState, useEffect, useRef, useCallback } from 'react'

const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538'

const COMMANDS: Record<string, string> = {
  perps: 'Opening Perpetuals workspace...',
  spot: 'Opening Spot trading workspace...',
  intelligence: 'Opening Intelligence dashboard...',
  alpha: 'Opening Alpha Finder...',
  sol: 'Loading SOL/USD — Price: $172.30, 24h: +3.2%',
  btc: 'Loading BTC/USD — Price: $68,150, 24h: +1.1%',
  eth: 'Loading ETH/USD — Price: $3,790, 24h: -0.4%',
  regime: 'Current regime: RISK-OFF — Bearish bias detected across majors',
  whale: '3 whale transfers in last hour: 500 BTC moved to exchange, 12K ETH withdrawn',
  risk: 'Portfolio risk: LOW — All positions within limits. Max exposure: 32%',
  pnl: 'Today P&L: +$127.40 (+1.27%) | Week: +$847.23 (+8.47%)',
  positions: '4 open positions — BTC Long, ETH Long, SOL Short, ARB Long',
  accuracy: 'Department accuracy: Governance 97%, Failure 95%, Risk 94%, Market 91%',
  status: 'Atlas OS v2.0 — All systems operational. 12 departments active.',
  debate: 'Initiating Shadow Debate on current market conditions...',
  training: 'Opening Training Center — 38/83 skills unlocked',
  skills: 'Opening Skill Tree — Atlas Level 18, Trading highest at 31',
  paper: 'Opening Paper Trading — Portfolio: $10,847.23 (+8.47%)',
}

interface HistoryEntry {
  command: string
  response: string
  timestamp: string
  status: 'done' | 'processing'
}

const INITIAL_HISTORY: HistoryEntry[] = [
  { command: 'Open Perps', response: 'Opening Perpetuals workspace...', timestamp: '14:32:01', status: 'done' },
  { command: 'Show SOL', response: 'Loading SOL/USD chart...', timestamp: '14:31:18', status: 'done' },
  { command: 'Show AI tokens', response: 'Filtering AI narrative tokens...', timestamp: '14:29:44', status: 'done' },
  { command: "What's the market regime?", response: 'Bearish — risk-off detected', timestamp: '14:27:10', status: 'done' },
  { command: 'Run risk check', response: 'Portfolio risk: LOW — all positions within limits', timestamp: '14:24:55', status: 'done' },
  { command: 'Show my P&L', response: 'Today: +$127.40 (+1.27%)', timestamp: '14:22:33', status: 'done' },
  { command: 'Open Intelligence', response: 'Opening Intelligence dashboard...', timestamp: '14:20:07', status: 'done' },
  { command: 'Find whale activity', response: '3 whale transfers detected in last hour', timestamp: '14:18:41', status: 'done' },
]

const COMMAND_REF: { category: string; color: string; commands: string[] }[] = [
  { category: 'Navigation', color: B, commands: ['Open [workspace]', 'Go to [page]', 'Show [asset]'] },
  { category: 'Analysis', color: A, commands: ["What's the market regime?", 'Show whale activity', 'Run risk check'] },
  { category: 'Trading', color: G, commands: ['Show my positions', 'Show my P&L', 'Paper trade BTC long'] },
  { category: 'Atlas', color: '#a855f7', commands: ['Atlas status', 'Show department accuracy', 'Run debate on [asset]'] },
  { category: 'System', color: '#6b7280', commands: ['Show portfolio', 'Enable dark mode', 'Set language [lang]'] },
]

const QUICK_ACTIONS = ['Intelligence', 'Alpha', 'Trading', 'Training', 'Skills', 'Paper', 'Perps', 'Spot']

function processCommand(input: string): string {
  const lower = input.toLowerCase()
  for (const [keyword, response] of Object.entries(COMMANDS)) {
    if (lower.includes(keyword)) return response
  }
  return "I don't recognize that command. Try 'Open Perps' or 'Show BTC'."
}

function now(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

export default function AtlasOS() {
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<HistoryEntry[]>(INITIAL_HISTORY)
  const [currentCommand, setCurrentCommand] = useState('')
  const [commandStatus, setCommandStatus] = useState<'ready' | 'executing'>('ready')
  const [displayedResponse, setDisplayedResponse] = useState('')
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({ Navigation: true })
  const [activeQuickAction, setActiveQuickAction] = useState<string | null>(null)
  const [dots, setDots] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const historyRef = useRef<HTMLDivElement>(null)

  // Animated dots for "Atlas is listening..."
  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => (prev.length >= 3 ? '' : prev + '.'))
    }, 500)
    return () => clearInterval(interval)
  }, [])

  // Typewriter effect for displayed response
  const typeResponse = useCallback((text: string) => {
    setDisplayedResponse('')
    let i = 0
    const interval = setInterval(() => {
      i++
      setDisplayedResponse(text.slice(0, i))
      if (i >= text.length) clearInterval(interval)
    }, 20)
    return () => clearInterval(interval)
  }, [])

  const handleSubmit = useCallback((cmd?: string) => {
    const command = cmd || input.trim()
    if (!command) return
    setInput('')
    setCurrentCommand(command)
    setCommandStatus('executing')
    setDisplayedResponse('')

    const processingEntry: HistoryEntry = {
      command,
      response: '',
      timestamp: now(),
      status: 'processing',
    }
    setHistory(prev => [processingEntry, ...prev])

    setTimeout(() => {
      const response = processCommand(command)
      setCommandStatus('ready')
      typeResponse(response)
      setHistory(prev =>
        prev.map((entry, idx) =>
          idx === 0 ? { ...entry, response, status: 'done' as const } : entry
        )
      )
    }, 500)
  }, [input, typeResponse])

  const handleQuickAction = useCallback((action: string) => {
    setActiveQuickAction(action)
    handleSubmit(`Open ${action}`)
    setTimeout(() => setActiveQuickAction(null), 800)
  }, [handleSubmit])

  const toggleCategory = useCallback((category: string) => {
    setExpandedCategories(prev => ({ ...prev, [category]: !prev[category] }))
  }, [])

  return (
    <div style={{
      position: 'fixed', inset: 0, background: BG,
      fontFamily: "'Inter', sans-serif", color: '#fff',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <style>{`
        @keyframes atlasPulse {
          0%, 100% { box-shadow: 0 0 40px ${B}40, 0 0 80px ${B}20, inset 0 0 40px ${B}15; transform: scale(1); }
          50% { box-shadow: 0 0 60px ${B}60, 0 0 120px ${B}30, inset 0 0 60px ${B}25; transform: scale(1.04); }
        }
        @keyframes atlasRingRotate {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes atlasGlowPulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.7; }
        }
        @keyframes fadeInLeft {
          from { opacity: 0; transform: translateX(-20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes buttonGlow {
          0%, 100% { box-shadow: 0 0 0 transparent; }
          50% { box-shadow: 0 0 20px ${B}40; }
        }
        @keyframes processing {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .atlas-input::placeholder { color: #4a5568; }
        .atlas-input:focus { outline: none; box-shadow: 0 0 0 1px ${B}60, 0 0 20px ${B}20; }
        .history-entry { animation: fadeInLeft 0.3s ease; }
        .quick-btn { transition: all 0.2s ease; }
        .quick-btn:hover { box-shadow: 0 0 20px ${B}40; transform: translateY(-1px); }
        .cmd-ref-header { cursor: pointer; transition: all 0.15s ease; }
        .cmd-ref-header:hover { background: ${BD}80; }
        .scroll-area::-webkit-scrollbar { width: 4px; }
        .scroll-area::-webkit-scrollbar-track { background: transparent; }
        .scroll-area::-webkit-scrollbar-thumb { background: ${BD}; border-radius: 2px; }
      `}</style>

      {/* Header */}
      <div style={{
        padding: '16px 24px', borderBottom: `1px solid ${BD}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: CD,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 10, height: 10, borderRadius: '50%', background: B,
            boxShadow: `0 0 10px ${B}`,
          }} />
          <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: 1 }}>ATLAS OS</span>
          <span style={{
            fontSize: 11, color: '#6b7280',
            fontFamily: "'JetBrains Mono', monospace",
          }}>v2.0</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{
            fontSize: 11, color: G,
            fontFamily: "'JetBrains Mono', monospace",
          }}>12 DEPARTMENTS ONLINE</span>
          <span style={{
            fontSize: 11, color: '#6b7280',
            fontFamily: "'JetBrains Mono', monospace",
          }}>{now()}</span>
        </div>
      </div>

      {/* Main content area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* Left Panel — Command History */}
        <div style={{
          width: 340, borderRight: `1px solid ${BD}`, background: CD,
          display: 'flex', flexDirection: 'column',
        }}>
          <div style={{
            padding: '14px 16px', borderBottom: `1px solid ${BD}`,
            fontSize: 11, fontWeight: 600, color: '#6b7280',
            letterSpacing: 1, textTransform: 'uppercase',
          }}>
            Command History
          </div>
          <div ref={historyRef} className="scroll-area" style={{
            flex: 1, overflow: 'auto', padding: 8,
          }}>
            {history.map((entry, idx) => (
              <div key={`${entry.timestamp}-${idx}`} className="history-entry" style={{
                padding: '10px 12px', marginBottom: 4, borderRadius: 8,
                background: idx === 0 && entry.status === 'processing' ? `${B}10` : 'transparent',
                border: `1px solid ${idx === 0 && entry.status === 'processing' ? `${B}30` : 'transparent'}`,
                transition: 'all 0.2s ease',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{
                    fontSize: 12, fontWeight: 600, color: '#e2e8f0',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}>
                    &gt; {entry.command}
                  </span>
                  <span style={{ fontSize: 10, color: '#4a5568', fontFamily: "'JetBrains Mono', monospace" }}>
                    {entry.timestamp}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                  {entry.status === 'done' ? (
                    <span style={{ color: G, fontSize: 12, flexShrink: 0, marginTop: 1 }}>✓</span>
                  ) : (
                    <span style={{
                      display: 'inline-block', width: 12, height: 12, borderRadius: '50%',
                      border: `2px solid ${B}`, borderTopColor: 'transparent',
                      animation: 'atlasRingRotate 0.8s linear infinite',
                      flexShrink: 0, marginTop: 2,
                    }} />
                  )}
                  <span style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.4 }}>
                    {entry.status === 'processing' ? 'Processing...' : entry.response}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center — Atlas Command Ring */}
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          position: 'relative',
        }}>
          {/* Ambient background glow */}
          <div style={{
            position: 'absolute', top: '35%', left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 400, height: 400, borderRadius: '50%',
            background: `radial-gradient(circle, ${B}08 0%, transparent 70%)`,
            animation: 'atlasGlowPulse 4s ease-in-out infinite',
            pointerEvents: 'none',
          }} />

          {/* The Orb */}
          <div style={{ position: 'relative', marginBottom: 40 }}>
            {/* Outer rotating ring */}
            <div style={{
              position: 'absolute', top: '50%', left: '50%',
              width: 180, height: 180,
              border: `1px solid ${B}20`,
              borderTop: `2px solid ${B}80`,
              borderRadius: '50%',
              animation: 'atlasRingRotate 8s linear infinite',
            }} />
            {/* Second rotating ring */}
            <div style={{
              position: 'absolute', top: '50%', left: '50%',
              width: 210, height: 210,
              border: `1px solid ${B}10`,
              borderBottom: `1px solid ${B}40`,
              borderRadius: '50%',
              animation: 'atlasRingRotate 12s linear infinite reverse',
              marginTop: -105, marginLeft: -105,
            }} />
            {/* Core orb */}
            <div style={{
              width: 140, height: 140, borderRadius: '50%',
              background: `radial-gradient(circle at 40% 35%, ${B}30, ${B}10 50%, ${CD} 100%)`,
              border: `2px solid ${B}50`,
              animation: 'atlasPulse 3s ease-in-out infinite',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: `radial-gradient(circle, ${B}80, ${B}20)`,
                boxShadow: `0 0 30px ${B}60`,
              }} />
            </div>
          </div>

          {/* Listening text */}
          <div style={{
            fontSize: 14, color: `${B}cc`, fontWeight: 500,
            marginBottom: 8, letterSpacing: 0.5,
          }}>
            {commandStatus === 'executing' ? 'Executing' : 'Atlas is listening'}{dots}
          </div>

          {/* Current command display */}
          {currentCommand && (
            <div style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 13, color: '#e2e8f0',
              background: `${BD}80`, padding: '8px 20px',
              borderRadius: 8, marginBottom: 8,
              border: `1px solid ${BD}`,
              animation: 'fadeInUp 0.2s ease',
            }}>
              &gt; {currentCommand}
            </div>
          )}

          {/* Response display */}
          {displayedResponse && (
            <div style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 12, color: G, maxWidth: 500,
              textAlign: 'center', lineHeight: 1.5,
              animation: 'fadeInUp 0.2s ease',
            }}>
              {displayedResponse}
            </div>
          )}

          {/* Status indicator */}
          <div style={{
            position: 'absolute', bottom: 100,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: commandStatus === 'executing' ? A : G,
              boxShadow: `0 0 8px ${commandStatus === 'executing' ? A : G}`,
            }} />
            <span style={{
              fontSize: 11, color: '#6b7280',
              fontFamily: "'JetBrains Mono', monospace",
              textTransform: 'uppercase', letterSpacing: 1,
            }}>
              {commandStatus === 'executing' ? 'Executing' : 'Ready'}
            </span>
          </div>
        </div>

        {/* Right Panel — Available Commands */}
        <div style={{
          width: 300, borderLeft: `1px solid ${BD}`, background: CD,
          display: 'flex', flexDirection: 'column',
        }}>
          <div style={{
            padding: '14px 16px', borderBottom: `1px solid ${BD}`,
            fontSize: 11, fontWeight: 600, color: '#6b7280',
            letterSpacing: 1, textTransform: 'uppercase',
          }}>
            Available Commands
          </div>
          <div className="scroll-area" style={{ flex: 1, overflow: 'auto', padding: 8 }}>
            {COMMAND_REF.map(({ category, color, commands }) => (
              <div key={category} style={{ marginBottom: 4 }}>
                <div
                  className="cmd-ref-header"
                  onClick={() => toggleCategory(category)}
                  style={{
                    padding: '10px 12px', borderRadius: 6,
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: 2,
                      background: color,
                    }} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>
                      {category}
                    </span>
                  </div>
                  <span style={{
                    fontSize: 10, color: '#4a5568',
                    transform: expandedCategories[category] ? 'rotate(90deg)' : 'rotate(0deg)',
                    transition: 'transform 0.15s ease',
                  }}>
                    ▶
                  </span>
                </div>
                {expandedCategories[category] && (
                  <div style={{ padding: '4px 12px 8px 28px' }}>
                    {commands.map(cmd => (
                      <div
                        key={cmd}
                        onClick={() => {
                          setInput(cmd)
                          inputRef.current?.focus()
                        }}
                        style={{
                          fontSize: 11, color: '#94a3b8', padding: '5px 8px',
                          fontFamily: "'JetBrains Mono', monospace",
                          borderRadius: 4, cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = `${BD}80`
                          e.currentTarget.style.color = '#e2e8f0'
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'transparent'
                          e.currentTarget.style.color = '#94a3b8'
                        }}
                      >
                        {cmd}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div style={{
        borderTop: `1px solid ${BD}`, background: CD,
        padding: '12px 24px', display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        {/* Quick Action Buttons */}
        <div style={{
          display: 'flex', justifyContent: 'center', gap: 8,
        }}>
          {QUICK_ACTIONS.map(action => {
            const isActive = activeQuickAction === action
            return (
              <button
                key={action}
                className="quick-btn"
                onClick={() => handleQuickAction(action)}
                style={{
                  padding: '6px 16px', borderRadius: 20,
                  fontSize: 11, fontWeight: 600, letterSpacing: 0.5,
                  fontFamily: "'Inter', sans-serif",
                  cursor: 'pointer',
                  border: `1px solid ${isActive ? B : BD}`,
                  background: isActive
                    ? `linear-gradient(135deg, ${B}30, ${B}10)`
                    : `${BG}`,
                  color: isActive ? B : '#94a3b8',
                  ...(isActive ? { animation: 'buttonGlow 0.8s ease' } : {}),
                }}
              >
                {action}
              </button>
            )
          })}
        </div>

        {/* Command Input */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          maxWidth: 700, margin: '0 auto', width: '100%',
        }}>
          <span style={{
            color: B, fontFamily: "'JetBrains Mono', monospace",
            fontSize: 14, fontWeight: 700, flexShrink: 0,
          }}>
            atlas&gt;
          </span>
          <input
            ref={inputRef}
            className="atlas-input"
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSubmit() }}
            placeholder="Type a command or speak..."
            style={{
              flex: 1, background: BG, border: `1px solid ${BD}`,
              borderRadius: 8, padding: '10px 16px',
              color: '#e2e8f0', fontSize: 13,
              fontFamily: "'JetBrains Mono', monospace",
              caretColor: B,
            }}
          />
          <button
            onClick={() => handleSubmit()}
            style={{
              padding: '10px 20px', borderRadius: 8,
              background: `linear-gradient(135deg, ${B}, ${B}cc)`,
              border: 'none', color: '#fff', fontSize: 12,
              fontWeight: 600, cursor: 'pointer',
              fontFamily: "'Inter', sans-serif",
              letterSpacing: 0.5,
            }}
            onMouseEnter={e => { e.currentTarget.style.opacity = '0.85' }}
            onMouseLeave={e => { e.currentTarget.style.opacity = '1' }}
          >
            Execute
          </button>
        </div>
      </div>
    </div>
  )
}
