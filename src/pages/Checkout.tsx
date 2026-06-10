import React, { useState } from 'react';

const tiers = [
  {
    id: 'trader',
    name: 'TRADER',
    price: 70,
    tagline: 'Your personal intelligence. Live trading.',
    highlighted: false,
    features: [
      'Name your AI',
      'Live trading — Solana + Base',
      'AI coaching',
      'Strategy builder',
      'Backtester + sandbox',
      '5 strategies',
      'Trade journal',
      'Alerts',
      '0.1% execution fee',
    ],
  },
  {
    id: 'pro',
    name: 'PRO',
    price: 140,
    tagline: 'Advanced intelligence. Copy trading. Full network.',
    highlighted: true,
    features: [
      'Everything in Trader',
      'Unlimited strategies',
      'Copy trading',
      'Alpha discovery',
      'Advanced analytics',
      'Token lists',
      'Scalp builder',
      'Marketplace',
      'Priority model updates',
      'Monthly AI report',
      '0.1% + 5% performance fee',
    ],
  },
  {
    id: 'elite',
    name: 'ELITE',
    price: 250,
    tagline: 'Your own AI node. Dedicated server.',
    highlighted: false,
    features: [
      'Everything in Pro',
      'Dedicated AI node',
      'Runs 24/7',
      'Custom model',
      'Deepest personalization',
      'Private strategy memory',
      'API access',
      'First access to new models',
      'Priority support',
      '0.1% + 5% performance fee',
    ],
  },
];

const Checkout: React.FC = () => {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getUserId = (): string | null => {
    try {
      const raw = localStorage.getItem('surgeos_wallet');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed.address || null;
    } catch {
      return null;
    }
  };

  const userId = getUserId();

  const handleSubscribe = async (tier: string) => {
    if (!userId) return;
    setLoading(tier);
    setError(null);
    try {
      const res = await fetch('/api/ai/checkout/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier, user_id: userId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError('No checkout URL returned.');
      }
    } catch (e: any) {
      setError(e.message || 'Failed to create checkout session.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0e13',
        color: '#ffffff',
        fontFamily: "'Inter', sans-serif",
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px 20px',
      }}
    >
      <h1
        style={{
          fontSize: '2.4rem',
          fontWeight: 700,
          marginBottom: '12px',
          letterSpacing: '-0.5px',
        }}
      >
        Choose Your Plan
      </h1>
      <p
        style={{
          color: '#8a94a6',
          fontSize: '1.05rem',
          marginBottom: '48px',
        }}
      >
        Unlock your personal AI trading intelligence.
      </p>

      {!userId && (
        <div
          style={{
            background: 'rgba(255, 80, 80, 0.12)',
            border: '1px solid rgba(255, 80, 80, 0.3)',
            borderRadius: '10px',
            padding: '20px 32px',
            marginBottom: '36px',
            textAlign: 'center',
          }}
        >
          <p style={{ margin: 0, fontSize: '1rem', color: '#ff6b6b' }}>
            Connect your wallet first to subscribe.
          </p>
          <a
            href="/onboarding"
            style={{
              color: '#1a8fff',
              textDecoration: 'underline',
              fontSize: '0.95rem',
              marginTop: '8px',
              display: 'inline-block',
            }}
          >
            Go to Onboarding
          </a>
        </div>
      )}

      {error && (
        <div
          style={{
            background: 'rgba(255, 80, 80, 0.12)',
            border: '1px solid rgba(255, 80, 80, 0.3)',
            borderRadius: '10px',
            padding: '14px 24px',
            marginBottom: '24px',
            color: '#ff6b6b',
            fontSize: '0.95rem',
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          gap: '24px',
          flexWrap: 'wrap',
          justifyContent: 'center',
          maxWidth: '1100px',
          width: '100%',
        }}
      >
        {tiers.map((tier) => (
          <div
            key={tier.id}
            style={{
              background: tier.highlighted
                ? 'linear-gradient(135deg, rgba(26, 143, 255, 0.12), rgba(26, 143, 255, 0.04))'
                : 'rgba(255, 255, 255, 0.03)',
              border: tier.highlighted
                ? '2px solid #1a8fff'
                : '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '36px 28px',
              flex: '1 1 300px',
              maxWidth: '340px',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
            }}
          >
            {tier.highlighted && (
              <div
                style={{
                  position: 'absolute',
                  top: '-13px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: '#1a8fff',
                  color: '#fff',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '4px 16px',
                  borderRadius: '20px',
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                }}
              >
                Most Popular
              </div>
            )}

            <h2
              style={{
                fontSize: '1.1rem',
                fontWeight: 700,
                letterSpacing: '2px',
                marginBottom: '4px',
                color: tier.highlighted ? '#1a8fff' : '#ffffff',
              }}
            >
              {tier.name}
            </h2>

            <div style={{ marginBottom: '8px' }}>
              <span style={{ fontSize: '2.6rem', fontWeight: 700 }}>
                ${tier.price}
              </span>
              <span style={{ color: '#8a94a6', fontSize: '0.95rem' }}>/mo</span>
            </div>

            <p
              style={{
                color: '#8a94a6',
                fontSize: '0.9rem',
                marginBottom: '24px',
                lineHeight: 1.5,
              }}
            >
              {tier.tagline}
            </p>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 28px 0',
                flex: 1,
              }}
            >
              {tier.features.map((f, i) => (
                <li
                  key={i}
                  style={{
                    fontSize: '0.88rem',
                    color: '#c0c8d8',
                    padding: '5px 0',
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span style={{ color: '#1a8fff', fontSize: '0.75rem' }}>
                    &#10003;
                  </span>
                  {f}
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleSubscribe(tier.id)}
              disabled={!userId || loading === tier.id}
              style={{
                background: tier.highlighted
                  ? '#1a8fff'
                  : 'rgba(26, 143, 255, 0.15)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '14px 0',
                fontSize: '1rem',
                fontWeight: 600,
                cursor: userId ? 'pointer' : 'not-allowed',
                opacity: !userId ? 0.4 : 1,
                transition: 'opacity 0.2s',
              }}
            >
              {loading === tier.id ? 'Redirecting...' : 'Subscribe'}
            </button>
          </div>
        ))}
      </div>

      <p
        style={{
          color: '#5a6478',
          fontSize: '0.85rem',
          marginTop: '48px',
          textAlign: 'center',
        }}
      >
        Secure payment via Stripe. Cancel anytime.
      </p>

      <a
        href="/demo"
        style={{
          color: '#1a8fff',
          fontSize: '0.9rem',
          marginTop: '16px',
          textDecoration: 'none',
        }}
      >
        &larr; Back to Demo
      </a>
    </div>
  );
};

export default Checkout;
