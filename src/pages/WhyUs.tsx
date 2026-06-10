import ParticleField from '../components/ParticleField'
import ScanLines from '../components/ScanLines'
import CinematicButton from '../components/CinematicButton'

const B = '#1a8fff'

export default function WhyUs() {

  return (
    <div style={{
      position: 'relative', overflow: 'hidden', minHeight: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#050810',
    }}>
      <ParticleField color={B} count={30} speed={0.15} connectDist={80} />
      <ScanLines opacity={0.015} />

      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '60px 40px', maxWidth: 900 }}>
        <p style={{
          fontSize: 14, letterSpacing: '5px', textTransform: 'uppercase',
          color: `${B}80`, marginBottom: 20, animation: 'fadeIn 0.8s ease',
        }}>
          THE COMPARISON
        </p>

        <h1 style={{
          fontSize: 34, fontWeight: 600, color: '#fff', marginBottom: 16,
          letterSpacing: '-0.03em', lineHeight: 1.25,
          animation: 'fadeInUp 1s ease 0.2s both',
        }}>
          WHAT YOU GET VS.<br />
          WHAT <span style={{ color: '#ef4444', textShadow: '0 0 20px rgba(239,68,68,0.2)' }}>THEY</span> GET.
        </h1>

        <p style={{
          fontSize: 16, color: 'rgba(255,255,255,0.3)', maxWidth: 480, margin: '0 auto 48px',
          lineHeight: 1.8, letterSpacing: '0.5px',
          animation: 'fadeInUp 1s ease 0.4s both',
        }}>
          Every competitor charges you for a shared bot that doesn't know you exist. Here's what your money actually buys.
        </p>

        {/* Comparison table */}
        <div style={{
          borderRadius: 14, overflow: 'hidden',
          border: '1px solid rgba(26, 143, 255, 0.08)',
          backdropFilter: 'blur(12px)',
          background: 'rgba(5, 8, 16, 0.6)',
          animation: 'fadeInUp 1s ease 0.6s both',
          marginBottom: 48,
        }}>
          {/* Header */}
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 100px 100px',
            padding: '14px 24px', background: 'rgba(26, 143, 255, 0.04)',
            borderBottom: '1px solid rgba(26, 143, 255, 0.08)',
          }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.3)', letterSpacing: '2px', textTransform: 'uppercase', textAlign: 'left' }}>FEATURE</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: B, letterSpacing: '2px', textAlign: 'center', textShadow: `0 0 10px ${B}30` }}>SURGE</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.2)', letterSpacing: '2px', textAlign: 'center' }}>OTHERS</span>
          </div>

          {/* Rows */}
          {[
            { name: 'Personal AI that learns from you', us: true, them: false },
            { name: 'Your own dedicated AI node', us: true, them: false },
            { name: 'Collective Intelligence Network', us: true, them: false },
            { name: 'Non-custodial (no API keys)', us: true, them: false },
            { name: 'AI remembers your trade history', us: true, them: false },
            { name: 'Behavioral pattern detection', us: true, them: false },
            { name: 'AI gets smarter over time', us: true, them: false },
            { name: 'Strategy builder', us: true, them: true },
            { name: 'Copy trading', us: true, them: true },
            { name: 'Backtesting', us: true, them: true },
          ].map((f, i) => (
            <div key={i} style={{
              display: 'grid', gridTemplateColumns: '1fr 100px 100px',
              padding: '12px 24px',
              borderBottom: '1px solid rgba(255,255,255,0.03)',
              animation: `fadeInUp 0.6s ease ${0.8 + i * 0.08}s both`,
            }}>
              <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.4)', textAlign: 'left' }}>{f.name}</span>
              <span style={{ textAlign: 'center', color: B, fontSize: 16, textShadow: `0 0 8px ${B}30` }}>{f.us ? '\u2713' : '\u2717'}</span>
              <span style={{ textAlign: 'center', color: f.them ? 'rgba(255,255,255,0.2)' : '#ef4444', fontSize: 16 }}>{f.them ? '\u2713' : '\u2717'}</span>
            </div>
          ))}
        </div>

        <div style={{ animation: 'fadeInUp 1s ease 1.6s both', marginTop: 48 }}>
          <CinematicButton to="/atlas-1" label="Meet Atlas" />
        </div>
      </div>
    </div>
  )
}
