import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const B = '#1a8fff';

export default function InvestorDeck() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const p = Math.round(el.scrollTop / window.innerHeight) + 1;
      setPage(p);
    };
    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const scrollDown = () => {
    const el = containerRef.current;
    if (el) el.scrollBy({ top: window.innerHeight, behavior: 'smooth' });
  };

  const bg1 = '#030508';
  const bg2 = '#060a10';
  const sub: React.CSSProperties = { fontSize: 19, color: 'rgba(255,255,255,0.35)', marginTop: 16, textAlign: 'center', lineHeight: 1.6, whiteSpace: 'pre-line' };
  const h: React.CSSProperties = { fontSize: 48, fontWeight: 600, letterSpacing: '-0.03em', color: '#fff', textAlign: 'center', lineHeight: 1.15 };

  const Section = ({ bg, children }: { bg: string; children: React.ReactNode }) => (
    <section style={{ scrollSnapAlign: 'start', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: bg, position: 'relative' }}>
      {children}
    </section>
  );

  return (
    <div ref={containerRef} className="deck-scroll" style={{ scrollSnapType: 'y mandatory', overflowY: 'auto', height: '100vh', fontFamily: 'Inter, sans-serif' }}>
      <style>{`
        .deck-scroll::-webkit-scrollbar { display: none; }
        .deck-scroll { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.7; }
        }
      `}</style>

      {/* Page counter */}
      <div style={{ position: 'fixed', bottom: 24, right: 28, color: 'rgba(255,255,255,0.15)', fontSize: 13, zIndex: 10, fontFamily: 'Inter, sans-serif' }}>
        {page} / 14
      </div>

      {/* Down arrow */}
      {page < 14 && (
        <div onClick={scrollDown} style={{ position: 'fixed', bottom: 28, left: '50%', transform: 'translateX(-50%)', color: 'rgba(255,255,255,0.2)', fontSize: 24, cursor: 'pointer', zIndex: 10, animation: 'pulse 2s infinite' }}>
          ▼
        </div>
      )}

      {/* 1 - Meet Atlas */}
      <Section bg={bg1}>
        <div style={h}>Meet Atlas.</div>
        <div style={sub}>Your Personal Financial Intelligence.</div>
        <div style={{ marginTop: 48 }}>
          <div style={{ width: 18, height: 18, borderRadius: '50%', background: B, boxShadow: `0 0 30px ${B}, 0 0 60px ${B}`, animation: 'pulse 2.5s infinite' }} />
        </div>
      </Section>

      {/* 2 - Most AI Is Shared */}
      <Section bg={bg2}>
        <div style={h}>Most AI Is Shared.</div>
        <div style={sub}>Everyone gets the same answers.</div>
        <div style={{ marginTop: 48, display: 'grid', gridTemplateColumns: 'repeat(3, 28px)', gap: 20 }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{ width: 14, height: 14, borderRadius: '50%', background: 'rgba(255,255,255,0.15)' }} />
          ))}
        </div>
      </Section>

      {/* 3 - Atlas Is Personal */}
      <Section bg={bg1}>
        <div style={h}>Atlas Is Personal.</div>
        <div style={sub}>Built to learn from you.</div>
        <div style={{ marginTop: 48, display: 'grid', gridTemplateColumns: 'repeat(3, 28px)', gap: 20 }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{ width: 14, height: 14, borderRadius: '50%', background: i === 4 ? B : 'rgba(255,255,255,0.15)', boxShadow: i === 4 ? `0 0 20px ${B}` : 'none' }} />
          ))}
        </div>
      </Section>

      {/* 4 - Atlas Never Stops Learning */}
      <Section bg={bg2}>
        <div style={h}>Atlas Never Stops Learning.</div>
        <div style={sub}>{'Markets. Patterns. Behavior. Risk.\n24 hours a day.'}</div>
        <div style={{ marginTop: 48, position: 'relative', width: 160, height: 160 }}>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 16, height: 16, borderRadius: '50%', background: B, boxShadow: `0 0 20px ${B}` }} />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <div key={deg} style={{ position: 'absolute', top: '50%', left: '50%', width: 70, height: 1, background: `linear-gradient(90deg, transparent, ${B})`, transform: `rotate(${deg}deg)`, transformOrigin: '0 0', opacity: 0.4 }} />
          ))}
        </div>
      </Section>

      {/* 5 - Train Your Intelligence */}
      <Section bg={bg1}>
        <div style={h}>Train Your Intelligence.</div>
        <div style={sub}>Choose what Atlas studies.</div>
        <div style={{ marginTop: 48, position: 'relative', width: 220, height: 220 }}>
          {['BTC', 'ETH', 'Regimes', 'Risk', 'Portfolio', 'Behavior', 'Psychology'].map((label, i) => {
            const angle = (i * 360) / 7 - 90;
            const r = 90;
            const x = 110 + r * Math.cos((angle * Math.PI) / 180);
            const y = 110 + r * Math.sin((angle * Math.PI) / 180);
            return (
              <div key={label} style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', fontSize: 12, color: B, fontWeight: 500, letterSpacing: '0.05em' }}>
                {label}
              </div>
            );
          })}
        </div>
      </Section>

      {/* 6 - Your Intelligence Evolves */}
      <Section bg={bg2}>
        <div style={h}>Your Intelligence Evolves.</div>
        <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 18, width: 300 }}>
          {[
            { label: 'Hours Studied', pct: 72 },
            { label: 'Patterns Learned', pct: 58 },
            { label: 'Strategies Mastered', pct: 41 },
            { label: 'Behavior Confidence', pct: 85 },
          ].map((bar) => (
            <div key={bar.label}>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 6 }}>{bar.label}</div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }}>
                <div style={{ height: 4, width: `${bar.pct}%`, background: B, borderRadius: 2 }} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* 7 - Atlas Learns You */}
      <Section bg={bg1}>
        <div style={h}>Atlas Learns You.</div>
        <div style={sub}>{'Your strengths.\nYour weaknesses.\nYour habits.\nYour blind spots.'}</div>
        <div style={{ marginTop: 48, position: 'relative', width: 160, height: 160 }}>
          {[60, 40, 20].map((size, i) => (
            <div key={i} style={{
              position: 'absolute', top: '50%', left: '50%',
              transform: 'translate(-50%,-50%)',
              width: size * 2, height: size * 2, borderRadius: '50%',
              border: `1px solid ${B}`,
              opacity: 0.2 + i * 0.15,
              animation: `pulse ${3 + i}s infinite`,
            }} />
          ))}
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 10, height: 10, borderRadius: '50%', background: B }} />
        </div>
      </Section>

      {/* 8 - Atlas Doesn't Just Analyze */}
      <Section bg={bg2}>
        <div style={h}>{"Atlas Doesn't Just Analyze.\nIt Coaches."}</div>
        <div style={sub}>Helping users improve one decision at a time.</div>
        <div style={{ marginTop: 48, display: 'flex', alignItems: 'center', gap: 0 }}>
          <div style={{ width: 16, height: 16, borderRadius: '50%', background: B, boxShadow: `0 0 15px ${B}` }} />
          <div style={{ width: 60, height: 1, background: B, opacity: 0.4 }} />
          <div style={{ width: 16, height: 16, borderRadius: '50%', background: B, boxShadow: `0 0 15px ${B}` }} />
        </div>
      </Section>

      {/* 9 - Every User Trains Their Own */}
      <Section bg={bg1}>
        <div style={h}>Every User Trains Their Own Intelligence.</div>
        <div style={sub}>No two Atlas instances become the same.</div>
        <div style={{ marginTop: 48, display: 'flex', gap: 24 }}>
          {['#1a8fff', '#ff6b6b', '#51cf66', '#ffd43b', '#cc5de8'].map((c, i) => (
            <div key={i} style={{ width: 14, height: 14, borderRadius: '50%', background: c, boxShadow: `0 0 15px ${c}` }} />
          ))}
        </div>
      </Section>

      {/* 10 - Collective Intelligence */}
      <Section bg={bg2}>
        <div style={h}>{"Collective Intelligence.\nPersonal Ownership."}</div>
        <div style={sub}>{"Every Atlas learns from the network.\nEvery Atlas remains unique."}</div>
        <div style={{ marginTop: 48, position: 'relative', width: 200, height: 200 }}>
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 360) / 12 - 90;
            const r = 80;
            const x = 100 + r * Math.cos((angle * Math.PI) / 180);
            const y = 100 + r * Math.sin((angle * Math.PI) / 180);
            return (
              <div key={i}>
                <div style={{ position: 'absolute', left: x - 5, top: y - 5, width: 10, height: 10, borderRadius: '50%', background: B, opacity: 0.6 }} />
                <div style={{
                  position: 'absolute',
                  left: 100, top: 100,
                  width: r, height: 1,
                  background: B, opacity: 0.1,
                  transform: `rotate(${angle}deg)`,
                  transformOrigin: '0 0',
                }} />
              </div>
            );
          })}
        </div>
      </Section>

      {/* 11 - The Network Gets Smarter */}
      <Section bg={bg1}>
        <div style={h}>{"The Network Gets Smarter\nWith Every User."}</div>
        <div style={sub}>{"Every trade. Every lesson. Every insight.\nStrengthens the system."}</div>
        <div style={{ marginTop: 48, display: 'flex', flexWrap: 'wrap', gap: 8, width: 200, justifyContent: 'center' }}>
          {Array.from({ length: 36 }).map((_, i) => (
            <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: B, opacity: 0.1 + Math.random() * 0.5 }} />
          ))}
        </div>
      </Section>

      {/* 12 - One Intelligence, Many Applications */}
      <Section bg={bg2}>
        <div style={h}>{"One Intelligence.\nMany Applications."}</div>
        <div style={sub}>{"Trading \u00b7 Research \u00b7 Portfolio\nYield \u00b7 Automation \u00b7 Risk"}</div>
        <div style={{ marginTop: 48, position: 'relative', width: 180, height: 180 }}>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 14, height: 14, borderRadius: '50%', background: B, boxShadow: `0 0 20px ${B}` }} />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <div key={deg} style={{
              position: 'absolute', top: '50%', left: '50%',
              width: 60, height: 1,
              background: B, opacity: 0.3,
              transform: `rotate(${deg}deg)`,
              transformOrigin: '0 0',
            }} />
          ))}
        </div>
      </Section>

      {/* 13 - This Is Not A Trading Platform */}
      <Section bg={bg1}>
        <div style={h}>This Is Not A Trading Platform.</div>
        <div style={sub}>This is your personal intelligence environment.</div>
        <div style={{ marginTop: 48, position: 'relative', width: 240, height: 140 }}>
          {[{ x: 10, y: 10, w: 100, h: 60 }, { x: 130, y: 20, w: 100, h: 50 }, { x: 50, y: 70, w: 120, h: 55 }].map((r, i) => (
            <div key={i} style={{
              position: 'absolute', left: r.x, top: r.y,
              width: r.w, height: r.h,
              border: '1px solid rgba(255,255,255,0.05)',
              borderRadius: 6,
            }} />
          ))}
        </div>
      </Section>

      {/* 14 - Ready To Meet Atlas? */}
      <Section bg={bg2}>
        <div style={h}>Ready To Meet Atlas?</div>
        <div style={{ marginTop: 40 }}>
          <button
            onClick={() => navigate('/demo')}
            style={{
              padding: '14px 44px',
              fontSize: 16,
              fontWeight: 600,
              color: '#fff',
              background: B,
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              letterSpacing: '0.02em',
              boxShadow: `0 0 30px ${B}55`,
            }}
          >
            Enter SurgeOS
          </button>
        </div>
      </Section>
    </div>
  );
}
