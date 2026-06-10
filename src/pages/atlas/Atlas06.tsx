import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

const bars = [
  { label: 'Hours Studied', pct: 72 },
  { label: 'Patterns Learned', pct: 58 },
  { label: 'Strategies Mastered', pct: 41 },
  { label: 'Behavior Confidence', pct: 85 },
]

export default function Atlas06() {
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
            Your Intelligence Evolves.
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.8s both', marginTop: 48, textAlign: 'left', width: '100%', maxWidth: 400, margin: '48px auto 0' }}>
          {bars.map((bar, i) => (
            <div key={i} style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 6 }}>
                {bar.label}
              </div>
              <div style={{ width: '100%', height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2 }}>
                <div style={{
                  width: `${bar.pct}%`, height: '100%', borderRadius: 2,
                  background: B, opacity: 0.7,
                  animation: `barGrow 1.5s ease ${0.8 + i * 0.2}s both`,
                }} />
              </div>
            </div>
          ))}
        </div>
        <style>{`@keyframes barGrow { from { width: 0; } }`}</style>
        <div style={{ animation: 'fadeInUp 1s ease 1.6s both', marginTop: 32 }}>
          <CinematicButton to="/atlas-7" label="Continue" />
        </div>
      </div>
    </div>
  )
}
