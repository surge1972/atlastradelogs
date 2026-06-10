import type { CSSProperties } from 'react'

const wrap: CSSProperties = {
  borderTop: '1px solid rgba(255,255,255,0.04)',
  padding: '40px 40px 30px',
  background: '#060810',
}

export default function Footer() {
  return (
    <footer style={wrap}>
      <div style={{
        maxWidth: 1100, margin: '0 auto',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.15)', letterSpacing: '0.5px' }}>
          &copy; 2026 Surge Labs Ltd. All rights reserved.
        </span>
        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.15)', letterSpacing: '0.5px' }}>
          Non-custodial. Your keys. Your funds. Always.
        </span>
      </div>
    </footer>
  )
}
