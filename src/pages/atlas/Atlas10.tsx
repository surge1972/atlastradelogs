import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

export default function Atlas10() {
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
            {"Collective Intelligence.\nPersonal Ownership."}
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            {"Every Atlas learns from the network.\nEvery Atlas remains unique."}
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 180, height: 140 }}>
            {/* Network of connected dots */}
            {[
              { x: 90, y: 70 },
              { x: 30, y: 30 }, { x: 150, y: 30 },
              { x: 30, y: 110 }, { x: 150, y: 110 },
              { x: 90, y: 20 }, { x: 90, y: 120 },
            ].map((pos, i) => (
              <div key={i} style={{
                position: 'absolute',
                width: i === 0 ? 14 : 8,
                height: i === 0 ? 14 : 8,
                borderRadius: '50%',
                background: i === 0 ? B : 'rgba(255,255,255,0.2)',
                boxShadow: i === 0 ? `0 0 14px ${B}` : 'none',
                left: pos.x, top: pos.y,
                transform: 'translate(-50%, -50%)',
              }} />
            ))}
            {/* Connection lines */}
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
              {[[90,70,30,30],[90,70,150,30],[90,70,30,110],[90,70,150,110],[90,70,90,20],[90,70,90,120]].map(([x1,y1,x2,y2], i) => (
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={B} strokeOpacity={0.15} strokeWidth={1} />
              ))}
            </svg>
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-11" label="Continue" />
        </div>
      </div>
    </div>
  )
}
