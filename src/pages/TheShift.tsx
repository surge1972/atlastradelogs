import ParticleField from '../components/ParticleField'
import ScanLines from '../components/ScanLines'
import CinematicButton from '../components/CinematicButton'

const B = '#1a8fff'

export default function TheShift() {
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', height: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#050810',
    }}>
      <ParticleField color={B} count={40} speed={0.2} connectDist={100} />
      <ScanLines opacity={0.02} />

      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '0 40px', maxWidth: 700 }}>
        <p style={{
          fontSize: 14, letterSpacing: '5px', textTransform: 'uppercase',
          color: `${B}80`, marginBottom: 20, animation: 'fadeIn 0.8s ease',
        }}>
          THE SHIFT
        </p>

        <h1 style={{
          fontSize: 34, fontWeight: 600, color: '#fff', marginBottom: 16,
          letterSpacing: '-0.03em', lineHeight: 1.25,
          animation: 'fadeInUp 1s ease 0.2s both',
        }}>
          WHAT IF YOUR AI WAS<br />
          <span style={{ color: B, textShadow: `0 0 30px ${B}40` }}>YOURS</span> AND YOURS ALONE?
        </h1>

        <p style={{
          fontSize: 16, color: 'rgba(255,255,255,0.3)', marginBottom: 48,
          lineHeight: 1.8, letterSpacing: '0.5px', maxWidth: 480, margin: '0 auto 48px',
          animation: 'fadeInUp 1s ease 0.4s both',
        }}>
          A personal intelligence that lives on its own node. Remembers every trade. Learns how you think. Evolves with you.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, textAlign: 'left', marginBottom: 56 }}>
          {[
            { time: 'DAY 1', text: 'You name it. You tell it your goals. It starts learning who you are.', delay: '0.6s' },
            { time: 'WEEK 1', text: 'It notices you only trade large caps. It filters out the noise.', delay: '0.8s' },
            { time: 'WEEK 2', text: 'It catches you overtrading after a loss. Suggests a cooldown.', delay: '1.0s' },
            { time: 'MONTH 1', text: 'It knows your peak hours. Your best setups. Your blind spots.', delay: '1.2s' },
            { time: 'MONTH 3', text: 'Win rate up 12%. It stopped suggesting what doesn\u2019t work for you.', delay: '1.4s' },
            { time: 'MONTH 6', text: 'It knows you better than any platform could. Leaving means starting over.', delay: '1.6s' },
          ].map((m, i) => (
            <div key={i} style={{
              display: 'flex', gap: 20, alignItems: 'flex-start',
              animation: `fadeInUp 0.8s ease ${m.delay} both`,
            }}>
              <span style={{
                fontSize: 13, fontWeight: 600, color: B, letterSpacing: '2px', minWidth: 72, marginTop: 4,
                opacity: 0.6, textShadow: `0 0 10px ${B}30`,
              }}>{m.time}</span>
              <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.4)', lineHeight: 1.6 }}>{m.text}</p>
            </div>
          ))}
        </div>

        <div style={{ animation: 'fadeInUp 1s ease 1.8s both' }}>
          <CinematicButton to="/your-node" label="See what you get" />
        </div>
      </div>
    </div>
  )
}
