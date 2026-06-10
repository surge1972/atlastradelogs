import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

export default function Atlas07() {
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
            Atlas Learns You.
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            {'Your strengths.\nYour weaknesses.\nYour habits.\nYour blind spots.'}
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 160, height: 160 }}>
            {[30, 50, 70].map((size, i) => (
              <div key={i} style={{
                position: 'absolute',
                width: size, height: size, borderRadius: '50%',
                border: `1px solid ${B}${i === 0 ? '60' : i === 1 ? '30' : '18'}`,
                left: '50%', top: '50%',
                transform: 'translate(-50%, -50%)',
              }} />
            ))}
            <div style={{
              position: 'absolute', width: 8, height: 8, borderRadius: '50%',
              background: B, boxShadow: `0 0 10px ${B}`,
              left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
            }} />
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-8" label="Continue" />
        </div>
      </div>
    </div>
  )
}
