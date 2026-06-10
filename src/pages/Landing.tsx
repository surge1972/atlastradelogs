import { useNavigate } from 'react-router-dom'

const B = '#1a8fff'

export default function Landing() {
  const nav = useNavigate()

  return (
    <div style={{
      position: 'relative', overflow: 'hidden', height: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end',
      background: '#000',
    }}>
      <video
        autoPlay
        muted
        playsInline
        style={{
          position: 'absolute', inset: 0, width: '100%', height: '100%',
          objectFit: 'cover', zIndex: 0,
        }}
      >
        <source src="/images/hero-video.mp4" type="video/mp4" />
      </video>

      <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', marginBottom: '12vh' }}>
        <button
          onClick={() => nav('/portal')}
          style={{
            padding: '14px 48px', borderRadius: 8,
            border: `1px solid ${B}50`,
            background: `linear-gradient(135deg, ${B}18, ${B}08)`,
            color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: 400,
            boxShadow: `0 0 40px ${B}15`,
            backdropFilter: 'blur(10px)',
            transition: 'transform .2s, box-shadow .2s',
            letterSpacing: '3px', textTransform: 'uppercase',
            animation: 'fadeInUp 1s ease 2s both',
            cursor: 'pointer',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 0 60px ${B}25` }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = `0 0 40px ${B}15` }}
        >
          Enter the Portal
        </button>
      </div>
    </div>
  )
}
