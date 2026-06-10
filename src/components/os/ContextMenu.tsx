import React, { useEffect, useRef, useState } from 'react'

const B = '#1a8fff'

interface SubmenuItem {
  label: string
  id: string
  active?: boolean
  preview?: string
}

interface MenuItem {
  label: string
  icon?: string
  shortcut?: string
  danger?: boolean
  divider?: boolean
  disabled?: boolean
  submenu?: SubmenuItem[]
  onClick?: () => void
}

interface Props {
  x: number
  y: number
  items: MenuItem[]
  onClose: () => void
}

const ContextMenu: React.FC<Props> = ({ x, y, items, onClose }) => {
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y })
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [submenuPos, setSubmenuPos] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const el = menuRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    let nx = x
    let ny = y
    if (x + rect.width > window.innerWidth) nx = window.innerWidth - rect.width - 4
    if (y + rect.height > window.innerHeight) ny = window.innerHeight - rect.height - 4
    if (nx < 0) nx = 4
    if (ny < 0) ny = 4
    setPos({ x: nx, y: ny })
  }, [x, y])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  const handleItemHover = (index: number, e: React.MouseEvent<HTMLDivElement>) => {
    setHoveredIndex(index)
    const item = items[index]
    if (item.submenu) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
      let sx = rect.right
      let sy = rect.top
      // Adjust if submenu would go off screen
      if (sx + 180 > window.innerWidth) sx = rect.left - 180
      if (sy + item.submenu.length * 32 > window.innerHeight) {
        sy = window.innerHeight - item.submenu.length * 32 - 4
      }
      setSubmenuPos({ x: sx, y: sy })
    }
  }

  return (
    <div
      ref={menuRef}
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        background: 'rgba(8,12,20,0.95)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 6,
        boxShadow: '0 8px 30px rgba(0,0,0,0.6)',
        padding: '4px 0',
        zIndex: 10000,
        minWidth: 180,
      }}
    >
      {items.map((item, i) => {
        if (item.divider) {
          return (
            <div
              key={i}
              style={{
                height: 1,
                background: 'rgba(255,255,255,0.04)',
                margin: '4px 0',
              }}
            />
          )
        }

        const isHovered = hoveredIndex === i && !item.disabled

        return (
          <div
            key={i}
            style={{
              padding: '8px 16px',
              fontSize: 12,
              color: item.danger ? '#ef4444' : 'rgba(255,255,255,0.5)',
              opacity: item.disabled ? 0.3 : 1,
              background: isHovered ? 'rgba(255,255,255,0.06)' : 'transparent',
              cursor: item.disabled ? 'default' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              position: 'relative',
              userSelect: 'none',
            }}
            onMouseEnter={(e) => handleItemHover(i, e)}
            onMouseLeave={() => { if (!item.submenu) setHoveredIndex(null) }}
            onClick={() => {
              if (item.disabled || item.submenu) return
              item.onClick?.()
              onClose()
            }}
          >
            {item.icon && (
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d={item.icon} />
              </svg>
            )}
            <span style={{ flex: 1 }}>{item.label}</span>
            {item.shortcut && (
              <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', marginLeft: 16 }}>
                {item.shortcut}
              </span>
            )}
            {item.submenu && (
              <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)', marginLeft: 8 }}>▸</span>
            )}

            {/* Submenu */}
            {item.submenu && isHovered && submenuPos && (
              <div
                style={{
                  position: 'fixed',
                  left: submenuPos.x,
                  top: submenuPos.y,
                  background: 'rgba(8,12,20,0.95)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 6,
                  boxShadow: '0 8px 30px rgba(0,0,0,0.6)',
                  padding: '4px 0',
                  minWidth: 160,
                  zIndex: 10001,
                }}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {item.submenu.map((sub) => (
                  <div
                    key={sub.id}
                    style={{
                      padding: '8px 16px',
                      fontSize: 12,
                      color: 'rgba(255,255,255,0.5)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      userSelect: 'none',
                    }}
                    onMouseEnter={(e) => {
                      ;(e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'
                    }}
                    onMouseLeave={(e) => {
                      ;(e.currentTarget as HTMLElement).style.background = 'transparent'
                    }}
                    onClick={() => onClose()}
                  >
                    {sub.preview && (
                      <div
                        style={{
                          width: 24,
                          height: 16,
                          background: sub.preview,
                          borderRadius: 3,
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <span style={{ flex: 1 }}>{sub.label}</span>
                    {sub.active && (
                      <span style={{ color: B, fontSize: 12 }}>✓</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default ContextMenu
