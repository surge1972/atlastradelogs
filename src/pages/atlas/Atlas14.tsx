import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

export default function Atlas14() {
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', height: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#050810',
    }}>
      <ParticleField color={B} count={20} speed={0.15} connectDist={80} />
      <ScanLines opacity={0.015} />
      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '0 40px', maxWidth: 800 }}>
        <div style={{ animation: 'fadeInUp 1s ease 0.3s both' }}>
          <h1 style={{ fontSize: 44, fontWeight: 600, letterSpacing: '-0.03em', color: '#fff', lineHeight: 1.25, margin: 0 }}>
            Ready To Meet Atlas?
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.8s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{
            width: 20, height: 20, borderRadius: '50%', background: B,
            boxShadow: `0 0 24px ${B}, 0 0 48px ${B}30`,
            animation: 'pulse 2s ease-in-out infinite',
          }} />
        </div>
        <style>{`@keyframes pulse { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.4); opacity: 0.7; } }`}</style>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/boot" label="Enter SurgeOS" />
        </div>
      </div>
    </div>
  )
}
