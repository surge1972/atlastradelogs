import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

export default function Atlas01() {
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
            Meet Atlas.
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            Your Personal Financial Intelligence.
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{
            width: 24, height: 24, borderRadius: '50%', background: B,
            boxShadow: `0 0 20px ${B}, 0 0 40px ${B}40`,
            animation: 'pulse 2s ease-in-out infinite',
          }} />
        </div>
        <style>{`@keyframes pulse { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.3); opacity: 0.7; } }`}</style>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-2" label="Continue" />
        </div>
      </div>
    </div>
  )
}
