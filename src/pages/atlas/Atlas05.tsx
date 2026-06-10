import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

const labels = ['Momentum', 'Volatility', 'Volume', 'Sentiment', 'Correlation', 'Macro', 'On-Chain']

export default function Atlas05() {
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
            Train Your Intelligence.
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            Choose what Atlas studies.
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 220, height: 220 }}>
            {labels.map((label, i) => {
              const angle = (i * 360 / labels.length - 90) * (Math.PI / 180)
              const x = 110 + Math.cos(angle) * 90
              const y = 110 + Math.sin(angle) * 90
              return (
                <div key={i} style={{
                  position: 'absolute',
                  left: x, top: y,
                  transform: 'translate(-50%, -50%)',
                  fontSize: 11, color: 'rgba(255,255,255,0.4)',
                  letterSpacing: '0.05em', textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: B, opacity: 0.6,
                    margin: '0 auto 6px',
                  }} />
                  {label}
                </div>
              )
            })}
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-6" label="Continue" />
        </div>
      </div>
    </div>
  )
}
