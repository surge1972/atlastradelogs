import { useState, type CSSProperties } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const B = '#1a8fff'
const section: CSSProperties = { maxWidth: 1100, margin: '0 auto', padding: '80px 40px' }
const center: CSSProperties = { textAlign: 'center' }

interface Tier {
  name: string
  price: string
  period: string
  desc: string
  features: string[]
  highlight?: boolean
}

const tiers: Tier[] = [
  {
    name: 'TRADER',
    price: '$70',
    period: '/month',
    desc: 'Your personal intelligence. Live trading. AI that learns you.',
    features: [
      'Name your AI intelligence',
      'Live trading (Solana + Base)',
      'AI coaching that learns your patterns',
      'Strategy builder (all 4 tiers)',
      'Backtester + sandbox mode',
      'Up to 5 active strategies',
      'Trade journal + behavior analysis',
      'Price & event alerts',
      '0.1% execution fee per trade',
    ],
  },
  {
    name: 'PRO',
    price: '$140',
    period: '/month',
    desc: 'Advanced intelligence. Copy trading. Full network access.',
    highlight: true,
    features: [
      'Everything in Trader',
      'Unlimited active strategies',
      'Copy trading + Alpha Discovery',
      'Advanced regime & analytics data',
      'Token lists & scalp builder',
      'Strategy marketplace access',
      'Priority model updates from network',
      'Monthly AI performance report',
      '0.1% exec + 5% performance fee',
    ],
  },
  {
    name: 'ELITE',
    price: '$250',
    period: '/month',
    desc: 'Your own AI node. Dedicated server. Maximum intelligence.',
    features: [
      'Everything in Pro',
      'Dedicated AI node on your own server',
      'Runs 24/7 — never sleeps, always watching',
      'Custom model trained on YOUR data only',
      'Deepest personalization — learns faster',
      'Private strategy memory (never shared)',
      'API access for custom integrations',
      'First access to new model releases',
      'Priority support — direct line',
      '0.1% exec + 5% performance fee',
    ],
  },
]

function TierCard({ tier }: { tier: Tier }) {
  return (
    <div style={{
      background: tier.highlight ? `${B}06` : 'rgba(255,255,255,0.02)',
      border: `1px solid ${tier.highlight ? `${B}20` : 'rgba(255,255,255,0.05)'}`,
      borderRadius: 14, padding: 32, position: 'relative',
      display: 'flex', flexDirection: 'column',
      transition: 'border-color .3s, transform .3s',
    }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = `${B}30`; e.currentTarget.style.transform = 'translateY(-4px)' }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = tier.highlight ? `${B}20` : 'rgba(255,255,255,0.05)'; e.currentTarget.style.transform = 'translateY(0)' }}
    >
      {tier.highlight && (
        <div style={{
          position: 'absolute', top: -11, left: '50%', transform: 'translateX(-50%)',
          padding: '3px 14px', borderRadius: 4,
          background: B, color: '#fff',
          fontSize: 12, fontWeight: 600, letterSpacing: '2px',
        }}>POPULAR</div>
      )}
      <span style={{ fontSize: 14, fontWeight: 600, color: B, letterSpacing: '3px', marginBottom: 12 }}>
        {tier.name}
      </span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 8 }}>
        <span style={{ fontSize: 36, fontWeight: 300, color: '#fff', letterSpacing: '-1px' }}>{tier.price}</span>
        <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.25)', letterSpacing: '0.5px' }}>{tier.period}</span>
      </div>
      <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.3)', marginBottom: 28, lineHeight: 1.5, letterSpacing: '0.2px' }}>{tier.desc}</p>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
        {tier.features.map((f, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ width: 4, height: 4, borderRadius: '50%', background: B, opacity: 0.4, flexShrink: 0 }} />
            <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.2px' }}>{f}</span>
          </div>
        ))}
      </div>
      <button style={{
        width: '100%', padding: '11px 0', borderRadius: 8,
        border: `1px solid ${tier.price === 'Free' ? 'rgba(255,255,255,0.08)' : `${B}40`}`,
        background: tier.price === 'Free' ? 'rgba(255,255,255,0.03)' : `${B}12`,
        color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: 500,
        letterSpacing: '2px', textTransform: 'uppercase',
        transition: 'background .2s',
      }}
        onMouseEnter={e => e.currentTarget.style.background = tier.price === 'Free' ? 'rgba(255,255,255,0.06)' : `${B}20`}
        onMouseLeave={e => e.currentTarget.style.background = tier.price === 'Free' ? 'rgba(255,255,255,0.03)' : `${B}12`}
      >
        {tier.price === 'Free' ? 'Start Free' : `Get ${tier.name}`}
      </button>
    </div>
  )
}

