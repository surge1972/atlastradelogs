import NeuralWeb from '../components/NeuralWeb'
import ScanLines from '../components/ScanLines'
import CinematicButton from '../components/CinematicButton'

const B = '#1a8fff'

export default function YourNode() {
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', height: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#050810',
    }}>
      <NeuralWeb color={B} pulseColor="#fff" />
      <ScanLines opacity={0.02} />

      {/* Glow center */}
      <div style={{
        position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 500, height: 500, borderRadius: '50%',
        background: `radial-gradient(circle, ${B}08 0%, transparent 70%)`,
        zIndex: 2, pointerEvents: 'none',
      }} />

      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '0 40px', maxWidth: 800 }}>
        <p style={{
          fontSize: 14, letterSpacing: '5px', textTransform: 'uppercase',
          color: `${B}80`, marginBottom: 20, animation: 'fadeIn 0.8s ease',
        }}>
          YOUR NODE
        </p>

        <h1 style={{
          fontSize: 34, fontWeight: 600, color: '#fff', marginBottom: 16,
          letterSpacing: '-0.03em', lineHeight: 1.25,
          animation: 'fadeInUp 1s ease 0.2s both',
        }}>
          A PERSONAL AI RUNNING ON ITS OWN<br />
          <span style={{ color: B, textShadow: `0 0 30px ${B}40` }}>DEDICATED SERVER</span>.
        </h1>

        <p style={{
          fontSize: 16, color: 'rgba(255,255,255,0.3)', maxWidth: 460, margin: '0 auto 56px',
          lineHeight: 1.8, letterSpacing: '0.5px',
          animation: 'fadeInUp 1s ease 0.4s both',
        }}>
          Not shared compute. Not a chatbot. Your own intelligence node running 24/7, watching markets, learning your decisions, protecting your capital.
        </p>

        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, maxWidth: 640, margin: '0 auto 56px',
          animation: 'fadeInUp 1s ease 0.6s both',
        }}>
          {[
            { label: 'PERSONAL MEMORY', desc: 'Remembers every trade, every pattern, every mistake.' },
            { label: 'ALWAYS ON', desc: 'Runs 24/7 on dedicated infrastructure. Never sleeps.' },
            { label: 'COMPLETELY PRIVATE', desc: 'Your data never leaves your node. Your strategies are yours.' },
            { label: 'SELF-IMPROVING', desc: 'Gets smarter every week from your trades and the network.' },
          ].map((n, i) => (
            <div key={i} style={{
              background: 'rgba(5, 8, 16, 0.7)', border: '1px solid rgba(26, 143, 255, 0.08)',
              borderRadius: 10, padding: '24px 20px', textAlign: 'left',
              backdropFilter: 'blur(12px)',
            }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: B, letterSpacing: '3px', opacity: 0.6 }}>{n.label}</span>
              <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.3)', lineHeight: 1.6, marginTop: 8 }}>{n.desc}</p>
            </div>
          ))}
        </div>

        <div style={{ animation: 'fadeInUp 1s ease 0.9s both' }}>
          <CinematicButton to="/the-network" label="The network" />
        </div>
      </div>
    </div>
  )
}
