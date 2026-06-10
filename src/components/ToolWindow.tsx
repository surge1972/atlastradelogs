import React, { useState, useRef, useCallback, useEffect } from 'react'

const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538'

const sizeMap = {
  small:  { width: 400, height: 350 },
  medium: { width: 600, height: 500 },
  large:  { width: 900, height: 650 },
}

const categoryColor: Record<string, string> = {
  trading: B,
  account: G,
  atlas: A,
}

function getHeaderAccent(name: string): string {
  const n = name.toLowerCase()
  if (['perps', 'spot', 'trade', 'order', 'chart', 'position'].some(k => n.includes(k))) return categoryColor.trading
  if (['account', 'wallet', 'balance', 'deposit', 'withdraw', 'profile', 'settings'].some(k => n.includes(k))) return categoryColor.account
  if (['atlas', 'brain', 'intel', 'signal', 'builder', 'strategy'].some(k => n.includes(k))) return categoryColor.atlas
  return B
}

export interface ToolWindowProps {
  tool: {
    name: string
    url: string
    icon: string
    size: 'small' | 'medium' | 'large'
  }
  position: { x: number; y: number }
  onClose: () => void
  onMinimize: () => void
}

export const ToolWindow: React.FC<ToolWindowProps> = ({ tool, position, onClose, onMinimize }) => {
  const [pos, setPos] = useState(position)
  const [isDragging, setIsDragging] = useState(false)
  const [isSpawning, setIsSpawning] = useState(true)
  const dragOffset = useRef({ x: 0, y: 0 })

  const dim = sizeMap[tool.size]
  const accent = getHeaderAccent(tool.name)

  useEffect(() => {
    const t = setTimeout(() => setIsSpawning(false), 650)
    return () => clearTimeout(t)
  }, [])

  const startDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }
    setIsDragging(true)
  }, [pos])

  useEffect(() => {
    if (!isDragging) return

    const onMove = (e: MouseEvent) => {
      setPos({
        x: e.clientX - dragOffset.current.x,
        y: e.clientY - dragOffset.current.y,
      })
    }
    const onUp = () => setIsDragging(false)

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [isDragging])

  return (
    <>
      <style>{`
        @keyframes toolWindowGrow {
          0% {
            transform: scale(0);
            opacity: 0;
            border-radius: 50%;
            max-height: 0;
          }
          30% {
            transform: scale(0.3);
            opacity: 0.3;
            border-radius: 40%;
            max-height: 40px;
          }
          60% {
            transform: scale(0.7);
            opacity: 0.7;
            border-radius: 20%;
            max-height: 150px;
          }
          80% {
            transform: scale(0.95);
            opacity: 0.95;
            border-radius: 12px;
            max-height: 400px;
          }
          100% {
            transform: scale(1);
            opacity: 1;
            border-radius: 10px;
            max-height: ${dim.height}px;
          }
        }
      `}</style>
      <div
        style={{
          position: 'fixed',
          left: pos.x,
          top: pos.y,
          width: dim.width,
          height: dim.height,
          background: CD,
          border: `1px solid ${isDragging ? B : BD}`,
          borderRadius: isSpawning ? undefined : 10,
          overflow: 'hidden',
          boxShadow: isDragging
            ? `0 8px 32px rgba(26,143,255,0.25), 0 4px 20px rgba(0,0,0,0.5)`
            : '0 4px 20px rgba(0,0,0,0.5)',
          zIndex: isDragging ? 300 : 200,
          transition: isDragging ? 'none' : (isSpawning ? 'none' : 'box-shadow 0.3s ease, border-color 0.3s ease'),
          animation: isSpawning ? 'toolWindowGrow 600ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards' : undefined,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          onMouseDown={startDrag}
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '8px 12px',
            borderBottom: `1px solid ${BD}`,
            cursor: isDragging ? 'grabbing' : 'grab',
            background: `linear-gradient(90deg, ${accent}11 0%, transparent 100%)`,
            userSelect: 'none',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 16, marginRight: 8 }}>{tool.icon}</span>
          <span style={{
            fontSize: 13,
            fontWeight: 600,
            color: '#e2e8f0',
            flex: 1,
            letterSpacing: '0.3px',
          }}>
            {tool.name}
          </span>

          {/* Minimize */}
          <button
            onClick={(e) => { e.stopPropagation(); onMinimize() }}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: `1px solid ${BD}`,
              borderRadius: 4,
              width: 24,
              height: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#64748b',
              fontSize: 14,
              marginRight: 6,
              padding: 0,
              lineHeight: 1,
            }}
            onMouseEnter={e => { (e.target as HTMLElement).style.color = '#e2e8f0' }}
            onMouseLeave={e => { (e.target as HTMLElement).style.color = '#64748b' }}
          >
            &#x2013;
          </button>

          {/* Close */}
          <button
            onClick={(e) => { e.stopPropagation(); onClose() }}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: `1px solid ${BD}`,
              borderRadius: 4,
              width: 24,
              height: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#64748b',
              fontSize: 14,
              padding: 0,
              lineHeight: 1,
            }}
            onMouseEnter={e => { (e.target as HTMLElement).style.color = R }}
            onMouseLeave={e => { (e.target as HTMLElement).style.color = '#64748b' }}
          >
            &#x2715;
          </button>
        </div>

        {/* Content — iframe */}
        <div style={{ flex: 1, position: 'relative' }}>
          <iframe
            src={tool.url}
            title={tool.name}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              background: BG,
            }}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
          {/* Drag overlay — prevents iframe from capturing mouse during drag */}
          {isDragging && (
            <div style={{
              position: 'absolute',
              inset: 0,
              zIndex: 1,
              cursor: 'grabbing',
            }} />
          )}
        </div>
      </div>
    </>
  )
}

export default ToolWindow
