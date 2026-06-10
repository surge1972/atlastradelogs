import ParticleField from '../../components/ParticleField'
import ScanLines from '../../components/ScanLines'
import CinematicButton from '../../components/CinematicButton'

const B = '#1a8fff'

export default function Atlas13() {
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
            This Is Not A Trading Platform.
          </h1>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.6s both' }}>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)', marginTop: 16, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            This is your personal intelligence environment.
          </p>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 0.9s both', marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 200, height: 120 }}>
            {/* Faint rectangles - layered UI hint */}
            {[
              { w: 160, h: 90, x: 20, y: 15, opacity: 0.06 },
              { w: 120, h: 70, x: 40, y: 25, opacity: 0.1 },
              { w: 80, h: 50, x: 60, y: 35, opacity: 0.15 },
            ].map((r, i) => (
              <div key={i} style={{
                position: 'absolute',
                width: r.w, height: r.h,
                left: r.x, top: r.y,
                border: `1px solid rgba(26,143,255,${r.opacity})`,
                borderRadius: 4,
              }} />
            ))}
          </div>
        </div>
        <div style={{ animation: 'fadeInUp 1s ease 1s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-14" label="Continue" />
        </div>
      </div>
    </div>
  )
}
