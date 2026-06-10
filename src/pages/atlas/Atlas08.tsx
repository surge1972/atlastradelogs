import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

export default function Atlas08() {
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
          <h1 style={{ fontSize: 44, fontWeight: 600, letterSpacing: '-0.03em', color: '#fff', lineHeight: 1.25, margin: 0, whiteSpace: 'pre-line' }}>
            {"Atlas Doesn't Just Analyze.\nIt Coaches."}
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            Helping users improve one decision at a time.
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 140, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{
              width: 18, height: 18, borderRadius: '50%',
              background: B, boxShadow: `0 0 12px ${B}`,
            }} />
            <div style={{
              width: 60, height: 1,
              background: `linear-gradient(to right, ${B}60, ${B}20)`,
            }} />
            <div style={{
              width: 18, height: 18, borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              border: `1px solid ${B}40`,
            }} />
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-9" label="Continue" />
        </div>
      </div>
    </div>
  )
}
