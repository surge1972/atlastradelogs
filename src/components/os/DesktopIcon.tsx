import React, { useState, useRef, useEffect } from 'react'

const B = '#1a8fff'

const ICONS: Record<string, React.ReactNode> = {
  ai: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="12" stroke={B} strokeWidth="1.2"/><circle cx="18" cy="18" r="4" fill={B} opacity=".6"/><path d="M18 6v5M18 25v5M6 18h5M25 18h5" stroke={B} strokeWidth="1.2"/><circle cx="18" cy="18" r="8" stroke={B} strokeWidth=".5" opacity=".3"/></svg>,
  markets: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M6 28l6-9 5 5 6-12 7 8" stroke={B} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 28l6-9 5 5 6-12 7 8" stroke={B} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity=".1"/></svg>,
  spot: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="5" y="5" width="26" height="26" rx="4" stroke={B} strokeWidth="1.2"/><path d="M12 22V16M16 22V12M20 22V18M24 22V14" stroke={B} strokeWidth="2.5" strokeLinecap="round" opacity=".7"/><line x1="5" y1="26" x2="31" y2="26" stroke={B} strokeWidth=".5" opacity=".3"/></svg>,
  perps: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="5" y="5" width="26" height="26" rx="4" stroke="#f7931a" strokeWidth="1.2"/><path d="M10 26l4-6 4 3 4-8 4 5 4-4" stroke="#f7931a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M10 26l4-6 4 3 4-8 4 5 4-4" stroke="#f7931a" strokeWidth="4" strokeLinecap="round" opacity=".1"/><circle cx="26" cy="16" r="2" fill="#f7931a" opacity=".5"/></svg>,
  portfolio: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="12" stroke={B} strokeWidth="1.2"/><path d="M18 6A12 12 0 0118 30" fill={B} opacity=".1"/><path d="M18 6v12h12" stroke={B} strokeWidth="1.2"/><path d="M18 18L8 26" stroke={B} strokeWidth="1" opacity=".3"/></svg>,
  strategies: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="5" y="5" width="11" height="11" rx="3" stroke={B} strokeWidth="1.2"/><rect x="20" y="5" width="11" height="11" rx="3" stroke={B} strokeWidth="1.2"/><rect x="5" y="20" width="11" height="11" rx="3" stroke={B} strokeWidth="1.2"/><rect x="20" y="20" width="11" height="11" rx="3" stroke={B} strokeWidth="1.2"/><circle cx="10.5" cy="10.5" r="2" fill={B} opacity=".3"/><circle cx="25.5" cy="10.5" r="2" fill={B} opacity=".3"/><circle cx="10.5" cy="25.5" r="2" fill={B} opacity=".3"/><circle cx="25.5" cy="25.5" r="2" fill={B} opacity=".3"/></svg>,
  copy: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><circle cx="14" cy="14" r="8" stroke={B} strokeWidth="1.2"/><circle cx="22" cy="22" r="8" stroke={B} strokeWidth="1.2"/><path d="M19 11a8 8 0 016 11" stroke={B} strokeWidth=".5" opacity=".3"/></svg>,
  surgegpt: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="5" y="7" width="26" height="20" rx="4" stroke={B} strokeWidth="1.2"/><path d="M12 16h12M12 21h8" stroke={B} strokeWidth="1.5" strokeLinecap="round" opacity=".5"/><circle cx="18" cy="12" r="2" fill={B} opacity=".5"/></svg>,
  sandbox: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="5" y="10" width="26" height="20" rx="3" stroke={B} strokeWidth="1.2"/><path d="M10 10V7h16v3" stroke={B} strokeWidth="1.2"/><path d="M12 18h12M12 22h8" stroke={B} strokeWidth="1.5" strokeLinecap="round" opacity=".5"/><circle cx="27" cy="14" r="3" fill="#22c55e" opacity=".5"/><path d="M26 14l1 1 2-2" stroke="#fff" strokeWidth="1" strokeLinecap="round"/></svg>,
  bots: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="8" y="12" width="20" height="16" rx="4" stroke={B} strokeWidth="1.2"/><circle cx="14" cy="20" r="2.5" fill={B} opacity=".4"/><circle cx="22" cy="20" r="2.5" fill={B} opacity=".4"/><path d="M18 6v6M12 6h12" stroke={B} strokeWidth="1.2" strokeLinecap="round"/><path d="M15 26h6" stroke={B} strokeWidth="1" opacity=".3"/></svg>,
  scanner: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><circle cx="16" cy="16" r="10" stroke={B} strokeWidth="1.2"/><path d="M24 24l7 7" stroke={B} strokeWidth="2" strokeLinecap="round"/><circle cx="16" cy="16" r="5" stroke={B} strokeWidth=".5" opacity=".2"/><circle cx="16" cy="16" r="2" fill={B} opacity=".2"/></svg>,
  intel: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M18 5l11 6v14l-11 6-11-6V11l11-6z" stroke={B} strokeWidth="1.2"/><path d="M18 17v14M7 11l11 6 11-6" stroke={B} strokeWidth="1" opacity=".4"/><circle cx="18" cy="17" r="3" fill={B} opacity=".2"/></svg>,
  journal: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="8" y="4" width="20" height="28" rx="3" stroke={B} strokeWidth="1.2"/><path d="M13 11h10M13 16h10M13 21h7" stroke={B} strokeWidth="1.2" strokeLinecap="round" opacity=".4"/><path d="M8 8h3" stroke={B} strokeWidth="2" opacity=".3"/></svg>,
  training: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M18 5l11 6v14l-11 6-11-6V11l11-6z" stroke={B} strokeWidth="1.2"/><path d="M18 17v14M7 11l11 6 11-6" stroke={B} strokeWidth="1" opacity=".4"/><circle cx="18" cy="17" r="4" fill={B} opacity=".3"/><circle cx="18" cy="17" r="2" fill={B} opacity=".6"/></svg>,
  wallet: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="8" width="28" height="20" rx="3" stroke={B} strokeWidth="1.2"/><path d="M4 14h28" stroke={B} strokeWidth="1" opacity=".3"/><circle cx="26" cy="20" r="2.5" fill={B} opacity=".5"/><path d="M4 12V10a2 2 0 012-2h24a2 2 0 012 2v2" stroke={B} strokeWidth="1" opacity=".3"/></svg>,
  settings: <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="5" stroke={B} strokeWidth="1.2"/><circle cx="18" cy="18" r="2" fill={B} opacity=".3"/><path d="M18 4v5M18 27v5M4 18h5M27 18h5M7.6 7.6l3.5 3.5M24.9 24.9l3.5 3.5M7.6 28.4l3.5-3.5M24.9 11.1l3.5-3.5" stroke={B} strokeWidth="1.2" strokeLinecap="round"/></svg>,
}

