import ParticleField from '../components/ParticleField'
import ScanLines from '../components/ScanLines'
import CinematicButton from '../components/CinematicButton'

const B = '#1a8fff'

export default function TheNetwork() {
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', height: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#050810',
    }}>
      <ParticleField color={B} count={100} speed={0.4} connectDist={90} />
      <ScanLines opacity={0.02} />

      {/* Dual glow — representing personal + collective */}
      <div style={{
        position: 'absolute', top: '40%', left: '30%', transform: 'translate(-50%, -50%)',
        width: 400, height: 400, borderRadius: '50%',
        background: `radial-gradient(circle, ${B}06 0%, transparent 70%)`,
        zIndex: 2, pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', top: '60%', left: '70%', transform: 'translate(-50%, -50%)',
        width: 400, height: 400, borderRadius: '50%',
        background: `radial-gradient(circle, #c084fc06 0%, transparent 70%)`,
        zIndex: 2, pointerEvents: 'none',
      }} />

      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '0 40px', maxWidth: 800 }}>
        <p style={{
          fontSize: 14, letterSpacing: '5px', textTransform: 'uppercase',
          color: `${B}80`, marginBottom: 20, animation: 'fadeIn 0.8s ease',
        }}>
          THE NETWORK
        </p>

        <h1 style={{
          fontSize: 34, fontWeight: 600, color: '#fff', marginBottom: 16,
          letterSpacing: '-0.03em', lineHeight: 1.25,
          animation: 'fadeInUp 1s ease 0.2s both',
        }}>
          PERSONAL INTELLIGENCE.<br />
          <span style={{ color: B, textShadow: `0 0 30px ${B}40` }}>COLLECTIVE</span> POWER.
        </h1>

        <p style={{
          fontSize: 16, color: 'rgba(255,255,255,0.3)', maxWidth: 500, margin: '0 auto 56px',
          lineHeight: 1.8, letterSpacing: '0.5px',
          animation: 'fadeInUp 1s ease 0.4s both',
        }}>
          Your node learns from you. But it also learns from every other node in the network. Thousands of intelligences sharing anonymized insights. The more traders join, the smarter your AI becomes.
        </p>

        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, maxWidth: 680, margin: '0 auto 20px',
          animation: 'fadeInUp 1s ease 0.6s both',
        }}>
          {[
            { label: 'YOUR TRADES', desc: 'Your node learns your patterns, your style, your strengths.' },
            { label: 'THE NETWORK', desc: 'Anonymized insights from thousands of traders flow to you.' },
            { label: 'YOUR EDGE', desc: 'Personal knowledge + collective wisdom. An edge that only grows.' },
          ].map((n, i) => (
            <div key={i} style={{
              background: 'rgba(5, 8, 16, 0.6)', border: '1px solid rgba(26, 143, 255, 0.08)',
              borderRadius: 10, padding: '28px 18px',
              backdropFilter: 'blur(12px)',
            }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: B, letterSpacing: '3px', opacity: 0.6 }}>{n.label}</span>
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.3)', lineHeight: 1.6, marginTop: 10 }}>{n.desc}</p>
            </div>
          ))}
        </div>

        <p style={{
          fontSize: 16, color: 'rgba(255,255,255,0.2)', marginBottom: 48, letterSpacing: '0.5px',
          fontStyle: 'italic', animation: 'fadeInUp 1s ease 0.8s both',
        }}>
          This can't be copied. It can only be built.
        </p>

        <div style={{ animation: 'fadeInUp 1s ease 1s both' }}>
          <CinematicButton to="/the-brain" label="The central brain" />
        </div>
      </div>
    </div>
  )
}
