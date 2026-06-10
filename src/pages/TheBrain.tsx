import BrainNetwork from '../components/BrainNetwork'
import ScanLines from '../components/ScanLines'
import CinematicButton from '../components/CinematicButton'

const B = '#1a8fff'

export default function TheBrain() {
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', minHeight: '100vh',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#030508',
    }}>
      <BrainNetwork />
      <ScanLines opacity={0.015} />

      <div style={{ position: 'relative', zIndex: 20, textAlign: 'center', padding: '60px 40px', maxWidth: 800 }}>
        <p style={{
          fontSize: 14, letterSpacing: '5px', textTransform: 'uppercase',
          color: `${B}80`, marginBottom: 20, animation: 'fadeIn 0.8s ease',
        }}>
          THE CENTRAL BRAIN
        </p>

        <h1 style={{
          fontSize: 34, fontWeight: 600, color: '#fff', marginBottom: 16,
          letterSpacing: '-0.03em', lineHeight: 1.25,
          animation: 'fadeInUp 1s ease 0.2s both',
        }}>
          ONE BRAIN <span style={{ color: B, textShadow: `0 0 30px ${B}40` }}>FEEDS</span> EVERY NODE.<br />
          ONLY THE <span style={{ color: B, textShadow: `0 0 30px ${B}40` }}>GOOD</span> GETS THROUGH.
        </h1>

        <p style={{
          fontSize: 16, color: 'rgba(255,255,255,0.3)', maxWidth: 520, margin: '0 auto 48px',
          lineHeight: 1.8, letterSpacing: '0.5px',
          animation: 'fadeInUp 1s ease 0.4s both',
        }}>
          Every personal node sends anonymized results up. The central brain aggregates, validates, and filters. Only proven intelligence flows back down to your node. Bad data, overfitting, noise — blocked at the gate.
        </p>

        {/* How it flows */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 16, maxWidth: 700, margin: '0 auto 20px',
          alignItems: 'start',
          animation: 'fadeInUp 1s ease 0.6s both',
        }}>
          {/* UP — from nodes */}
          <div style={{
            background: 'rgba(34, 197, 94, 0.04)', border: '1px solid rgba(34, 197, 94, 0.1)',
            borderRadius: 12, padding: 24, textAlign: 'left',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#22c55e" strokeWidth="2"><path d="M8 12V4M5 7l3-3 3 3"/></svg>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#22c55e', letterSpacing: '3px', opacity: 0.7 }}>FLOWS UP</span>
            </div>
            {[
              'Win rates by strategy type',
              'What worked in this regime',
              'Anomaly patterns detected',
              'Risk events and warnings',
              'Performance across tokens',
            ].map((t, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                <div style={{ width: 4, height: 4, borderRadius: '50%', background: '#22c55e', opacity: 0.4, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>{t}</span>
              </div>
            ))}
            <p style={{ fontSize: 12, color: 'rgba(34, 197, 94, 0.4)', marginTop: 12, fontStyle: 'italic' }}>
              Anonymized. No wallets. No trades. Just results.
            </p>
          </div>

          {/* CENTER — the gate */}
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
            padding: '20px 16px', minWidth: 120,
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              border: `2px solid ${B}30`,
              background: `${B}08`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 0 30px ${B}15`,
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={B} strokeWidth="1.5">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v4l2.5 1.5" />
                <circle cx="12" cy="12" r="2" fill={B} />
              </svg>
            </div>
            <span style={{ fontSize: 10, fontWeight: 600, color: B, letterSpacing: '3px', opacity: 0.5 }}>CENTRAL<br />BRAIN</span>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.15)', letterSpacing: '1px', lineHeight: 1.6, textAlign: 'center' }}>
              VALIDATES<br />FILTERS<br />DISTRIBUTES
            </div>
          </div>

          {/* DOWN — to nodes */}
          <div style={{
            background: `${B}04`, border: `1px solid ${B}10`,
            borderRadius: 12, padding: 24, textAlign: 'left',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={B} strokeWidth="2"><path d="M8 4v8M5 9l3 3 3-3"/></svg>
              <span style={{ fontSize: 12, fontWeight: 600, color: B, letterSpacing: '3px', opacity: 0.7 }}>FLOWS DOWN</span>
            </div>
            {[
              'Updated model weights (weekly)',
              'Best strategies by regime',
              'Risk warnings and alerts',
              'New pattern detections',
              'Optimized parameters',
            ].map((t, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                <div style={{ width: 4, height: 4, borderRadius: '50%', background: B, opacity: 0.4, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>{t}</span>
              </div>
            ))}
            <p style={{ fontSize: 12, color: `${B}60`, marginTop: 12, fontStyle: 'italic' }}>
              Validated only. Overfitting and noise rejected.
            </p>
          </div>
        </div>

        {/* What gets blocked */}
        <div style={{
          maxWidth: 500, margin: '32px auto 48px',
          background: 'rgba(239, 68, 68, 0.03)', border: '1px solid rgba(239, 68, 68, 0.08)',
          borderRadius: 10, padding: '16px 24px',
          animation: 'fadeInUp 1s ease 1s both',
        }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#ef4444', letterSpacing: '3px', opacity: 0.5 }}>BLOCKED AT THE GATE</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 10, justifyContent: 'center' }}>
            {['Overfitted strategies', 'Noisy data', 'Herding signals', 'Unvalidated patterns', 'Poisoned telemetry'].map((t, i) => (
              <span key={i} style={{
                fontSize: 12, color: 'rgba(239,68,68,0.4)',
                padding: '4px 12px', borderRadius: 4,
                border: '1px solid rgba(239,68,68,0.08)',
              }}>{t}</span>
            ))}
          </div>
        </div>

        <div style={{ animation: 'fadeInUp 1s ease 1.2s both' }}>
          <CinematicButton to="/why-surge" label="See the difference" />
        </div>
      </div>
    </div>
  )
}
