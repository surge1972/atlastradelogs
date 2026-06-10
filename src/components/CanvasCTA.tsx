import React, { useState, useRef, useEffect } from 'react'

const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538'

export interface CTAButton {
  id: string
  text: string
  action: string
  color: 'blue' | 'green' | 'red' | 'amber' | 'gray'
  icon?: string
  disabled?: boolean
  data?: any
}

export interface CanvasCTAProps {
  ctas: CTAButton[]
  onAction: (action: string, data?: any) => void
  position?: 'toast' | 'widget' | 'floating'
  visible: boolean
}

const colorMap = {
  blue:  { base: B, bg: `${B}22`, bgHover: `${B}33`, border: `${B}44` },
  green: { base: G, bg: `${G}22`, bgHover: `${G}33`, border: `${G}44` },
  red:   { base: R, bg: `${R}22`, bgHover: `${R}33`, border: `${R}44` },
  amber: { base: A, bg: `${A}22`, bgHover: `${A}33`, border: `${A}44` },
  gray:  { base: '#64748b', bg: 'rgba(255,255,255,0.05)', bgHover: 'rgba(255,255,255,0.09)', border: BD },
}

const positionStyles: Record<string, React.CSSProperties> = {
  toast: {
    position: 'fixed',
    bottom: 100,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 200,
  },
  widget: {
    padding: '8px 12px',
    borderTop: `1px solid ${BD}`,
  },
  floating: {
    position: 'fixed',
    top: 80,
    right: 24,
    zIndex: 200,
  },
}

export const CanvasCTA: React.FC<CanvasCTAProps> = ({ ctas, onAction, position = 'toast', visible }) => {
  const [pressedId, setPressedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [appeared, setAppeared] = useState<Set<string>>(new Set())
  const timerRef = useRef<ReturnType<typeof setTimeout>[]>([])

  // Staggered entrance
  useEffect(() => {
    // Clear previous timers
    timerRef.current.forEach(clearTimeout)
    timerRef.current = []

    if (!visible) {
      setAppeared(new Set())
      return
    }

    const displayed = ctas.slice(0, 4)
    displayed.forEach((cta, i) => {
      const t = setTimeout(() => {
        setAppeared(prev => new Set([...prev, cta.id]))
      }, i * 50)
      timerRef.current.push(t)
    })

    return () => { timerRef.current.forEach(clearTimeout) }
  }, [visible, ctas])

  if (!visible) return null

  const displayed = ctas.slice(0, 4)

  return (
    <div style={{
      display: 'flex',
      gap: 8,
      flexWrap: 'wrap',
      justifyContent: position === 'toast' ? 'center' : 'flex-start',
      ...positionStyles[position],
    }}>
      {displayed.map((cta) => {
        const c = colorMap[cta.color]
        const isHovered = hoveredId === cta.id && !cta.disabled
        const isPressed = pressedId === cta.id && !cta.disabled
        const hasAppeared = appeared.has(cta.id)

        return (
          <button
            key={cta.id}
            onMouseEnter={() => setHoveredId(cta.id)}
            onMouseLeave={() => { setHoveredId(null); setPressedId(null) }}
            onMouseDown={() => !cta.disabled && setPressedId(cta.id)}
            onMouseUp={() => setPressedId(null)}
            onClick={() => !cta.disabled && onAction(cta.action, cta.data)}
            style={{
              background: isHovered ? c.bgHover : c.bg,
              border: `1px solid ${c.border}`,
              color: c.base,
              fontSize: 12,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              borderRadius: 8,
              padding: '10px 18px',
              cursor: cta.disabled ? 'not-allowed' : 'pointer',
              opacity: cta.disabled ? 0.3 : (hasAppeared ? 1 : 0),
              transform: [
                hasAppeared ? 'translateY(0)' : 'translateY(10px)',
                isHovered ? 'translateY(-1px)' : '',
                isPressed ? 'scale(0.95)' : '',
              ].filter(Boolean).join(' '),
              transition: 'all 200ms ease',
              outline: 'none',
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
            }}
          >
            {cta.icon && <span style={{ marginRight: 6 }}>{cta.icon}</span>}
            {cta.text}
          </button>
        )
      })}
    </div>
  )
}

export default CanvasCTA
