import { useState, useEffect, useCallback } from 'react'

const B = '#1a8fff'

const slides = [
  { src: '/images/slide-overview.png', alt: 'Your Personal Trading Intelligence' },
  { src: '/images/slide-problem.png', alt: 'The Problem with Shared AI' },
  { src: '/images/slide-why-personal.png', alt: 'Why Personal AI Wins' },
  { src: '/images/slide-how-it-works.png', alt: 'How Personal Intelligence Works' },
  { src: '/images/slide-3brains.png', alt: 'The 3 Brains of Your AI' },
  { src: '/images/slide-experience.png', alt: 'What You Actually Experience' },
  { src: '/images/slide-flywheel.png', alt: 'The Intelligence Flywheel' },
  { src: '/images/slide-network.png', alt: 'Network Intelligence' },
  { src: 'demo', alt: 'Live Demo' },
]

export default function Deck() {
  const [current, setCurrent] = useState(0)
  const [fade, setFade] = useState(true)
  const total = slides.length

  const goTo = useCallback((idx: number) => {
    if (idx < 0 || idx >= total || idx === current) return
    setFade(false)
    setTimeout(() => {
      setCurrent(idx)
      setFade(true)
    }, 300)
  }, [current, total])

  const next = useCallback(() => goTo(current + 1), [goTo, current])
  const prev = useCallback(() => goTo(current - 1), [goTo, current])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next() }
      if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); prev() }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [next, prev])

  const isDemo = slides[current].src === 'demo'

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#030508',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
      cursor: 'none',
    }}
      onMouseMove={e => {
        // show cursor on mouse move
        const el = e.currentTarget
        el.style.cursor = 'default'
        clearTimeout((el as any)._cursorTimer)
        ;(el as any)._cursorTimer = setTimeout(() => { el.style.cursor = 'none' }, 2000)
      }}
    >
      {/* Progress bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2, zIndex: 50,
        background: 'rgba(255,255,255,0.05)',
      }}>
        <div style={{
          height: '100%', background: B,
          width: `${((current + 1) / total) * 100}%`,
          transition: 'width 0.5s ease',
          boxShadow: `0 0 10px ${B}60`,
        }} />
      </div>

      {/* Slide counter */}
      <div style={{
        position: 'absolute', top: 16, right: 24, zIndex: 50,
        fontSize: 12, color: 'rgba(255,255,255,0.15)', letterSpacing: '2px',
        fontFamily: 'monospace',
      }}>
        {String(current + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </div>

      {/* Main slide area */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        opacity: fade ? 1 : 0,
        transition: 'opacity 0.3s ease',
        padding: isDemo ? 0 : '20px',
      }}>
        {isDemo ? (
          /* Live demo — iframe of actual app in a desktop frame */
          <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Desktop title bar */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 16px', background: '#111318',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#eab308' }} />
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#22c55e' }} />
              </div>
              <div style={{
                flex: 1, textAlign: 'center',
                fontSize: 12, color: 'rgba(255,255,255,0.3)', letterSpacing: '1px',
              }}>
                SURGE AI TRADE — COMMAND CENTER
              </div>
              <div style={{ width: 50 }} />
            </div>
            {/* App iframe */}
            <iframe
              src="https://aitrade.surgechain.io"
              style={{
                flex: 1, border: 'none', width: '100%',
                background: '#0a0e13',
              }}
              title="Surge AI Trade Demo"
            />
          </div>
        ) : (
          /* Image slide */
          <img
            src={slides[current].src}
            alt={slides[current].alt}
            style={{
              maxWidth: '100%', maxHeight: '100%',
              objectFit: 'contain',
              borderRadius: 4,
            }}
          />
        )}
      </div>

      {/* Click zones for navigation */}
      <div
        onClick={prev}
        style={{
          position: 'absolute', left: 0, top: 0, bottom: 0, width: '15%',
          zIndex: 40, cursor: current > 0 ? 'w-resize' : 'default',
        }}
      />
      <div
        onClick={next}
        style={{
          position: 'absolute', right: 0, top: 0, bottom: 0, width: '15%',
          zIndex: 40, cursor: current < total - 1 ? 'e-resize' : 'default',
        }}
      />

      {/* Navigation arrows — show on hover */}
      {current > 0 && (
        <div
          onClick={prev}
          style={{
            position: 'absolute', left: 20, top: '50%', transform: 'translateY(-50%)',
            zIndex: 45, cursor: 'pointer', opacity: 0.15,
            transition: 'opacity 0.3s',
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.6'}
          onMouseLeave={e => e.currentTarget.style.opacity = '0.15'}
        >
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#fff" strokeWidth="2">
            <path d="M20 8l-8 8 8 8" />
          </svg>
        </div>
      )}
      {current < total - 1 && (
        <div
          onClick={next}
          style={{
            position: 'absolute', right: 20, top: '50%', transform: 'translateY(-50%)',
            zIndex: 45, cursor: 'pointer', opacity: 0.15,
            transition: 'opacity 0.3s',
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.6'}
          onMouseLeave={e => e.currentTarget.style.opacity = '0.15'}
        >
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#fff" strokeWidth="2">
            <path d="M12 8l8 8-8 8" />
          </svg>
        </div>
      )}

      {/* Dot navigation */}
      <div style={{
        position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
        display: 'flex', gap: 8, zIndex: 50,
      }}>
        {slides.map((_, i) => (
          <div
            key={i}
            onClick={() => goTo(i)}
            style={{
              width: i === current ? 24 : 6, height: 6, borderRadius: 3,
              background: i === current ? B : 'rgba(255,255,255,0.1)',
              cursor: 'pointer', transition: 'all 0.3s ease',
              boxShadow: i === current ? `0 0 10px ${B}50` : 'none',
            }}
          />
        ))}
      </div>

      {/* Keyboard hint — fades out */}
      {current === 0 && (
        <div style={{
          position: 'absolute', bottom: 40, left: '50%', transform: 'translateX(-50%)',
          fontSize: 11, color: 'rgba(255,255,255,0.12)', letterSpacing: '2px',
          animation: 'fadeIn 1s ease 2s both',
          zIndex: 50,
        }}>
          ARROW KEYS OR CLICK TO NAVIGATE
        </div>
      )}
    </div>
  )
}
