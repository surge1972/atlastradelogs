import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

export default function Atlas03() {
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', height: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#050810',
    }}>
      <ParticleField color={B} count={40} speed={0.15} connectDist={80} />
      <ScanLines opacity={0.015} />
      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '0 40px', maxWidth: 800 }}>
        <div style={{ animation: 'fadeInUp 1s ease 0.3s both' }}>
          <h1 style={{ fontSize: 44, fontWeight: 600, letterSpacing: '-0.03em', color: '#fff', lineHeight: 1.25, margin: 0 }}>
            Atlas Is Personal.
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            Built to learn from you.
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 120, height: 120 }}>
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} style={{
                position: 'absolute',
                width: 12, height: 12, borderRadius: '50%',
                background: i === 4 ? B : 'rgba(255,255,255,0.15)',
                boxShadow: i === 4 ? `0 0 12px ${B}` : 'none',
                left: (i % 3) * 44 + 10,
                top: Math.floor(i / 3) * 44 + 10,
              }} />
            ))}
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-4" label="Continue" />
        </div>
      </div>
    </div>
  )
}
