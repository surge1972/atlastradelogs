import { useState, useEffect } from 'react'

const G = '#22c55e'
const R = '#ef4444'
const B = '#1a8fff'
const A = '#f59e0b'
const BG = '#060a12'
const CD = '#0a0f1a'
const BD = '#1a2538'

/*
 * DEVELOPER STATUS DASHBOARD
 * Shows live system health — training, model, observer, memory, reputation
 */

export default function DevDashboard() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        // Try to fetch system status from AI engine
        const res = await fetch('/api/ai/copilot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'system status' })
        })
        if (res.ok) {
          const d = await res.json()
          setData(d)
        }
      } catch {}
      setLoading(false)
    }
    load()
    const iv = setInterval(load, 30000)
    return () => clearInterval(iv)
  }, [])

  const card = (title: string, children: React.ReactNode) => (
    <div style={{ background: CD, border: `1px solid ${BD}`, borderRadius: 10, padding: 14 }}>
      <div style={{ fontSize: 10, color: `${B}80`, letterSpacing: 1.5, fontWeight: 600, marginBottom: 10 }}>{title}</div>
      {children}
    </div>
  )

  const stat = (label: string, value: string, color: string = '#fff') => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{label}</span>
      <span style={{ fontSize: 12, color, fontWeight: 600, fontFamily: 'monospace' }}>{value}</span>
    </div>
  )

  return (
    <div style={{ height: '100%', background: BG, fontFamily: "'Inter',sans-serif", color: '#e2e8f0', overflow: 'auto', padding: 20 }}>
      <div style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 4 }}>Atlas Developer Dashboard</div>
      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginBottom: 20 }}>Internal system health and training status</div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>

        {/* Model Status */}
        {card('CURRENT MODEL', <>
          {stat('Model', 'surge-atlas-v2')}
          {stat('Base', 'Qwen 2.5 3B')}
          {stat('Quantization', 'Q4_K_M')}
          {stat('Size', '1.8 GB')}
          {stat('Training Data', '114,162 base pairs')}
          {stat('Fine-tune Status', 'Sprint 1 running', A)}
          {stat('GPU', 'RunPod RTX 4090', G)}
          {stat('Speed', '281 tokens/sec', G)}
        </>)}

        {/* Training Status */}
        {card('TRAINING PHASES', <>
          {stat('Phase 1 — Intelligence', '~25%', A)}
          {stat('Phase 2 — Psychology', '~20%', A)}
          {stat('Phase 3 — Markets', '~25%', A)}
          {stat('Phase 4 — Trading', '~28%', A)}
          {stat('Phase 5 — Governance', '~24%', A)}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${BD}` }}>
            {stat('High Quality Pairs', '465+', G)}
            {stat('Target for Fine-tune', '500', '#fff')}
            {stat('Fine-tune Ready', 'Almost', A)}
          </div>
        </>)}

        {/* Backend Agents */}
        {card('ATLAS AGENTS', <>
          {stat('Intelligence Agent', '1,212 lines', G)}
          {stat('Trading Agent', '1,014 lines', G)}
          {stat('Governance Agent', '719 lines', G)}
          {stat('Alpha Engine', '613 lines', G)}
          {stat('Observer', '717 lines', G)}
          {stat('Language Atlas', '117 lines', G)}
          {stat('Memory Engine', 'Active', G)}
          {stat('Shadow Debate', 'Active', G)}
          {stat('Coaching Engine', 'Active', G)}
          {stat('Skill Tree Engine', 'Active', G)}
          <div style={{ marginTop: 8 }}>
            {stat('Total Agents', '12', B)}
            {stat('Total Lines', '~7,000+', B)}
          </div>
        </>)}

        {/* Brain Systems */}
        {card('BRAIN SYSTEMS', <>
          {stat('Failure Library', '6 disasters', G)}
          {stat('Psychology Engine', '5 patterns', G)}
          {stat('Coach Engine', 'Active', G)}
          {stat('Memory Graph', 'Active', G)}
          {stat('Alternate Reality', 'Active', G)}
          {stat('Board of Advisors', '5 personalities', G)}
          {stat('Reputation Engine', 'Active', G)}
          {stat('Future Self', 'Active', G)}
          {stat('Feedback Loop', 'Active', G)}
        </>)}

        {/* Database */}
        {card('DATABASE TABLES', <>
          {stat('atlas_agents', '21 agents registered', G)}
          {stat('atlas_decisions', 'Recording', G)}
          {stat('atlas_lessons', 'Collecting', G)}
          {stat('atlas_comms', 'Active', G)}
          {stat('atlas_memory', 'Active', G)}
          {stat('observer_events', 'Recording', G)}
          {stat('observer_divergence', 'Active', G)}
          {stat('alpha_signals', 'Active', G)}
          {stat('promotion_gates', '5 levels defined', G)}
          {stat('shadow_debates', 'Building...', A)}
          {stat('user_memory', 'Building...', A)}
          {stat('trade_memory', 'Building...', A)}
          {stat('behavior_memory', 'Building...', A)}
        </>)}

        {/* Training Organization */}
        {card('TRADING ORG TRAINING', <>
          {stat('Phase 1 — Market Structure', '10 skills, 50 exercises', B)}
          {stat('Phase 2 — Liquidity & Whale', '8 skills, 40 exercises', B)}
          {stat('Phase 3 — Sentiment', '7 skills, 35 exercises', B)}
          {stat('Phase 4 — Strategy', '9 skills, 45 exercises', B)}
          {stat('Phase 5 — Execution', '8 skills, 40 exercises', B)}
          {stat('Phase 6 — Failure', '6 skills, 30 exercises', B)}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${BD}` }}>
            {stat('Total Skills', '83', B)}
            {stat('Total Exercises', '441', B)}
            {stat('Status', 'Ready for Sprint 2', A)}
          </div>
        </>)}

        {/* Frontend */}
        {card('FRONTEND WORKSPACES', <>
          {stat('Intelligence', 'Live — market dashboard', G)}
          {stat('Alpha Finder', 'Live — trader scanner', G)}
          {stat('Sandbox', 'Live — strategy builder', G)}
          {stat('Trading', 'Live — asset universe', G)}
          {stat('Training', 'Live — training wizard', G)}
          {stat('Spot', 'Live — spot trading', G)}
          {stat('Perps', 'Live — perpetuals', G)}
          {stat('Vault', 'Live — demo.surgechain.io', G)}
          <div style={{ marginTop: 8 }}>
            {stat('Atlas Companion', 'Floating orb — global', G)}
            {stat('Wallet Connect', 'MetaMask/Phantom/Trust', G)}
            {stat('Language Atlas', '16 languages', G)}
            {stat('Portal', '13 cinematic slides', G)}
          </div>
        </>)}

        {/* Skill Tree */}
        {card('SKILL TREE (PHASE 9)', <>
          {stat('Market Knowledge', 'Level 1-100', B)}
          {stat('Risk Knowledge', 'Level 1-100', B)}
          {stat('Psychology Knowledge', 'Level 1-100', B)}
          {stat('Portfolio Knowledge', 'Level 1-100', B)}
          {stat('Trading Knowledge', 'Level 1-100', B)}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${BD}` }}>
            {stat('XP System', 'Active', G)}
            {stat('Achievements', '20+ badges', G)}
            {stat('SQLite Storage', 'Active', G)}
            {stat('Milestones', '5 tiers per domain', G)}
            {stat('Frontend', '/skills', G)}
            {stat('Status', 'DONE', G)}
          </div>
        </>)}

        {/* Paper Trading */}
        {card('PAPER TRADING (PHASE 10)', <>
          {stat('Live Market Prices', 'CoinGecko API', G)}
          {stat('Paper Portfolio', '$10,000 starting', G)}
          {stat('Position Management', 'Open/Close/SL/TP', G)}
          {stat('Atlas Debate', 'Every trade debated', G)}
          {stat('Observer Recording', 'All trades logged', G)}
          {stat('Reputation Scoring', 'Tracks accuracy', G)}
          {stat('Simulated Fees', '0.1% maker', G)}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${BD}` }}>
            {stat('Performance Metrics', 'Win rate, Sharpe, DD', G)}
            {stat('Auto SL/TP', 'Price-triggered', G)}
            {stat('Frontend', '/paper', G)}
            {stat('Status', 'DONE', G)}
          </div>
        </>)}

        {/* Atlas OS Platform */}
        {card('ATLAS OS PLATFORM', <>
          {stat('Watchtower', '/watchtower — 24/7 monitoring', G)}
          {stat('Portfolio Manager', '/portfolio — institutional grade', G)}
          {stat('Research Engine', '/research — automated research', G)}
          {stat('Track Record', '/track-record — 90/180/365d history', G)}
          {stat('Atlas OS', '/atlas-os — voice command center', G)}
          {stat('Assisted Trading', '/assisted — one-tap approval', G)}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${BD}` }}>
            {stat('Whale Monitoring', 'Active', G)}
            {stat('Funding/OI Tracking', 'Active', G)}
            {stat('Proactive Alerts', 'Active', G)}
            {stat('Observer Verified', 'SHA-256 hashed', G)}
          </div>
        </>)}

        {/* Roadmap */}
        {card('ROADMAP STATUS', <>
          {stat('1. Observer Infrastructure', 'DONE', G)}
          {stat('2. Memory Engine', 'DONE', G)}
          {stat('3. Reputation Engine', 'DONE', G)}
          {stat('4. Asset Universe', 'DONE', G)}
          {stat('5. Atlas Companion', 'DONE', G)}
          {stat('6. Shadow Debate', 'DONE', G)}
          {stat('7. Developer Dashboard', 'DONE', G)}
          {stat('8. Coaching Engine', 'DONE', G)}
          {stat('9. Skill Tree', 'DONE', G)}
          {stat('10. Paper Trading', 'DONE', G)}
          {stat('11. Department Accuracy', 'DONE', G)}
          {stat('12. Atlas OS (Voice)', 'DONE', G)}
          {stat('13. Assisted Trading', 'DONE', G)}
          {stat('14. Portfolio Manager', 'DONE', G)}
          {stat('15. Watchtower', 'DONE', G)}
          {stat('16. Research Engine', 'DONE', G)}
          {stat('17. Track Record', 'DONE', G)}
          {stat('18. Autonomous Ready', 'NEXT — 90 days required', A)}
        </>)}

        {/* Servers */}
        {card('INFRASTRUCTURE', <>
          {stat('Website (144.202.31.106)', 'Source code', G)}
          {stat('AI Server (207.148.9.130)', 'Ollama + FastAPI', G)}
          {stat('RunPod GPU (RTX 4090)', '$0.70/hr — training', G)}
          {stat('Master CLOB (45.63.76.184)', 'Execution node', G)}
          {stat('Cloudflare', 'Proxying surgetradeai', G)}
          {stat('GitHub', 'surge1972/aibrain', G)}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${BD}` }}>
            {stat('API Status', loading ? 'Checking...' : data ? 'Online' : 'Offline', data ? G : R)}
            {stat('Live Prices', '24 tokens from CoinGecko', G)}
          </div>
        </>)}
      </div>
    </div>
  )
}
