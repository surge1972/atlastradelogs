import { Link, useLocation } from 'react-router-dom'
import type { CSSProperties } from 'react'

const B = '#1a8fff'

const nav: CSSProperties = {
  position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  padding: '0 40px', height: 64,
  background: 'rgba(10, 14, 19, 0.85)', backdropFilter: 'blur(20px)',
  borderBottom: '1px solid rgba(255,255,255,0.04)',
}

export default function Navbar() {
  const loc = useLocation()
  const lnk = (active: boolean): CSSProperties => ({
    fontSize: 16, color: active ? '#fff' : 'rgba(255,255,255,0.4)', fontWeight: 400,
    letterSpacing: '1.5px', textTransform: 'uppercase', transition: 'color .2s',
  })
  return (
    <nav style={nav}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <img src="/surge-logo.png" alt="Surge" style={{ height: 28, borderRadius: 6 }} />
        <span style={{ fontSize: 17, fontWeight: 600, color: '#fff', letterSpacing: '3px', textTransform: 'uppercase' }}>
          SURGE
        </span>
      </Link>
      <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
        <Link to="/" style={lnk(loc.pathname === '/')}>Home</Link>
        <Link to="/pricing" style={lnk(loc.pathname === '/pricing')}>Pricing</Link>
        <a href="https://surgechain.io/about/whitepaper" target="_blank" rel="noopener" style={lnk(false)}>Whitepaper</a>
        <button style={{
          padding: '8px 24px', borderRadius: 8,
          border: `1px solid ${B}50`, background: `${B}15`,
          color: '#fff', fontSize: 15, fontWeight: 500,
          letterSpacing: '1.5px', textTransform: 'uppercase',
          transition: 'background .2s',
        }}
          onMouseEnter={e => e.currentTarget.style.background = `${B}25`}
          onMouseLeave={e => e.currentTarget.style.background = `${B}15`}
        >
          Enter Portal
        </button>
      </div>
    </nav>
  )
}
