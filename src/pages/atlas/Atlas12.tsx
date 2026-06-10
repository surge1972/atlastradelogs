import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

const apps = ['Trading', 'Research', 'Portfolio', 'Yield', 'Automation', 'Risk']

export default function Atlas12() {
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
          <h1 style={{ fontSize: 44, fontWeight: 600, letterSpacing: '-0.03em', color: '#fff', lineHeight: 1.25, margin: 0, whiteSpace: 'pre-line' }}>
            {"One Intelligence.\nMany Applications."}
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            {"Trading \u00b7 Research \u00b7 Portfolio\nYield \u00b7 Automation \u00b7 Risk"}
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 200, height: 200 }}>
            {/* Central node */}
            <div style={{
              position: 'absolute', width: 20, height: 20, borderRadius: '50%',
              background: B, boxShadow: `0 0 16px ${B}`,
              left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
            }} />
            {/* 6 outer nodes with lines */}
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
              {apps.map((_, i) => {
                const angle = (i * 60 - 90) * (Math.PI / 180)
                const x = 100 + Math.cos(angle) * 75
                const y = 100 + Math.sin(angle) * 75
                return <line key={i} x1={100} y1={100} x2={x} y2={y} stroke={B} strokeOpacity={0.2} strokeWidth={1} />
              })}
            </svg>
            {apps.map((label, i) => {
              const angle = (i * 60 - 90) * (Math.PI / 180)
              const x = 100 + Math.cos(angle) * 75
              const y = 100 + Math.sin(angle) * 75
              return (
                <div key={i} style={{
                  position: 'absolute', left: x, top: y,
                  transform: 'translate(-50%, -50%)', textAlign: 'center',
                }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: 'rgba(255,255,255,0.2)', border: `1px solid ${B}40`,
                    margin: '0 auto 4px',
                  }} />
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', whiteSpace: 'nowrap' }}>{label}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 32 }}>
          <CinematicButton to="/atlas-13" label="Continue" />
        </div>
      </div>
    </div>
  )
}
