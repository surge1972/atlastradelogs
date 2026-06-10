import { useState, useRef, useEffect } from 'react'
import { askCopilot } from '../lib/api'

export default function SurgeGPT() {
  const aiName = localStorage.getItem('surgeos_ai_name') || 'SurgeGPT'
  const userName = localStorage.getItem('surgeos_wallet') ? JSON.parse(localStorage.getItem('surgeos_wallet')!).address?.slice(0, 6) : 'Farida'
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (msg: string) => {
    if (!msg.trim() || loading) return
    setMessages(p => [...p, { role: 'user', text: msg.trim() }])
    setInput('')
    setLoading(true)
    if (inputRef.current) inputRef.current.style.height = '24px'
    try {
      const res = await askCopilot(msg)
      setMessages(p => [...p, { role: 'ai', text: res.response }])
    } catch {
      setMessages(p => [...p, { role: 'ai', text: 'Something went wrong. Please try again.' }])
    }
    setLoading(false)
    setTimeout(() => inputRef.current?.focus(), 100)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    e.target.style.height = '24px'
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px'
  }

  const suggestions = [
    'What is the current market regime?',
    'Recommend a strategy for SOL',
    'Explain DCA strategy for beginners',
    'What risk should I watch for right now?',
    'Generate a momentum scalp strategy',
    'What leverage should I use on ETH?',
  ]

  return (
    <>
    <style>{`
      @media (max-width: 768px) {
        .surgegpt-topbar { padding: 0 12px !important; height: 48px !important; }
        .surgegpt-topbar-title { font-size: 14px !important; }
        .surgegpt-empty-state { padding: 40px 16px !important; }
        .surgegpt-empty-heading { font-size: 22px !important; }
        .surgegpt-empty-sub { font-size: 13px !important; margin-bottom: 32px !important; }
        .surgegpt-suggestions { grid-template-columns: 1fr !important; }
        .surgegpt-suggestions button { font-size: 13px !important; padding: 12px 14px !important; }
        .surgegpt-messages-wrap { padding: 16px 12px 32px !important; }
        .surgegpt-message { max-width: 95% !important; }
        .surgegpt-message-text { font-size: 14px !important; }
        .surgegpt-input-area { padding: 8px 12px 12px !important; }
        .surgegpt-input-wrap { padding: 10px 12px !important; }
        .surgegpt-input-wrap textarea { font-size: 14px !important; }
        .surgegpt-disclaimer { font-size: 10px !important; }
      }
    `}</style>
    <div style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      background: '#ffffff',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    }}>
      {/* Top bar */}
      <div className="surgegpt-topbar" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 20px', height: 56, borderBottom: '1px solid #e5e5e5',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: '#0a0e13', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="18" height="18" viewBox="0 0 28 28" fill="none" stroke="#1a8fff" strokeWidth="1.5">
              <circle cx="14" cy="14" r="10" />
              <circle cx="14" cy="14" r="3" fill="#1a8fff" />
              <path d="M14 4v3M14 21v3M4 14h3M21 14h3" />
            </svg>
          </div>
          <span className="surgegpt-topbar-title" style={{ fontSize: 16, fontWeight: 600, color: '#0a0e13', letterSpacing: '-0.02em' }}>{aiName}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: '#22c55e', display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
            Online
          </span>
          <a href="/demo" style={{
            fontSize: 12, color: '#666', padding: '6px 12px', borderRadius: 6,
            border: '1px solid #e5e5e5', textDecoration: 'none',
          }}>
            Back to SurgeOS
          </a>
        </div>
      </div>

      {/* Chat area */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {messages.length === 0 ? (
          /* Empty state */
          <div className="surgegpt-empty-state" style={{ maxWidth: 680, margin: '0 auto', padding: '80px 20px', textAlign: 'center' }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: '#0a0e13', margin: '0 auto 24px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#1a8fff" strokeWidth="1.2">
                <circle cx="14" cy="14" r="10" />
                <circle cx="14" cy="14" r="3" fill="#1a8fff" />
                <path d="M14 4v3M14 21v3M4 14h3M21 14h3" />
              </svg>
            </div>
            <h1 className="surgegpt-empty-heading" style={{ fontSize: 28, fontWeight: 600, color: '#0a0e13', letterSpacing: '-0.03em', marginBottom: 8 }}>
              Hi {userName}, ready to make some money?
            </h1>
            <p className="surgegpt-empty-sub" style={{ fontSize: 15, color: '#888', marginBottom: 48 }}>
              Your personal trading intelligence is online. Ask me anything.
            </p>
            <div className="surgegpt-suggestions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => send(s)}
                  style={{
                    padding: '14px 16px', borderRadius: 12,
                    border: '1px solid #e5e5e5', background: '#fafafa',
                    color: '#333', fontSize: 14, textAlign: 'left',
                    cursor: 'pointer', transition: 'background .15s, border-color .15s',
                    lineHeight: 1.4,
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#f0f0f0'; e.currentTarget.style.borderColor = '#ccc' }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#fafafa'; e.currentTarget.style.borderColor = '#e5e5e5' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Messages */
          <div className="surgegpt-messages-wrap" style={{ maxWidth: 680, margin: '0 auto', padding: '20px 20px 40px' }}>
            {messages.map((m, i) => (
              <div key={i} className="surgegpt-message" style={{ marginBottom: 28 }}>
                {/* Avatar + name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  {m.role === 'ai' ? (
                    <div style={{
                      width: 28, height: 28, borderRadius: 8,
                      background: '#0a0e13', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <svg width="14" height="14" viewBox="0 0 28 28" fill="none" stroke="#1a8fff" strokeWidth="1.5">
                        <circle cx="14" cy="14" r="10" />
                        <circle cx="14" cy="14" r="3" fill="#1a8fff" />
                      </svg>
                    </div>
                  ) : (
                    <div style={{
                      width: 28, height: 28, borderRadius: 8,
                      background: '#e5e5e5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#666" strokeWidth="1.5">
                        <circle cx="7" cy="5" r="3" />
                        <path d="M2 13c0-3 2.5-5 5-5s5 2 5 5" />
                      </svg>
                    </div>
                  )}
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0a0e13' }}>
                    {m.role === 'ai' ? 'SurgeGPT' : 'You'}
                  </span>
                </div>
                {/* Message text */}
                <div style={{ paddingLeft: 38 }}>
                  <p className="surgegpt-message-text" style={{
                    fontSize: 15, color: '#333', lineHeight: 1.7,
                    whiteSpace: 'pre-wrap', letterSpacing: '-0.01em',
                  }}>
                    {m.text}
                  </p>
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 8,
                    background: '#0a0e13', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <svg width="14" height="14" viewBox="0 0 28 28" fill="none" stroke="#1a8fff" strokeWidth="1.5">
                      <circle cx="14" cy="14" r="10" />
                      <circle cx="14" cy="14" r="3" fill="#1a8fff" />
                    </svg>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#0a0e13' }}>{aiName}</span>
                </div>
                <div style={{ paddingLeft: 38, display: 'flex', gap: 4 }}>
                  {[0, 1, 2].map(d => (
                    <div key={d} style={{
                      width: 8, height: 8, borderRadius: '50%', background: '#ccc',
                      animation: `pulse 1.2s ease ${d * 0.2}s infinite`,
                    }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="surgegpt-input-area" style={{
        padding: '12px 20px 20px', flexShrink: 0,
        background: '#ffffff',
      }}>
        <div className="surgegpt-input-wrap" style={{
          maxWidth: 680, margin: '0 auto',
          display: 'flex', alignItems: 'flex-end', gap: 10,
          background: '#f4f4f4', borderRadius: 16,
          border: '1px solid #e5e5e5', padding: '12px 16px',
          transition: 'border-color .2s',
        }}
          onFocus={e => e.currentTarget.style.borderColor = '#bbb'}
          onBlur={e => e.currentTarget.style.borderColor = '#e5e5e5'}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Message {aiName}..."
            rows={1}
            style={{
              flex: 1, background: 'none', border: 'none', outline: 'none',
              color: '#0a0e13', fontSize: 15, fontFamily: 'inherit',
              resize: 'none', lineHeight: '24px', height: 24,
              maxHeight: 200,
            }}
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || loading}
            style={{
              width: 36, height: 36, borderRadius: 10, border: 'none',
              background: input.trim() && !loading ? '#0a0e13' : '#e5e5e5',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: input.trim() && !loading ? 'pointer' : 'default',
              transition: 'background .15s', flexShrink: 0,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={input.trim() && !loading ? '#fff' : '#999'} strokeWidth="2">
              <path d="M8 12V4M5 7l3-3 3 3" />
            </svg>
          </button>
        </div>
        <p className="surgegpt-disclaimer" style={{ fontSize: 11, color: '#aaa', textAlign: 'center', marginTop: 8 }}>
          {aiName} can make mistakes. Not financial advice.
        </p>
      </div>
    </div>
    </>
  )
}
