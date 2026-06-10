import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

const dots = [
  { x: 30, y: 40, size: 10, opacity: 0.9 },
  { x: 90, y: 25, size: 14, opacity: 0.7 },
  { x: 60, y: 75, size: 8, opacity: 1 },
  { x: 130, y: 60, size: 12, opacity: 0.5 },
  { x: 20, y: 90, size: 10, opacity: 0.8 },
]

export default function Atlas09() {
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
            Every User Trains Their Own Intelligence.
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            No two Atlas instances become the same.
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 160, height: 120 }}>
            {dots.map((d, i) => (
              <div key={i} style={{
                position: 'absolute',
                width: d.size, height: d.size, borderRadius: '50%',
                background: B, opacity: d.opacity,
                left: d.x, top: d.y,
                boxShadow: `0 0 ${d.size}px ${B}40`,
              }} />
            ))}
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-10" label="Continue" />
        </div>
      </div>
    </div>
  )
}
