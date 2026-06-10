import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

/* ─── slide data ─── */
interface SlideData {
  headline: string
  lines: string[]
  cta: string
}

const slides: SlideData[] = [
  /* 0 — THE PROBLEM */
  {
    headline: 'EVERYONE HAS ACCESS TO THE SAME INFORMATION.',
    lines: [
      'The same charts.',
      'The same indicators.',
      'The same signals.',
      'The same AI.',
      '',
      'Yet most traders still lose.',
      '',
      'Why?',
      '',
      'Because information isn\u2019t the problem.',
      'The problem is that nothing remembers you.',
    ],
    cta: 'CONTINUE',
  },
  /* 1 — THE TRUTH */
  {
    headline: 'YOU KEEP LEARNING. YOUR TOOLS KEEP FORGETTING.',
    lines: [
      'Every lesson.',
      'Every mistake.',
      'Every winning setup.',
      'Every market cycle.',
      '',
      'Lost.',
      '',
      'The moment you close the tab.',
      '',
      'Tomorrow you start over.',
      'Again.',
      'And again.',
      'And again.',
    ],
    cta: 'CONTINUE',
  },
  /* 2 — SHARED AI */
  {
    headline: 'MOST AI WAS NEVER BUILT FOR YOU.',
    lines: [
      'It doesn\u2019t know your goals.',
      'It doesn\u2019t know your strengths.',
      'It doesn\u2019t know your weaknesses.',
      'It doesn\u2019t know your risk tolerance.',
      '',
      'It gives the same answers to everyone.',
      'The same signals.',
      'The same opportunities.',
      'The same mistakes.',
      '',
      'When everyone follows the same intelligence...',
      'everyone gets the same results.',
    ],
    cta: 'CONTINUE',
  },
  /* 3 — THE SHIFT */
  {
    headline: 'WHAT IF YOUR INTELLIGENCE COULD EVOLVE?',
    lines: [
      'You name it.',
      'You train it.',
      'You teach it.',
      '',
      'It starts learning who you are.',
      'It remembers every trade.',
      'Every decision.',
      'Every success.',
      'Every failure.',
      '',
      'And every day...',
      'it becomes a better version of itself.',
      '',
      'Built specifically for you.',
    ],
    cta: 'CONTINUE',
  },
  /* 4 — MEET ATLAS */
  {
    headline: 'THE FIRST PERSONAL INTELLIGENCE ORGANIZATION.',
    lines: [
      'Most traders work alone.',
      '',
      'Atlas gives you an entire organization.',
      '',
      'Research Atlas.',
      'Trading Atlas.',
      'Risk Atlas.',
      'Memory Atlas.',
      'Audit Atlas.',
      '',
      'Working together.',
      '24 hours a day.',
      '7 days a week.',
      'While you sleep.',
    ],
    cta: 'MEET THE TEAM',
  },
  /* 5 — YOUR EDGE */
  {
    headline: 'YOUR EDGE DOESN\u2019T RESET.',
    lines: [
      'Most traders start over every morning.',
      '',
      'Atlas doesn\u2019t.',
      '',
      'Yesterday becomes today\u2019s advantage.',
      'Today\u2019s advantage becomes next year\u2019s edge.',
      '',
      'Every chart studied.',
      'Every trade reviewed.',
      'Every lesson remembered.',
      '',
      'The longer Atlas works for you...',
      'the more valuable it becomes.',
    ],
    cta: 'CONTINUE',
  },
  /* 6 — THE MOAT */
  {
    headline: 'NO TWO ATLAS INSTANCES BECOME THE SAME.',
    lines: [
      'Every user trains their own intelligence.',
      '',
      'Your Atlas learns:',
      '',
      'Your habits.',
      'Your strengths.',
      'Your weaknesses.',
      'Your blind spots.',
      'Your decision patterns.',
      '',
      'Over time Atlas becomes uniquely yours.',
      '',
      'Leaving Atlas means leaving years of intelligence behind.',
    ],
    cta: 'CONTINUE',
  },
  /* 7 — ALWAYS ON */
  {
    headline: 'ATLAS NEVER SLEEPS.',
    lines: [
      'While you\u2019re working.',
      'While you\u2019re traveling.',
      'While you\u2019re sleeping.',
      '',
      'Atlas is studying.',
      '',
      'Markets.',
      'News.',
      'Charts.',
      'Behavior.',
      'Risk.',
      'Opportunities.',
      '',
      'Searching for ways to help you improve.',
      '',
      '24 hours a day.',
      '365 days a year.',
    ],
    cta: 'CONTINUE',
  },
  /* 8 — THE NETWORK */
  {
    headline: 'MILLIONS OF HOURS OF INTELLIGENCE.',
    lines: [
      'Your private intelligence remains yours.',
      '',
      'But anonymized insights flow through the network.',
      '',
      'Patterns.',
      'Market behavior.',
      'Risk events.',
      'Opportunities.',
      '',
      'Collective intelligence strengthens every Atlas.',
      '',
      'Personal knowledge.',
      'Collective wisdom.',
      'One continuously improving network.',
    ],
    cta: 'CONTINUE',
  },
  /* 9 — THE BIG IDEA */
  {
    headline: 'WHAT IF EVERY PERSON HAD THEIR OWN HEDGE FUND ANALYST?',
    lines: [
      'An analyst studying charts.',
      'An analyst studying sentiment.',
      'An analyst studying risk.',
      'An analyst studying opportunities.',
      'An analyst studying your behavior.',
      '',
      'All working together.',
      '',
      'Focused on one mission.',
      '',
      'Helping you make better decisions.',
    ],
    cta: 'CONTINUE',
  },
  /* 10 — THE FUTURE */
  {
    headline: 'THE FUTURE ISN\u2019T ONE AI.\nIT\u2019S YOUR OWN AI ORGANIZATION.',
    lines: [
      'Millions of people will use AI.',
      '',
      'Very few will own an intelligence',
      'that grows alongside them.',
      '',
      'Atlas is building that future.',
      '',
      'One user.',
      'One intelligence.',
      'One decision at a time.',
    ],
    cta: 'CONTINUE',
  },
  /* 11 — THE VISION */
  {
    headline: 'THIS ISN\u2019T ANOTHER TRADING PLATFORM.',
    lines: [
      'This is not another chatbot.',
      'Not another signal group.',
      'Not another trading bot.',
      '',
      'This is your personal intelligence environment.',
      '',
      'An intelligence that compounds.',
      'An intelligence that remembers.',
      'An intelligence that evolves.',
      'An intelligence that grows with you.',
    ],
    cta: 'BOOT ATLAS',
  },
  /* 12 — FINAL BOOT */
  {
    headline: 'READY TO BUILD YOUR ATLAS?',
    lines: [
      'Train it.',
      'Teach it.',
      'Grow it.',
      '',
      'And let it work while you sleep.',
    ],
    cta: 'BOOT SURGEOS',
  },
]

