import MatrixRain from '../components/MatrixRain'
import ScanLines from '../components/ScanLines'
import CinematicButton from '../components/CinematicButton'

export default function TheProblem() {
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', height: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#050810',
    }}>
      <MatrixRain color="#ef4444" opacity={0.06} />
      <ScanLines opacity={0.03} />

      {/* Red vignette */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center, transparent 40%, rgba(239,68,68,0.03) 100%)',
      }} />

      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '0 40px', maxWidth: 700 }}>
        <p style={{
          fontSize: 14, letterSpacing: '5px', textTransform: 'uppercase',
          color: 'rgba(239,68,68,0.5)', marginBottom: 20,
          animation: 'fadeIn 0.8s ease',
        }}>
          THE PROBLEM
        </p>

        <h1 style={{
          fontSize: 34, fontWeight: 600, color: '#fff', marginBottom: 56,
          letterSpacing: '-0.03em', lineHeight: 1.25,
          animation: 'fadeInUp 1s ease 0.2s both',
        }}>
          EVERY OTHER PLATFORM GIVES YOU<br />
          THE SAME <span style={{ color: '#ef4444', textShadow: '0 0 20px rgba(239,68,68,0.3)' }}>SHARED</span> BOT.
        </h1>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, textAlign: 'left', marginBottom: 64 }}>
          {[
            { text: 'Same signals sent to every user at the same time.', delay: '0.4s' },
            { text: 'No memory. It forgets you the moment you close the tab.', delay: '0.6s' },
            { text: 'No learning. It never gets better. It never adapts to you.', delay: '0.8s' },
            { text: 'You trade differently than everyone else. It doesn\u2019t care.', delay: '1.0s' },
            { text: 'When everyone gets the same signal, everyone loses together.', delay: '1.2s' },
          ].map((item, i) => (
            <div key={i} style={{
              display: 'flex', gap: 16, alignItems: 'center',
              animation: `fadeInUp 0.8s ease ${item.delay} both`,
            }}>
              <span style={{
                color: '#ef4444', fontSize: 20, flexShrink: 0, opacity: 0.5,
                fontFamily: 'monospace', textShadow: '0 0 10px rgba(239,68,68,0.3)',
              }}>{'\u2717'}</span>
              <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.4)', lineHeight: 1.6, letterSpacing: '0.3px' }}>
                {item.text}
              </p>
            </div>
          ))}
        </div>

        <div style={{ animation: 'fadeInUp 1s ease 1.4s both' }}>
          <CinematicButton to="/the-shift" label="There is another way" />
        </div>
      </div>
    </div>
  )
}