function FAQ() {
  const [open, setOpen] = useState<number | null>(null)
  const faqs = [
    { q: 'What payment methods do you accept?', a: 'All major credit and debit cards (Visa, Mastercard, Amex) through Stripe. Crypto payment options coming soon.' },
    { q: 'Can I cancel anytime?', a: 'Yes. Cancel anytime from your settings. You keep access until the end of your billing period.' },
    { q: 'What does non-custodial mean?', a: 'We never hold your funds or private keys. Every trade is signed by your own wallet. If Surge disappeared tomorrow, your funds are safe.' },
    { q: 'What is the execution fee?', a: '0.1% on each live trade, deducted automatically from the trade output.' },
    { q: 'What is the performance fee?', a: 'Pro and Elite tiers pay 5% of monthly profits. No profit, no fee.' },
    { q: 'What is the difference between tiers?', a: 'Trader and Pro run your AI on our shared infrastructure. Elite gives you a dedicated server node running 24/7 with a custom model trained only on your data — the deepest level of personalization.' },
    { q: 'What chains are supported?', a: 'Solana and Base at launch. More chains added based on community demand.' },
    { q: 'Is there a free trial?', a: 'Yes. Every plan comes with a 7-day demo so you can experience your personal intelligence before committing.' },
  ]
  return (
    <div style={{ background: '#080b0f' }}>
      <div className="pricing-faq-section" style={{ ...section, maxWidth: 700 }}>
        <p style={{ fontSize: 15, letterSpacing: '4px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)', marginBottom: 16, ...center }}>
          FAQ
        </p>
        <h2 className="pricing-faq-heading" style={{ fontSize: 34, fontWeight: 600, color: '#fff', marginBottom: 40, letterSpacing: '-0.03em', lineHeight: 1.25, ...center }}>
          QUESTIONS & ANSWERS
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {faqs.map((f, i) => (
            <div key={i}>
              <button className="pricing-faq-question" onClick={() => setOpen(open === i ? null : i)} style={{
                width: '100%', padding: '16px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                background: 'none', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.04)',
                color: 'rgba(255,255,255,0.6)', fontSize: 16, fontWeight: 400, textAlign: 'left',
                letterSpacing: '0.3px',
              }}>
                {f.q}
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5"
                  style={{ transform: open === i ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform .2s', flexShrink: 0, marginLeft: 16 }}>
                  <path d="M3 5l4 4 4-4" />
                </svg>
              </button>
              {open === i && (
                <p style={{ padding: '12px 0 16px', fontSize: 15, color: 'rgba(255,255,255,0.3)', lineHeight: 1.7, letterSpacing: '0.2px' }}>{f.a}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function Pricing() {
  return (
    <>
      <style>{`
        @media (max-width: 768px) {
          .pricing-hero-section { padding: 60px 20px 20px !important; padding-top: 60px !important; }
          .pricing-hero-heading { font-size: 24px !important; }
          .pricing-hero-sub { font-size: 15px !important; }
          .pricing-tier-grid { grid-template-columns: 1fr !important; gap: 16px !important; }
          .pricing-tier-section { padding: 40px 16px !important; }
          .pricing-faq-section { padding: 40px 16px !important; }
          .pricing-faq-heading { font-size: 24px !important; }
          .pricing-faq-question { font-size: 14px !important; }
          .pricing-cta-section { padding: 60px 20px !important; }
          .pricing-cta-label { font-size: 14px !important; }
          .pricing-billing-note { font-size: 12px !important; }
        }
      `}</style>
      <Navbar />
      <div>
        {/* Hero with wave backdrop */}
        <div style={{ position: 'relative', overflow: 'hidden', paddingTop: 64 }}>
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: 'url(/images/wave-backdrop.png)',
            backgroundSize: 'cover', backgroundPosition: 'center bottom',
            opacity: 0.5, zIndex: 0,
          }} />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(180deg, rgba(10,14,19,0.6) 0%, rgba(10,14,19,0.3) 50%, #0a0e13 100%)',
            zIndex: 1,
          }} />
          <div className="pricing-hero-section" style={{ ...section, ...center, paddingBottom: 20, paddingTop: 100, position: 'relative', zIndex: 2 }}>
            <p style={{
              fontSize: 15, fontWeight: 400, letterSpacing: '4px', textTransform: 'uppercase',
              color: 'rgba(255,255,255,0.35)', marginBottom: 20,
            }}>
              PRICING
            </p>
            <h1 className="pricing-hero-heading" style={{ fontSize: 34, fontWeight: 600, color: '#fff', marginBottom: 12, letterSpacing: '-0.03em', lineHeight: 1.25 }}>
              CHOOSE YOUR INTELLIGENCE.
            </h1>
            <p className="pricing-hero-sub" style={{ fontSize: 17, color: 'rgba(255,255,255,0.35)', maxWidth: 520, margin: '0 auto', letterSpacing: '0.5px', lineHeight: 1.7 }}>
              Every tier includes a personal AI that learns from your trades. The higher you go, the deeper the intelligence. Try risk-free with our 7-day demo.
            </p>
          </div>
        </div>

        {/* Tier cards */}
        <div style={{ background: '#0a0e13' }}>
          <div className="pricing-tier-section" style={{ ...section, paddingTop: 20 }}>
            <div className="pricing-tier-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
              {tiers.map(t => <TierCard key={t.name} tier={t} />)}
            </div>
            <p className="pricing-billing-note" style={{ ...center, fontSize: 14, color: 'rgba(255,255,255,0.15)', marginTop: 20, letterSpacing: '0.5px' }}>
              All prices in USD. Billed monthly via credit card. 7-day demo included. Cancel anytime.
            </p>
          </div>
        </div>

        <FAQ />

        {/* Bottom CTA with portal backdrop */}
        <div style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: 'url(/images/hero-backdrop.png)',
            backgroundSize: 'cover', backgroundPosition: 'center',
            opacity: 0.35, zIndex: 0,
          }} />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(180deg, #080b0f 0%, rgba(10,14,19,0.3) 50%, #0a0e13 100%)',
            zIndex: 1,
          }} />
          <div className="pricing-cta-section" style={{ ...section, ...center, position: 'relative', zIndex: 2, padding: '100px 40px' }}>
            <p className="pricing-cta-label" style={{ fontSize: 17, fontWeight: 300, letterSpacing: '4px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 24 }}>
              YOUR INTELLIGENCE IS WAITING
            </p>
            <button style={{
              padding: '14px 48px', borderRadius: 8,
              border: `1px solid ${B}50`,
              background: `linear-gradient(135deg, ${B}18, ${B}08)`,
              color: 'rgba(255,255,255,0.8)', fontSize: 15, fontWeight: 400,
              boxShadow: `0 0 40px ${B}15`,
              letterSpacing: '3px', textTransform: 'uppercase',
            }}>
              Enter the Portal
            </button>
          </div>
        </div>
      </div>
      <Footer />
    </>
  )
}
