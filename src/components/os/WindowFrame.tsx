import React, { useRef, useEffect, useState, useCallback } from 'react'

// const B = '#1a8fff'

interface Props {
  id: string
  appId: string
  title: string
  x: number
  y: number
  w: number
  h: number
  zIndex: number
  minimized: boolean
  maximized: boolean
  onClose: () => void
  onMinimize: () => void
  onMaximize: () => void
  onFocus: () => void
  onMove: (x: number, y: number) => void
  onResize: (w: number, h: number) => void
  children: React.ReactNode
}

type Edge = 'top' | 'right' | 'bottom' | 'left' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | null

const MIN_W = 300
const MIN_H = 200
const EDGE_SIZE = 8
const TASKBAR_H = 48

const fadeInKeyframes = `
@keyframes wf-fadeIn {
  from { opacity: 0; transform: scale(0.97); }
  to { opacity: 1; transform: scale(1); }
}
`

function WindowFrame(props: Props) {
  const {
    title, x, y, w, h, zIndex, minimized, maximized,
    onClose, onMinimize, onMaximize, onFocus, onMove, onResize, children,
  } = props

  const frameRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)
  const resizeRef = useRef<{ startX: number; startY: number; origX: number; origY: number; origW: number; origH: number; edge: Edge } | null>(null)
  const [closeHover, setCloseHover] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isDraggingOrResizing, setIsDraggingOrResizing] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  // --- Drag ---
  const onTitleMouseDown = useCallback((e: React.MouseEvent) => {
    if (maximized) return
    e.preventDefault()
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: x, origY: y }
    setIsDraggingOrResizing(true)

    const onMouseMove = (ev: MouseEvent) => {
      if (!dragRef.current) return
      const dx = ev.clientX - dragRef.current.startX
      const dy = ev.clientY - dragRef.current.startY
      let newX = dragRef.current.origX + dx
      let newY = dragRef.current.origY + dy
      // Clamp so at least 100px of window stays visible
      newX = Math.max(-w + 100, Math.min(window.innerWidth - 100, newX))
      newY = Math.max(0, Math.min(window.innerHeight - 100, newY))
      onMove(newX, newY)
    }
    const onMouseUp = () => {
      dragRef.current = null
      setIsDraggingOrResizing(false)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }, [maximized, x, y, w, onMove])

  // --- Resize ---
  const getEdge = useCallback((e: React.MouseEvent<HTMLDivElement>): Edge => {
    if (maximized) return null
    const rect = frameRef.current?.getBoundingClientRect()
    if (!rect) return null
    const ex = e.clientX - rect.left
    const ey = e.clientY - rect.top
    const isTop = ey < EDGE_SIZE
    const isBottom = ey > rect.height - EDGE_SIZE
    const isLeft = ex < EDGE_SIZE
    const isRight = ex > rect.width - EDGE_SIZE

    if (isTop && isLeft) return 'top-left'
    if (isTop && isRight) return 'top-right'
    if (isBottom && isLeft) return 'bottom-left'
    if (isBottom && isRight) return 'bottom-right'
    if (isTop) return 'top'
    if (isBottom) return 'bottom'
    if (isLeft) return 'left'
    if (isRight) return 'right'
    return null
  }, [maximized])

  const cursorForEdge = (edge: Edge): string => {
    switch (edge) {
      case 'top': case 'bottom': return 'ns-resize'
      case 'left': case 'right': return 'ew-resize'
      case 'top-left': case 'bottom-right': return 'nwse-resize'
      case 'top-right': case 'bottom-left': return 'nesw-resize'
      default: return 'default'
    }
  }

  const onFrameMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current || resizeRef.current) return
    const edge = getEdge(e)
    if (frameRef.current) {
      frameRef.current.style.cursor = cursorForEdge(edge)
    }
  }, [getEdge])

  const onFrameMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    onFocus()
    const edge = getEdge(e)
    if (!edge) return
    e.preventDefault()
    resizeRef.current = {
      startX: e.clientX, startY: e.clientY,
      origX: x, origY: y, origW: w, origH: h, edge,
    }
    setIsDraggingOrResizing(true)

    const onMouseMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return
      const r = resizeRef.current
      const dx = ev.clientX - r.startX
      const dy = ev.clientY - r.startY

      let newX = r.origX
      let newY = r.origY
      let newW = r.origW
      let newH = r.origH

      if (r.edge!.includes('right')) {
        newW = Math.max(MIN_W, r.origW + dx)
      }
      if (r.edge!.includes('bottom')) {
        newH = Math.max(MIN_H, r.origH + dy)
      }
      if (r.edge!.includes('left')) {
        const maxDx = r.origW - MIN_W
        const clampedDx = Math.min(dx, maxDx)
        newW = r.origW - clampedDx
        newX = r.origX + clampedDx
      }
      if (r.edge === 'top' || r.edge === 'top-left' || r.edge === 'top-right') {
        const maxDy = r.origH - MIN_H
        const clampedDy = Math.min(dy, maxDy)
        newH = r.origH - clampedDy
        newY = r.origY + clampedDy
      }

      if (newX !== r.origX || newY !== r.origY) {
        onMove(newX, newY)
      }
      onResize(newW, newH)
    }

    const onMouseUp = () => {
      resizeRef.current = null
      setIsDraggingOrResizing(false)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }, [getEdge, onFocus, x, y, w, h, onMove, onResize])

  if (minimized) return null

  const isMax = maximized
  const frameStyle: React.CSSProperties = {
    position: isMax ? 'fixed' : 'absolute',
    left: isMax ? 0 : x,
    top: isMax ? 0 : y,
    width: isMax ? '100vw' : w,
    height: isMax ? `calc(100vh - ${TASKBAR_H}px)` : h,
    zIndex,
    background: 'rgba(8,12,20,0.95)',
    border: isMax ? 'none' : '1px solid rgba(255,255,255,0.08)',
    borderRadius: isMax ? 0 : 6,
    boxShadow: isMax ? 'none' : '0 8px 32px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.3)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    animation: mounted ? 'wf-fadeIn 0.15s ease-out' : undefined,
    userSelect: 'none',
  }

  const titleBarStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    minHeight: 44,
    padding: '0 0 0 14px',
    background: '#1a1f2e',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
    cursor: maximized ? 'default' : 'grab',
    position: 'relative',
    zIndex: 10,
    flexShrink: 0,
  }

  const titleTextStyle: React.CSSProperties = {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 400,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    pointerEvents: 'none',
  }

  const btnGroupStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    height: '100%',
  }

  const btnBase: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: '100%',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    padding: 0,
    position: 'relative',
    zIndex: 20,
  }

  const contentStyle: React.CSSProperties = {
    flex: 1,
    overflow: 'auto',
    position: 'relative',
  }

  return (
    <>
      <style>{fadeInKeyframes}</style>
      <div
        ref={frameRef}
        style={frameStyle}
        onMouseDown={onFrameMouseDown}
        onMouseMove={onFrameMouseMove}
      >
        {/* Title bar */}
        <div style={titleBarStyle} onMouseDown={onTitleMouseDown} onDoubleClick={onMaximize}>
          <span style={titleTextStyle}>{title}</span>
          <div style={btnGroupStyle}>
            {/* Minimize */}
            <button
              style={btnBase}
              onClick={(e) => { e.stopPropagation(); onMinimize() }}
              onMouseEnter={(e) => { (e.currentTarget.style.background = 'rgba(255,255,255,0.15)') }}
              onMouseLeave={(e) => { (e.currentTarget.style.background = 'transparent') }}
              aria-label="Minimize"
            >
              <svg width="14" height="2" viewBox="0 0 14 2">
                <rect width="14" height="2" rx="1" fill="#ffffff" />
              </svg>
            </button>
            {/* Maximize */}
            <button
              style={btnBase}
              onClick={(e) => { e.stopPropagation(); onMaximize() }}
              onMouseEnter={(e) => { (e.currentTarget.style.background = 'rgba(255,255,255,0.15)') }}
              onMouseLeave={(e) => { (e.currentTarget.style.background = 'transparent') }}
              aria-label="Maximize"
            >
              <svg width="14" height="14" viewBox="0 0 14 14">
                <rect x="1" y="1" width="12" height="12" fill="none" stroke="#ffffff" strokeWidth="1.5" rx="1" />
              </svg>
            </button>
            {/* Close */}
            <button
              style={{
                ...btnBase,
                borderRadius: isMax ? 0 : '0 6px 0 0',
                background: closeHover ? '#c42b1c' : 'transparent',
              }}
              onClick={(e) => { e.stopPropagation(); onClose() }}
              onMouseEnter={() => setCloseHover(true)}
              onMouseLeave={() => setCloseHover(false)}
              aria-label="Close"
            >
              <svg width="14" height="14" viewBox="0 0 14 14">
                <line x1="1" y1="1" x2="13" y2="13" stroke="#ffffff" strokeWidth="1.8" />
                <line x1="13" y1="1" x2="1" y2="13" stroke="#ffffff" strokeWidth="1.8" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={contentStyle}>
          {children}
          {/* Transparent overlay to prevent iframes from stealing mouse events during drag/resize */}
          {isDraggingOrResizing && (
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              cursor: 'inherit',
            }} />
          )}
        </div>
      </div>
    </>
  )
}

export default WindowFrame
