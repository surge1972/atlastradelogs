import { useNavigate } from 'react-router-dom'

const B = '#1a8fff'

export default function CinematicButton({ to, label }: { to: string; label: string }) {
  const nav = useNavigate()
  return (
    <button
      onClick={() => nav(to)}
      style={{
        padding: '14px 52px', borderRadius: 6,
        border: `1px solid ${B}40`,
        background: `linear-gradient(135deg, ${B}12, transparent)`,
        color: 'rgba(255,255,255,0.75)', fontSize: 14, fontWeight: 400,
        boxShadow: `0 0 30px ${B}10, inset 0 0 20px ${B}05`,
        backdropFilter: 'blur(8px)',
        transition: 'all .3s ease',
        letterSpacing: '4px', textTransform: 'uppercase',
        cursor: 'pointer', position: 'relative', overflow: 'hidden',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = `0 0 50px ${B}20, inset 0 0 30px ${B}10`
        e.currentTarget.style.borderColor = `${B}70`
        e.currentTarget.style.color = '#fff'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = `0 0 30px ${B}10, inset 0 0 20px ${B}05`
        e.currentTarget.style.borderColor = `${B}40`
        e.currentTarget.style.color = 'rgba(255,255,255,0.75)'
      }}
    >
      {label}
    </button>
  )
}
