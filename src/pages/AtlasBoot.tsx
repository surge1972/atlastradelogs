import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const B = '#1a8fff'

export default function AtlasBoot() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState(0)
  const aiName = localStorage.getItem('surgeos_ai_name') || 'Atlas'

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 2500),
      setTimeout(() => setPhase(3), 4500),
      setTimeout(() => setPhase(4), 6500),
      setTimeout(() => setPhase(5), 8500),
      setTimeout(() => navigate('/demo'), 10500),
    ]
    return () => timers.forEach(clearTimeout)
  }, [navigate])

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#000',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Inter', sans-serif", overflow: 'hidden',
    }}>
      <style>{`
        @keyframes bootPulse { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.6; transform:scale(1.1); } }
        @keyframes bootFadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        @keyframes bootGrow { from { transform:scale(0); opacity:0; } to { transform:scale(1); opacity:1; } }
        @keyframes bootLine { from { width:0; } to { width:100%; } }
        @keyframes bootRing { from { transform:translate(-50%,-50%) scale(0.5); opacity:0.6; } to { transform:translate(-50%,-50%) scale(2.5); opacity:0; } }
        @keyframes bootNodeIn { from { opacity:0; transform:scale(0); } to { opacity:1; transform:scale(1); } }
        @keyframes bootDesktop { from { opacity:0; transform:scale(1.05); filter:blur(10px); } to { opacity:1; transform:scale(1); filter:blur(0); } }
        @keyframes bootSlideUp { from { transform:translateY(100%); } to { transform:translateY(0); } }
        @keyframes bootCheckIn { from { opacity:0; transform:scale(0); } to { opacity:1; transform:scale(1); } }
      `}</style>

      {/* Phase 0-1: Single dot appears */}
      {phase >= 1 && (
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 10 }}>
          <div style={{
            width: 16, height: 16, borderRadius: '50%', background: B,
            boxShadow: `0 0 30px ${B}, 0 0 60px ${B}50, 0 0 100px ${B}30`,
            animation: 'bootGrow 0.8s ease, bootPulse 2s infinite',
          }} />
          {/* Expanding rings */}
          {[0, 1, 2].map(i => (
            <div key={i} style={{
              position: 'absolute', top: '50%', left: '50%',
              width: 100, height: 100, borderRadius: '50%',
              border: `1px solid ${B}`,
              animation: `bootRing ${2 + i * 0.5}s ease-out ${0.3 + i * 0.4}s infinite`,
            }} />
          ))}
        </div>
      )}

      {/* Phase 1: Initializing text */}
      {phase >= 1 && phase < 3 && (
        <div style={{
          position: 'absolute', bottom: '35%', textAlign: 'center',
          animation: 'bootFadeIn 0.8s ease',
        }}>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.3)', letterSpacing: '4px', textTransform: 'uppercase' }}>
            {phase === 1 ? 'Initializing Atlas...' : 'Connecting to markets...'}
          </div>
        </div>
      )}

      {/* Phase 2: Neural connections draw outward */}
      {phase >= 2 && (
        <>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
            <div key={deg} style={{
              position: 'absolute', top: '50%', left: '50%',
              width: 80 + i * 10, height: 1,
              background: `linear-gradient(90deg, ${B}60, transparent)`,
              transform: `translate(-50%,-50%) rotate(${deg}deg)`,
              transformOrigin: '0 50%',
              animation: `bootFadeIn 0.5s ease ${i * 0.1}s both`,
              opacity: phase >= 4 ? 0.1 : 0.4,
              transition: 'opacity 1s',
            }} />
          ))}
        </>
      )}

      {/* Phase 3: Intelligence cores light up */}
      {phase >= 3 && (
        <div style={{
          position: 'absolute', bottom: '28%', textAlign: 'center',
          animation: 'bootFadeIn 0.6s ease',
        }}>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.25)', letterSpacing: '3px', textTransform: 'uppercase', marginBottom: 16 }}>
            Loading intelligence cores
          </div>
          <div style={{ display: 'flex', gap: 20, justifyContent: 'center' }}>
            {[
              { label: 'Market', delay: 0 },
              { label: 'Risk', delay: 0.3 },
              { label: 'Strategy', delay: 0.6 },
              { label: 'Coaching', delay: 0.9 },
            ].map(core => (
              <div key={core.label} style={{ textAlign: 'center', animation: `bootCheckIn 0.4s ease ${core.delay}s both` }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: `${B}15`, border: `1px solid ${B}30`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 6,
                }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke={B} strokeWidth="2">
                    <path d="M3 7l3 3 5-5" />
                  </svg>
                </div>
                <div style={{ fontSize: 10, color: B, letterSpacing: '1px' }}>{core.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Phase 3: Network nodes appear around center */}
      {phase >= 3 && (
        <>
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30) * Math.PI / 180
            const r = 120 + (i % 3) * 30
            return (
              <div key={i} style={{
                position: 'absolute',
                top: `calc(50% + ${Math.sin(angle) * r}px)`,
                left: `calc(50% + ${Math.cos(angle) * r}px)`,
                width: 4 + (i % 3) * 2, height: 4 + (i % 3) * 2,
                borderRadius: '50%', background: B,
                opacity: 0.3,
                animation: `bootNodeIn 0.4s ease ${0.1 * i}s both`,
                transition: 'opacity 1s',
              }} />
            )
          })}
        </>
      )}

      {/* Phase 4: Atlas logo + name */}
      {phase >= 4 && (
        <div style={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
          textAlign: 'center', zIndex: 20,
          animation: 'bootFadeIn 0.8s ease',
        }}>
          {/* Logo ring */}
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            border: `2px solid ${B}40`,
            background: `radial-gradient(circle, ${B}15 0%, transparent 70%)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: `0 0 40px ${B}20, 0 0 80px ${B}10`,
          }}>
            <div style={{ width: 20, height: 20, borderRadius: '50%', background: B, boxShadow: `0 0 20px ${B}` }} />
          </div>
          <div style={{ fontSize: 28, fontWeight: 600, color: '#fff', letterSpacing: '-0.02em', marginBottom: 6 }}>
            {aiName} is online.
          </div>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.3)', letterSpacing: '2px', textTransform: 'uppercase' }}>
            Personal Financial Intelligence
          </div>
        </div>
      )}

      {/* Phase 5: Desktop fades in */}
      {phase >= 5 && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 30,
          animation: 'bootDesktop 2s ease both',
        }}>
          {/* Fake desktop preview that fades in */}
          <div style={{ position: 'absolute', inset: 0, background: '#0a0e13' }}>
            {/* Wallpaper hint */}
            <div style={{
              position: 'absolute', inset: 0,
              backgroundImage: 'url(/images/wallpaper.png)',
              backgroundSize: 'cover', backgroundPosition: 'center',
              opacity: 0.3,
            }} />
            {/* Fake icon grid */}
            <div style={{ position: 'absolute', top: 40, left: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} style={{
                  width: 50, height: 50, borderRadius: 10,
                  background: 'rgba(26,143,255,0.06)',
                  border: '1px solid rgba(26,143,255,0.08)',
                  animation: `bootFadeIn 0.3s ease ${0.1 * i}s both`,
                }} />
              ))}
            </div>
            {/* Fake taskbar */}
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0, height: 48,
              background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(20px)',
              borderTop: '1px solid rgba(255,255,255,0.04)',
              animation: 'bootSlideUp 0.5s ease 0.3s both',
            }} />
          </div>
        </div>
      )}

      {/* Loading bar at very bottom */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, background: 'rgba(255,255,255,0.03)' }}>
        <div style={{
          height: '100%', background: B,
          width: `${Math.min(100, phase * 20)}%`,
          transition: 'width 2s ease',
          boxShadow: `0 0 10px ${B}60`,
        }} />
      </div>
    </div>
  )
}