/* ─── particle canvas ─── */
interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  o: number
}

function ParticleCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  const particles = useRef<Particle[]>([])
  const raf = useRef<number>(0)

  const init = useCallback((w: number, h: number) => {
    const p: Particle[] = []
    for (let i = 0; i < 150; i++) {
      p.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.5 + 0.5,
        o: Math.random() * 0.4 + 0.1,
      })
    }
    particles.current = p
  }, [])

  useEffect(() => {
    const cvs = ref.current
    if (!cvs) return
    const ctx = cvs.getContext('2d')
    if (!ctx) return

    const resize = () => {
      cvs.width = window.innerWidth
      cvs.height = window.innerHeight
      if (particles.current.length === 0) init(cvs.width, cvs.height)
    }
    resize()
    window.addEventListener('resize', resize)

    const draw = () => {
      const w = cvs.width
      const h = cvs.height
      ctx.clearRect(0, 0, w, h)

      const pts = particles.current
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0) p.x = w
        if (p.x > w) p.x = 0
        if (p.y < 0) p.y = h
        if (p.y > h) p.y = 0

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(26,143,255,${p.o})`
        ctx.fill()

        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j]
          const dx = p.x - q.x
          const dy = p.y - q.y
          const dist = dx * dx + dy * dy
          if (dist < 18000) {
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
            ctx.strokeStyle = `rgba(26,143,255,${0.06 * (1 - dist / 18000)})`
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
        }
      }
      raf.current = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(raf.current)
      window.removeEventListener('resize', resize)
    }
  }, [init])

  return (
    <canvas
      ref={ref}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  )
}

/* ─── animation keyframes ─── */
const animCSS = `
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(22px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes glowPulse {
  0%, 100% { text-shadow: 0 0 20px rgba(26,143,255,0.3), 0 0 40px rgba(26,143,255,0.1); }
  50%      { text-shadow: 0 0 30px rgba(26,143,255,0.5), 0 0 60px rgba(26,143,255,0.2); }
}
@keyframes btnGlow {
  0%, 100% { box-shadow: 0 0 15px rgba(26,143,255,0.15); }
  50%      { box-shadow: 0 0 30px rgba(26,143,255,0.35); }
}
@keyframes fadeOut {
  from { opacity: 1; }
  to   { opacity: 0; }
}
@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
`

/* ─── main component ─── */
export default function Portal() {
  const [slide, setSlide] = useState(0)
  const [fading, setFading] = useState(false)
  const nav = useNavigate()
  const TOTAL_SLIDES = 13
  const transitioning = useRef(false)

  const next = useCallback(() => {
    if (transitioning.current) return
    if (slide >= TOTAL_SLIDES - 1) {
      nav('/boot')
      return
    }
    transitioning.current = true
    setFading(true)
    setTimeout(() => {
      setSlide((s) => s + 1)
      setFading(false)
      transitioning.current = false
    }, 600)
  }, [slide, nav])

  const data = slides[slide]

  const headlineDelay = 0.1
  const lineBaseDelay = 0.5
  const lineStep = 0.12

  return (
    <div
      onClick={next}
      style={{
        position: 'fixed',
        inset: 0,
        background: '#030508',
        cursor: 'pointer',
        overflow: 'hidden',
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: animCSS }} />

      {/* particle background */}
      <ParticleCanvas />

      {/* slide content */}
      <div
        key={slide}
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '60px 24px 120px',
          boxSizing: 'border-box',
          animation: fading
            ? 'fadeOut 0.6s ease both'
            : 'fadeIn 0.6s ease both',
        }}
      >
        {/* headline */}
        {data.headline && (
          <h1
            style={{
              fontFamily:
                "'Inter', 'SF Pro Display', -apple-system, sans-serif",
              fontSize: 'clamp(20px, 4vw, 36px)',
              fontWeight: 700,
              color: '#1a8fff',
              textTransform: 'uppercase',
              letterSpacing: '4px',
              textAlign: 'center',
              marginBottom: 48,
              maxWidth: 800,
              lineHeight: 1.3,
              textShadow:
                '0 0 20px rgba(26,143,255,0.3), 0 0 40px rgba(26,143,255,0.1)',
              animation: `fadeInUp 0.8s ease ${headlineDelay}s both, glowPulse 4s ease-in-out infinite`,
            }}
          >
            {data.headline}
          </h1>
        )}

        {/* body lines */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            maxWidth: 640,
            width: '100%',
          }}
        >
          {data.lines.map((line, i) => {
            if (line === '') {
              return (
                <div key={`spacer-${i}`} style={{ height: 12 }} />
              )
            }
            const delay = lineBaseDelay + i * lineStep
            return (
              <p
                key={`${slide}-${i}`}
                style={{
                  fontFamily:
                    "'Inter', 'SF Pro Display', -apple-system, sans-serif",
                  fontSize: 'clamp(15px, 2.5vw, 18px)',
                  color: 'rgba(255,255,255,0.4)',
                  lineHeight: 1.8,
                  margin: 0,
                  textAlign: 'center',
                  textShadow: '0 0 8px rgba(26,143,255,0.06)',
                  animation: `fadeInUp 0.8s ease ${delay}s both`,
                }}
              >
                {line}
              </p>
            )
          })}
        </div>

        {/* CTA button */}
        {data.cta && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              next()
            }}
            style={{
              marginTop: 56,
              padding: '14px 48px',
              background: 'transparent',
              border: '1px solid rgba(26,143,255,0.3)',
              borderRadius: 4,
              color: '#1a8fff',
              fontFamily:
                "'Inter', 'SF Pro Display', -apple-system, sans-serif",
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: '3px',
              cursor: 'pointer',
              textTransform: 'uppercase',
              transition: 'all 0.3s ease',
              animation: `fadeInUp 0.8s ease ${lineBaseDelay + data.lines.length * lineStep + 0.2}s both, btnGlow 3s ease-in-out infinite`,
            }}
            onMouseEnter={(e) => {
              const t = e.currentTarget
              t.style.background = 'rgba(26,143,255,0.08)'
              t.style.borderColor = 'rgba(26,143,255,0.6)'
              t.style.boxShadow = '0 0 30px rgba(26,143,255,0.3)'
            }}
            onMouseLeave={(e) => {
              const t = e.currentTarget
              t.style.background = 'transparent'
              t.style.borderColor = 'rgba(26,143,255,0.3)'
              t.style.boxShadow = ''
            }}
          >
            {data.cta}
          </button>
        )}
      </div>

      {/* progress dots */}
      <div
        style={{
          position: 'fixed',
          bottom: 32,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 8,
          zIndex: 10,
        }}
      >
        {Array.from({ length: TOTAL_SLIDES }).map((_, i) => (
          <div
            key={i}
            style={{
              width: i === slide ? 24 : 6,
              height: 6,
              borderRadius: 3,
              background:
                i === slide
                  ? '#1a8fff'
                  : i < slide
                    ? 'rgba(26,143,255,0.3)'
                    : 'rgba(255,255,255,0.12)',
              transition: 'all 0.4s ease',
              boxShadow:
                i === slide ? '0 0 10px rgba(26,143,255,0.4)' : 'none',
            }}
          />
        ))}
      </div>
    </div>
  )
}
