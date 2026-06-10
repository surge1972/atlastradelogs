import { useEffect, useState } from 'react'

const B = '#1a8fff'

interface Props {
  apps: Array<{ id: string; label: string; pinned?: boolean }>
  openWindows: Array<{ id: string; appId: string; minimized: boolean }>
  notifications: Array<{ id: string; read: boolean }>
  onAppClick: (appId: string) => void
  onNotificationClick: () => void
  aiStatus: string
  theme: string
}

const ICONS: Record<string, string> = {
  ai: 'M14 4a10 10 0 100 20 10 10 0 000-20z M14 11a3 3 0 110 6 3 3 0 010-6z',
  markets: 'M4 22l5-7 4 4 5-9 5 6',
  spot: 'M4 4h20v20H4z M12 16V12 M16 16V8 M20 16V14',
  perps: 'M4 4h20v20H4z M8 18V12 M12 18V8 M16 18V14 M20 18V10',
  portfolio: 'M14 4a10 10 0 100 20 10 10 0 000-20z M14 4v10h10',
  strategies: 'M4 4h8v8H4z M16 4h8v8h-8z M4 16h8v8H4z M16 16h8v8h-8z',
  copy: 'M10 4a6 6 0 100 12 6 6 0 000-12z M18 12a6 6 0 100 12 6 6 0 000-12z',
  surgegpt: 'M4 5h20v16H4z M9 13h10 M9 17h6',
  sandbox: 'M4 8h20v14H4z M8 8V5h12v3',
  training: 'M14 4l8 4v8l-8 4-8-4V8l8-4z',
  bots: 'M6 9h16v14H6z M14 4v5 M9 4h10',
  scanner: 'M12 4a8 8 0 100 16 8 8 0 000-16z M18 18l6 6',
  intel: 'M14 4l8 4v8l-8 4-8-4V8l8-4z',
  journal: 'M6 3h16v22H6z M10 8h8 M10 12h8',
  intelligence: 'M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5',
  wallet: 'M4 6h18a2 2 0 012 2v10a2 2 0 01-2 2H4z M2 10h22',
  settings: 'M14 10a4 4 0 100 8 4 4 0 000-8z M14 3v4 M14 21v4 M3 14h4 M21 14h4',
}

export default function Taskbar({ apps, openWindows, onAppClick, notifications, onNotificationClick, aiStatus }: Props) {
  const [time, setTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
  const unread = notifications.filter(n => !n.read).length

  useEffect(() => {
    const i = setInterval(() => setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })), 60000)
    return () => clearInterval(i)
  }, [])

  const isOpen = (appId: string) => openWindows.some(w => w.appId === appId)

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: isMobile ? 56 : 52, padding: '0 8px',
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(24px)',
      borderTop: '1px solid rgba(255,255,255,0.04)',
    }}>
      {/* Center — app dock — scrollable on mobile */}
      <div style={{
        display: 'flex', gap: isMobile ? 1 : 3,
        background: 'rgba(255,255,255,0.03)', borderRadius: 14,
        padding: isMobile ? '4px 4px' : '4px 8px',
        overflowX: 'auto', maxWidth: isMobile ? 'calc(100vw - 16px)' : 'none',
        scrollbarWidth: 'none',
        WebkitOverflowScrolling: 'touch',
      }}>
        {apps.filter(a => a.pinned).map(app => {
          const open = isOpen(app.id)
          const iconPath = ICONS[app.id] || 'M4 4h20v20H4z'
          return (
            <button
              key={app.id}
              onClick={() => onAppClick(app.id)}
              title={app.label}
              style={{
                width: isMobile ? 36 : 40, height: isMobile ? 36 : 40, borderRadius: 10,
                background: open ? `${B}20` : 'transparent',
                border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'all .15s', position: 'relative',
                flexShrink: 0,
              }}
              onMouseEnter={e => { if (!isMobile) { e.currentTarget.style.background = open ? `${B}20` : 'rgba(255,255,255,0.08)'; e.currentTarget.style.transform = 'translateY(-3px) scale(1.1)' } }}
              onMouseLeave={e => { if (!isMobile) { e.currentTarget.style.background = open ? `${B}20` : 'transparent'; e.currentTarget.style.transform = 'translateY(0) scale(1)' } }}
            >
              <svg width={isMobile ? "18" : "20"} height={isMobile ? "18" : "20"} viewBox="0 0 28 28" fill="none" stroke={B} strokeWidth="1.3" opacity={0.7}>
                <path d={iconPath} />
              </svg>
              {open && <div style={{ position: 'absolute', bottom: 2, width: 4, height: 4, borderRadius: '50%', background: B }} />}
            </button>
          )
        })}
      </div>

      {/* Right — status (hidden on mobile to save space) */}
      {!isMobile && (
        <div style={{ position: 'absolute', right: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div onClick={onNotificationClick} style={{ position: 'relative', cursor: 'pointer' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5">
              <path d="M8 1.5a4 4 0 014 4v3l1.5 2H2.5L4 8.5v-3a4 4 0 014-4zM6 13h4" />
            </svg>
            {unread > 0 && <div style={{ position: 'absolute', top: -4, right: -4, width: 14, height: 14, borderRadius: '50%', background: '#ef4444', fontSize: 8, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{unread}</div>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: aiStatus === 'online' ? '#22c55e' : '#eab308' }} />
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>Atlas</span>
          </div>
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', fontFamily: 'monospace' }}>{time}</span>
        </div>
      )}
    </div>
  )
}