interface Props {
  id: string
  label: string
  x: number
  y: number
  selected: boolean
  renaming: boolean
  onSelect: () => void
  onOpen: () => void
  onDragStart: (e: React.MouseEvent) => void
  onContextMenu: (e: React.MouseEvent) => void
  onRename: (newLabel: string) => void
  onStartRename: () => void
}

const DesktopIcon: React.FC<Props> = ({
  id, label, x, y, selected, renaming,
  onSelect, onOpen, onDragStart, onContextMenu, onRename, onStartRename,
}) => {
  const [editValue, setEditValue] = useState(label)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (renaming) {
      setEditValue(label)
      setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select() }, 50)
    }
  }, [renaming, label])

  const commitRename = () => {
    const trimmed = editValue.trim()
    onRename(trimmed && trimmed !== label ? trimmed : label)
  }

  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clickCount = useRef(0)

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    clickCount.current++
    if (clickCount.current === 1) {
      clickTimer.current = setTimeout(() => { if (clickCount.current === 1) onSelect(); clickCount.current = 0 }, 300)
    } else if (clickCount.current === 2) {
      if (clickTimer.current) clearTimeout(clickTimer.current)
      clickCount.current = 0
      onOpen()
    }
  }

  const handleLabelClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (selected && !renaming) setTimeout(() => onStartRename(), 400)
  }

  const icon = ICONS[id] || <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="6" y="6" width="24" height="24" rx="4" stroke={B} strokeWidth="1.2"/><circle cx="18" cy="18" r="4" fill={B} opacity=".3"/></svg>

  return (
    <div
      data-icon-id={id}
      style={{
        position: 'absolute', left: x, top: y, width: 76,
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
        padding: 8, borderRadius: 8, cursor: 'default', userSelect: 'none',
        background: selected ? 'rgba(255,255,255,0.08)' : 'transparent',
        border: selected ? '1px solid rgba(255,255,255,0.12)' : '1px solid transparent',
      }}
      onClick={handleClick}
      onMouseDown={e => { if (e.button === 0 && !renaming) onDragStart(e) }}
      onContextMenu={e => { e.preventDefault(); e.stopPropagation(); onContextMenu(e) }}
      onMouseEnter={e => { if (!selected) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)' }}
      onMouseLeave={e => { if (!selected) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
    >
      {/* Icon — transparent SVG, no background box */}
      <div style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }}>
        {icon}
      </div>

      {/* Label */}
      {renaming ? (
        <input ref={inputRef} value={editValue} onChange={e => setEditValue(e.target.value)}
          onBlur={commitRename} onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') onRename(label) }}
          style={{ width: '100%', fontSize: 11, color: '#fff', background: 'rgba(26,143,255,0.15)', border: '1px solid rgba(26,143,255,0.4)', borderRadius: 3, padding: '2px 4px', textAlign: 'center', outline: 'none', fontFamily: 'inherit' }}
          onClick={e => e.stopPropagation()} onMouseDown={e => e.stopPropagation()} />
      ) : (
        <div onClick={handleLabelClick} style={{
          fontSize: 11, color: 'rgba(255,255,255,0.75)', textAlign: 'center', width: '100%',
          lineHeight: '14px', maxHeight: 28, overflow: 'hidden', textOverflow: 'ellipsis',
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          textShadow: '0 1px 4px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.5)',
          wordBreak: 'break-word', fontWeight: 500,
        }}>
          {label}
        </div>
      )}
    </div>
  )
}

export default DesktopIcon
