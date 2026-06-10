import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

export default function Atlas04() {
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', height: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#050810',
    }}>
      <ParticleField color={B} count={30} speed={0.15} connectDist={80} />
      <ScanLines opacity={0.015} />
      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '0 40px', maxWidth: 800 }}>
        <div style={{ animation: 'fadeInUp 1s ease 0.3s both' }}>
          <h1 style={{ fontSize: 44, fontWeight: 600, letterSpacing: '-0.03em', color: '#fff', lineHeight: 1.25, margin: 0 }}>
            Atlas Never Stops Learning.
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            {'Markets. Patterns. Behavior. Risk.\n24 hours a day.'}
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 160, height: 120 }}>
            {/* Center node */}
            <div style={{
              position: 'absolute', width: 16, height: 16, borderRadius: '50%',
              background: B, boxShadow: `0 0 12px ${B}`,
              left: 72, top: 52,
            }} />
            {/* Flowing lines toward center */}
            {[0, 60, 120, 180, 240, 300].map((angle, i) => {
              const rad = (angle * Math.PI) / 180
              const x = 80 + Math.cos(rad) * 50
              const y = 60 + Math.sin(rad) * 40
              return (
                <div key={i} style={{
                  position: 'absolute', left: x, top: y,
                  width: 1, height: 40,
                  background: `linear-gradient(to bottom, transparent, ${B}40)`,
                  transform: `rotate(${angle + 90}deg)`,
                  transformOrigin: 'top center',
                }} />
              )
            })}
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-5" label="Continue" />
        </div>
      </div>
    </div>
  )
}
