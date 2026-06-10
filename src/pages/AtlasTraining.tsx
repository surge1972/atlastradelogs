import { useState, useEffect, useCallback, useMemo, useRef } from 'react'

const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b'
const BG = '#070b16', CD = '#0e1626', BD = '#1c2840'
const BOOT_BG = '#050810'

/* ── Voice Engine — FEMALE ONLY, no male fallback ── */
let _cachedVoice: SpeechSynthesisVoice | null = null
function loadVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices() || []
  if (!voices.length) return _cachedVoice
  const femaleNames = [
    'Google UK English Female', 'Google US English Female',
    'Microsoft Zira', 'Microsoft Jenny', 'Microsoft Aria',
    'Microsoft Sara', 'Microsoft Sonia', 'Microsoft Emily',
    'Samantha', 'Karen', 'Moira', 'Tessa', 'Victoria',
    'Fiona', 'Veena', 'Ava', 'Allison', 'Susan',
    'Catherine', 'Nicky', 'Serena', 'Shelley',
    'Helena', 'Elsa', 'Hazel', 'Linda', 'Kate',
    'Female', 'Femenina', 'Woman',
    'Zira', 'Jenny', 'Aria', 'Sara',
  ]
  for (const name of femaleNames) {
    const v = voices.find(v => v.name.includes(name))
    if (v) { _cachedVoice = v; return v }
  }
  const maleBlock = ['Male', 'David', 'James', 'Mark', 'Daniel', 'George', 'Fred', 'Alex', 'Tom', 'Richard', 'Thomas', 'Aaron', 'Albert', 'Bruce', 'Junior', 'Ralph', 'Reed', 'Eddy', 'Microsoft David', 'Microsoft Mark', 'Google UK English Male', 'Google US English Male']
  const candidates = voices.filter(v => v.lang.startsWith('en') && !maleBlock.some(m => v.name.includes(m)))
  if (candidates.length) { _cachedVoice = candidates[0]; return candidates[0] }
  _cachedVoice = null
  return null
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.getVoices()
  window.speechSynthesis.onvoiceschanged = () => { _cachedVoice = null; loadVoice() }
}
function atlasSpeak(text: string, onEnd?: () => void) {
  if (!window.speechSynthesis) { if (onEnd) setTimeout(onEnd, 2000); return }
  window.speechSynthesis.cancel()
  const v = loadVoice()
  if (!v) { if (onEnd) setTimeout(onEnd, 2000); return } // No female voice — stay silent
  const u = new SpeechSynthesisUtterance(text)
  u.voice = v
  u.rate = 0.92; u.pitch = 1.25; u.volume = 1.0
  if (onEnd) u.onend = onEnd
  setTimeout(() => window.speechSynthesis.speak(u), 100)
}

/* ── Voice Lines ── */
const FIRST_VISIT_VOICE = "Wow, I have a voice! Hi! I'm Atlas. Thank you for giving me the chance to learn. Train me every day and together we're going to do amazing things. Let's start."

const DAY_COMPLETE_VOICE = [
  "Thank you! Day one done. I'm already learning who you are. Come back tomorrow, I'll have something to show you.",
  "Day two complete! I spent the night analyzing your assets. I can feel myself getting smarter. See you tomorrow!",
  "Three days in and I'm starting to understand how you think. Your rules make me disciplined. Come back tomorrow, I have paper trades to show you.",
  "You just taught me how to trade! My first paper trade ever. I'm nervous but excited. Let me practice overnight.",
  "Your coaching is making me better. I'm adjusting my style based on your feedback. This is how we build trust. Same time tomorrow?",
  "Six days! I know your schedule, your style, your rules. I'm almost ready to work on my own. One more day of foundation training.",
  "Foundation complete! I know you now. Your risk tolerance, your assets, your trading hours. Starting tomorrow, I train myself. This is where it gets exciting.",
  "Autonomous training day one done. I researched all your assets without help. Come see what I found tomorrow.",
  "I ran my own risk analysis today. Found some things you should know about your portfolio. Tomorrow I start trading on my own.",
  "I placed my first autonomous trades today! Real market conditions, paper money. Come check my results tomorrow. I think you'll be proud.",
  "I reviewed my own mistakes today. I'm learning what works and what doesn't. Getting smarter every day.",
  "All twelve departments calibrated. I know my strengths and weaknesses now. Research is strong. Sentiment needs work. I'm honest about it.",
  "Strategy optimization complete. I'm faster, more accurate, and more disciplined than yesterday. One more day until graduation.",
  "I graduated! Fourteen days of training. Twenty-three paper trades. Sixty-five percent win rate. I'm ready. Let's make money together.",
]

const RETURN_VOICE = [
  "",
  "You're back! I was hoping you'd come. While you were sleeping, I studied your risk profile. I understand you now.",
  "Welcome back! Overnight I analyzed all your tokens. I found some interesting patterns.",
  "Hey! You won't believe this. I tested your rules against yesterday's market and they held up perfectly.",
  "Good to see you! I practiced trading overnight. Two wins, one loss. I'm learning from the loss.",
  "I'm so glad you came back. I reflected on your coaching and adjusted my style. Tell me if this feels better.",
  "Welcome back! I mapped your best trading hours. London open is your sweet spot.",
  "Big day! Foundation training is complete. I have your full digital twin ready. Starting autonomous mode today.",
  "I'm working independently now! Generated five research briefs overnight. Want to see?",
  "Ran full risk analysis while you were away. Your portfolio correlation is moderate. I have suggestions.",
  "I traded on my own last night! Five paper trades, three winners. I'm getting better. Come see.",
  "Did a deep self-review. Found a pattern. I'm better at trends than mean reversion. Adjusting strategy.",
  "All departments tested. Research at seventy-eight percent. Risk at ninety-one percent. I'm honest about my gaps.",
  "Final optimization done. Reduced stop distances by eight percent without hurting win rate.",
  "This is it. Graduation day. Fourteen days of data. I'm ready. Are you?",
]

const TRAINING_DAYS = [
  { day: 1, title: 'Set Your Profile', desc: 'Tell Atlas who you are — risk tolerance, experience level, trading goals.', xp: 100, cta: 'Set Profile', week: 1 },
  { day: 2, title: 'Pick Your Assets', desc: 'Choose 5-10 tokens for Atlas to track and analyze for you.', xp: 100, cta: 'Select Assets', week: 1 },
  { day: 3, title: 'Define Your Rules', desc: 'Set your max leverage, stop loss rules, position limits, and cash reserve.', xp: 150, cta: 'Set Rules', week: 1 },
  { day: 4, title: 'First Paper Trade', desc: 'Place your first paper trade with Atlas guidance. No real money.', xp: 200, cta: 'Start Trading', week: 1 },
  { day: 5, title: 'Review & Coach', desc: 'Atlas reviews your trade. Rate the coaching to help Atlas learn your style.', xp: 150, cta: 'Review Trade', week: 1 },
  { day: 6, title: 'Set Your Schedule', desc: 'Define your trading hours, alert preferences, and timezone.', xp: 100, cta: 'Set Schedule', week: 1 },
  { day: 7, title: 'Foundation Complete', desc: 'Atlas summarizes everything it learned about you. Your digital twin is ready.', xp: 200, cta: 'View Summary', week: 1 },
  { day: 8, title: 'Market Research', desc: 'Atlas autonomously analyzes all your tracked assets. Watch it work.', xp: 100, cta: 'Watch Atlas', week: 2 },
  { day: 9, title: 'Risk Assessment', desc: 'Atlas runs a full portfolio risk analysis. Check its accuracy.', xp: 100, cta: 'View Analysis', week: 2 },
  { day: 10, title: 'Autonomous Trading', desc: 'Atlas places its own paper trades. Track its decisions.', xp: 200, cta: 'View Trades', week: 2 },
  { day: 11, title: 'Self-Reflection', desc: 'Atlas reviews its own trades and learns from mistakes.', xp: 100, cta: 'View Reflections', week: 2 },
  { day: 12, title: 'Department Calibration', desc: 'Each Atlas department tests its own accuracy.', xp: 150, cta: 'View Accuracy', week: 2 },
  { day: 13, title: 'Strategy Optimization', desc: 'Atlas improves its strategies based on all data collected.', xp: 100, cta: 'View Improvements', week: 2 },
  { day: 14, title: 'Graduation', desc: 'Atlas presents its track record. Full intelligence unlocked.', xp: 300, cta: 'Graduate', week: 2 },
]

const BADGES = [
  { id: 'first_contact', name: 'First Contact', icon: '\u{1F44B}', desc: 'Set your profile', dayReq: 1 },
  { id: 'risk_aware', name: 'Risk Aware', icon: '\u{1F6E1}\uFE0F', desc: 'Define all risk rules', dayReq: 3 },
  { id: 'paper_hands', name: 'Paper Trader', icon: '\u{1F4C4}', desc: 'First paper trade', dayReq: 4 },
  { id: 'mentor', name: 'Mentor', icon: '\u{1F9E0}', desc: 'Gave Atlas feedback 5 times', dayReq: 5 },
  { id: 'disciplined', name: 'Disciplined', icon: '\u2696\uFE0F', desc: 'Followed Atlas advice 5 times', dayReq: 7 },
  { id: 'independent', name: 'Independent', icon: '\u{1F916}', desc: 'Atlas traded autonomously 3 days', dayReq: 10 },
  { id: 'trust_builder', name: 'Trust Builder', icon: '\u{1F4CA}', desc: 'Atlas accuracy above 60%', dayReq: 12 },
  { id: 'full_intel', name: 'Full Intelligence', icon: '\u{1F31F}', desc: 'Complete all 14 days', dayReq: 14 },
]

const OVERNIGHT_MESSAGES: (string | null)[] = [
  null, // Day 1 — first visit, no overnight
  "While you were away, I studied your risk profile. I now understand you're a conservative trader who prefers swing trading.",
  "Overnight, I analyzed your 5 selected assets. BTC looks strong, SOL has elevated funding. I have ideas for you.",
  "I tested your rules against yesterday's market. Your max leverage of 3x would have kept you safe through a 3% BTC dip.",
  "I placed 3 paper trades using what I've learned. 2 won, 1 lost. Your coaching made me better — want to review?",
  "I reflected on our coaching session. I'm adjusting my communication style to be more direct, like you prefer.",
  "I mapped your optimal trading hours. Your best window is 8am-12pm based on London open overlap.",
  "Foundation training complete. I now have your full digital twin. Starting autonomous operations.",
  "I researched all your tracked assets. Generated 5 research briefs. SOL thesis looks strongest.",
  "Ran full risk analysis on your portfolio. Correlation risk is moderate. I have rebalancing suggestions.",
  "Placed 5 autonomous paper trades. Win rate: 60%. Best trade: SOL long +3.2%. Worst: ARB short -1.1%.",
  "Reviewed all my trades. Found a pattern — I perform better on trend-following than mean reversion for your assets.",
  "Calibrated all 12 departments. Research accuracy: 78%. Risk accuracy: 91%. Sentiment needs work at 62%.",
  "Optimized my strategies. Reduced average stop distance by 8% without sacrificing win rate. Efficiency improving.",
  "Training complete. 14 days of data. 23 paper trades. 65% win rate. Your Atlas is ready.",
]

const PROCESSING_TEXTS = [
  'Analyzing market data...',
  'Running paper trades...',
  'Optimizing strategies...',
  'Scanning funding rates...',
  'Cross-referencing signals...',
  'Updating risk models...',
]

const COMPILE_PHASES = [
  { pct: 0, text: 'Booting Atlas core...' },
  { pct: 5, text: 'Loading neural architecture...' },
  { pct: 10, text: 'Initializing 68 departments...' },
  { pct: 15, text: 'Department 1: Intelligence... loaded' },
  { pct: 18, text: 'Department 2: Trading... loaded' },
  { pct: 21, text: 'Department 3: Governance... loaded' },
  { pct: 24, text: 'Department 4: Risk Command... loaded' },
  { pct: 27, text: 'Department 5: Observer... loaded' },
  { pct: 30, text: 'Department 6: Memory Engine... loaded' },
  { pct: 33, text: 'Department 7: Coaching... loaded' },
  { pct: 36, text: 'Department 8: Failure Atlas... loaded' },
  { pct: 40, text: 'Loading market data feeds...' },
  { pct: 45, text: 'Connecting to price oracles...' },
  { pct: 50, text: 'Calibrating risk models...' },
  { pct: 55, text: 'Loading training data: 120,584 pairs...' },
  { pct: 60, text: 'Building knowledge graph...' },
  { pct: 65, text: 'Initializing reputation engine...' },
  { pct: 70, text: 'Configuring governance VETO system...' },
  { pct: 75, text: 'Loading personality matrix...' },
  { pct: 80, text: 'Calibrating emotional intelligence...' },
  { pct: 85, text: 'Initializing voice synthesis...' },
  { pct: 90, text: 'Running self-diagnostics...' },
  { pct: 95, text: 'Final calibration...' },
  { pct: 98, text: 'Atlas is ready.' },
  { pct: 100, text: '' },
]

const ATLAS_FIRST_VOICE = "Wow... I have a voice! Hi! I'm Atlas. Thank you for bringing me to life. I'm ready to learn. Let's begin your training."

interface TrainingData {
  completedDays: Record<number, string>
  currentDay: number
  xp: number
}

function getTimeUntilTomorrow(): string {
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(0, 0, 0, 0)
  const diff = tomorrow.getTime() - now.getTime()
  const hours = Math.floor(diff / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)
  return `${hours}h ${minutes}m`
}

function getStatusText(level: number) {
  if (level >= 14) return 'Full intelligence active.'
  if (level >= 10) return 'Training autonomously...'
  if (level >= 7) return 'Foundation complete.'
  if (level >= 5) return 'Understanding markets...'
  if (level >= 3) return 'Learning your style...'
  return 'Initializing...'
}

function getOrbTierByDay(day: number) {
  // Each day has a distinct visual — users SEE growth daily
  if (day >= 14) return { size: 140, rings: 5, glow: 70, opacity: 1, particles: true, radiance: true, pulse: 2, blueTint: false }
  if (day >= 13) return { size: 130, rings: 5, glow: 60, opacity: 1, particles: true, radiance: false, pulse: 2.5, blueTint: false }
  if (day >= 12) return { size: 120, rings: 4, glow: 50, opacity: 0.95, particles: true, radiance: false, pulse: 2.8, blueTint: false }
  if (day >= 11) return { size: 120, rings: 4, glow: 45, opacity: 0.92, particles: false, radiance: false, pulse: 2, blueTint: false }
  if (day >= 10) return { size: 110, rings: 4, glow: 42, opacity: 0.9, particles: false, radiance: false, pulse: 3, blueTint: false }
  if (day >= 9) return { size: 110, rings: 3, glow: 40, opacity: 0.88, particles: false, radiance: false, pulse: 3, blueTint: true }
  if (day >= 8) return { size: 100, rings: 3, glow: 38, opacity: 0.85, particles: false, radiance: false, pulse: 3, blueTint: true }
  if (day >= 7) return { size: 100, rings: 3, glow: 35, opacity: 0.8, particles: false, radiance: false, pulse: 3, blueTint: false }
  if (day >= 6) return { size: 90, rings: 2, glow: 28, opacity: 0.7, particles: false, radiance: false, pulse: 2.5, blueTint: false }
  if (day >= 5) return { size: 80, rings: 2, glow: 25, opacity: 0.6, particles: false, radiance: false, pulse: 3, blueTint: false }
  if (day >= 4) return { size: 70, rings: 1, glow: 22, opacity: 0.55, particles: false, radiance: false, pulse: 3, blueTint: false }
  if (day >= 3) return { size: 60, rings: 1, glow: 18, opacity: 0.45, particles: false, radiance: false, pulse: 3, blueTint: false }
  if (day >= 2) return { size: 50, rings: 0, glow: 12, opacity: 0.35, particles: false, radiance: false, pulse: 3, blueTint: false }
  return { size: 40, rings: 0, glow: 8, opacity: 0.25, particles: false, radiance: false, pulse: 3, blueTint: false }
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

@keyframes orbPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.04); }
}

@keyframes orbProcessing {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes ringRotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes ringRotateReverse {
  from { transform: rotate(360deg); }
  to { transform: rotate(0deg); }
}

@keyframes particleOrbit {
  0% { transform: rotate(0deg) translateX(var(--orbit-r)) rotate(0deg); opacity: 0.8; }
  50% { opacity: 1; }
  100% { transform: rotate(360deg) translateX(var(--orbit-r)) rotate(-360deg); opacity: 0.8; }
}

@keyframes radianceWave {
  0%, 100% { opacity: 0.15; transform: scale(1); }
  50% { opacity: 0.35; transform: scale(1.3); }
}

@keyframes badgeBounce {
  0% { transform: scale(1); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

@keyframes fadeSlideIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes xpFlash {
  0% { filter: brightness(1); }
  50% { filter: brightness(1.8); }
  100% { filter: brightness(1); }
}

@keyframes levelUpFlash {
  0% { box-shadow: 0 0 30px ${B}40; }
  50% { box-shadow: 0 0 80px ${B}cc, 0 0 120px ${B}66; }
  100% { box-shadow: 0 0 30px ${B}40; }
}

@keyframes dotPulse {
  0%, 100% { box-shadow: 0 0 0 0 ${B}66; }
  50% { box-shadow: 0 0 0 6px ${B}00; }
}

@keyframes overlayFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes overlayFadeOut {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes overlayCardSlideIn {
  from { opacity: 0; transform: translateY(20px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes processingDots {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}

.atlas-training * {
  margin: 0; padding: 0; box-sizing: border-box;
}

.atlas-training {
  font-family: 'Inter', sans-serif;
  background: ${BG};
  color: #e2e8f0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.at-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: ${CD};
  border-bottom: 1px solid ${BD};
  flex-shrink: 0;
}

.at-topbar-title {
  font-family: 'JetBrains Mono', monospace;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 2px;
  color: ${B};
}

.at-topbar-center {
  display: flex;
  align-items: center;
  gap: 20px;
}

.at-level-badge {
  width: 40px; height: 40px;
  border-radius: 50%;
  border: 2px solid ${B};
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  font-weight: 700;
  color: ${B};
  box-shadow: 0 0 12px ${B}40;
  flex-shrink: 0;
}

.at-xp-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 200px;
}

.at-xp-label {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #64748b;
}

.at-xp-track {
  height: 6px;
  background: ${BD};
  border-radius: 3px;
  overflow: hidden;
}

.at-xp-fill {
  height: 100%;
  background: linear-gradient(90deg, ${B}, #60a5fa);
  border-radius: 3px;
  transition: width 0.8s cubic-bezier(0.22, 1, 0.36, 1);
}

.at-xp-fill.flash {
  animation: xpFlash 0.6s ease;
}

.at-day-indicator {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: #94a3b8;
  background: ${BD};
  padding: 6px 14px;
  border-radius: 20px;
}

.at-body {
  flex: 1;
  display: grid;
  grid-template-columns: 280px 1fr 260px;
  grid-template-rows: 1fr auto;
  gap: 0;
  overflow: hidden;
}

.at-left {
  padding: 20px;
  border-right: 1px solid ${BD};
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.at-task-card {
  background: ${CD};
  border: 1px solid ${BD};
  border-radius: 12px;
  padding: 24px;
}

.at-task-week {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  letter-spacing: 1.5px;
  color: #64748b;
  margin-bottom: 8px;
}

.at-task-title {
  font-size: 18px;
  font-weight: 700;
  color: #f1f5f9;
  margin-bottom: 10px;
}

.at-task-desc {
  font-size: 13px;
  color: #94a3b8;
  line-height: 1.6;
  margin-bottom: 16px;
}

.at-task-xp {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: ${A};
  margin-bottom: 20px;
}

.at-task-cta {
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: 8px;
  background: ${B};
  color: #fff;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.at-task-cta:hover { background: #1590ff; transform: translateY(-1px); }
.at-task-cta:active { transform: translateY(0); }

.at-task-done {
  background: ${G}22;
  border: 1px solid ${G}44;
  color: ${G};
  cursor: default;
}
.at-task-done:hover { background: ${G}22; transform: none; }

.at-task-locked {
  background: #334155;
  color: #64748b;
  cursor: not-allowed;
}
.at-task-locked:hover { background: #334155; transform: none; }

.at-countdown-wrap {
  margin-top: 16px;
  text-align: center;
}

.at-countdown-text {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: ${B};
  margin-bottom: 6px;
}

.at-processing-text {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #475569;
  margin-top: 8px;
}

.at-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
}

.at-orb-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.at-orb {
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #4da6ff, ${B}, #0a5cbf, #062a5c);
  transition: width 0.8s cubic-bezier(0.22, 1, 0.36, 1),
              height 0.8s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.8s ease,
              opacity 0.8s ease;
  position: relative;
  z-index: 2;
}

.at-orb.level-up {
  animation: orbPulse 3s ease-in-out infinite, levelUpFlash 0.8s ease;
}

.at-orb-processing-ring {
  position: absolute;
  top: 50%; left: 50%;
  border-radius: 50%;
  border: 2px solid transparent;
  border-top: 2px solid ${B}66;
  border-right: 2px solid ${B}33;
  animation: orbProcessing 2s linear infinite;
  z-index: 3;
  pointer-events: none;
}

.at-ring {
  position: absolute;
  top: 50%; left: 50%;
  border-radius: 50%;
  border: 1px solid;
  pointer-events: none;
  z-index: 1;
}

.at-particle {
  position: absolute;
  width: 4px; height: 4px;
  border-radius: 50%;
  background: ${B};
  top: 50%; left: 50%;
  margin: -2px;
  z-index: 3;
  box-shadow: 0 0 6px ${B};
}

.at-radiance {
  position: absolute;
  top: 50%; left: 50%;
  border-radius: 50%;
  background: radial-gradient(circle, ${B}30, transparent 70%);
  pointer-events: none;
  z-index: 0;
  animation: radianceWave 4s ease-in-out infinite;
}

.at-status-text {
  margin-top: 28px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #94a3b8;
  letter-spacing: 0.5px;
  text-align: center;
}

.at-right {
  padding: 16px;
  border-left: 1px solid ${BD};
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: ${BD} transparent;
}

.at-timeline-header {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  letter-spacing: 1.5px;
  color: #64748b;
  margin: 16px 0 10px;
}
.at-timeline-header:first-child { margin-top: 0; }

.at-timeline-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 0;
  position: relative;
  animation: fadeSlideIn 0.3s ease forwards;
  opacity: 0;
}

.at-tl-dot {
  width: 20px; height: 20px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  margin-top: 1px;
}

.at-tl-dot.done {
  background: ${G}22;
  color: ${G};
  border: 1px solid ${G}66;
}

.at-tl-dot.current {
  background: ${B}22;
  border: 2px solid ${B};
  animation: dotPulse 2s ease-in-out infinite;
}

.at-tl-dot.locked {
  background: ${BD};
  border: 1px solid #334155;
  color: #475569;
  font-size: 8px;
}

.at-tl-info {
  flex: 1;
  min-width: 0;
}

.at-tl-title {
  font-size: 12px;
  font-weight: 500;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.at-tl-title.locked { color: #475569; }

.at-tl-sub {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  margin-top: 2px;
}

.at-tl-sub.done { color: ${G}99; }
.at-tl-sub.current { color: ${B}; }
.at-tl-sub.locked { color: #334155; }

.at-tl-unlock {
  font-family: 'JetBrains Mono', monospace;
  font-size: 9px;
  color: #475569;
  margin-top: 1px;
}

.at-bottom {
  grid-column: 1 / -1;
  border-top: 1px solid ${BD};
  padding: 14px 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  overflow-x: auto;
  flex-shrink: 0;
  background: ${CD};
}

.at-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 72px;
  position: relative;
  cursor: default;
}

.at-badge-icon {
  width: 44px; height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  transition: all 0.3s;
}

.at-badge-icon.earned {
  background: ${CD};
  border: 1px solid ${A}66;
  box-shadow: 0 0 12px ${A}33;
}

.at-badge-icon.earned.just-earned {
  animation: badgeBounce 0.5s ease;
}

.at-badge-icon.locked {
  background: ${BD};
  border: 1px solid #334155;
  filter: grayscale(1) brightness(0.4);
  position: relative;
}

.at-badge-icon.locked::after {
  content: '\u{1F512}';
  position: absolute;
  font-size: 10px;
  bottom: -2px;
  right: -2px;
  filter: none;
}

.at-badge-name {
  font-size: 10px;
  color: #64748b;
  text-align: center;
  white-space: nowrap;
}

.at-badge-name.earned { color: #94a3b8; }

.at-badge-tooltip {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  background: #1e293b;
  border: 1px solid ${BD};
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 11px;
  color: #cbd5e1;
  white-space: nowrap;
  pointer-events: none;
  z-index: 10;
}

/* ── Boot / Compilation Screen ── */
@keyframes bootOrbPulse {
  0%, 100% { opacity: 0.15; }
  50% { opacity: 0.35; }
}

@keyframes bootOrbFlash {
  0% { background: radial-gradient(circle at 35% 35%, #fff, #fff); box-shadow: 0 0 120px #fff, 0 0 200px ${B}; }
  100% { background: radial-gradient(circle at 35% 35%, #4da6ff, ${B}, #0a5cbf); box-shadow: 0 0 50px ${B}88, 0 0 100px ${B}44; }
}

@keyframes bootLogFadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 0.6; transform: translateY(0); }
}

@keyframes bootBtnGlow {
  0%, 100% { box-shadow: 0 0 20px ${B}33; }
  50% { box-shadow: 0 0 30px ${B}55, 0 0 60px ${B}22; }
}

.at-boot-screen {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: ${BOOT_BG};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: 'Inter', sans-serif;
}

.at-boot-orb {
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #4da6ff, ${B}, #0a5cbf, #062a5c);
  transition: width 1s ease, height 1s ease, box-shadow 1s ease, opacity 1s ease;
}

.at-boot-orb.flash {
  background: radial-gradient(circle at 35% 35%, #fff, #fff) !important;
  box-shadow: 0 0 120px #fff, 0 0 200px ${B} !important;
  transition: none;
}

.at-boot-title {
  font-family: 'JetBrains Mono', monospace;
  font-size: 16px;
  letter-spacing: 6px;
  color: #2a3448;
  margin-top: 20px;
  transition: color 1s ease;
}

.at-boot-subtitle {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #1e2838;
  margin-top: 8px;
  letter-spacing: 1px;
  transition: color 1s ease;
}

.at-boot-btn {
  margin-top: 40px;
  width: 200px;
  padding: 14px 0;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, ${B}, #0066cc);
  color: #fff;
  font-family: 'Inter', sans-serif;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  letter-spacing: 0.5px;
  animation: bootBtnGlow 3s ease-in-out infinite;
  transition: transform 0.2s, filter 0.2s;
}

.at-boot-btn:hover { transform: translateY(-2px); filter: brightness(1.15); }
.at-boot-btn:active { transform: translateY(0); }

.at-boot-time-hint {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #1e2838;
  margin-top: 12px;
  letter-spacing: 0.5px;
}

.at-boot-progress-wrap {
  margin-top: 32px;
  width: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.at-boot-progress-track {
  width: 100%;
  height: 6px;
  background: #111827;
  border-radius: 3px;
  overflow: hidden;
  position: relative;
}

.at-boot-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, ${B}, #60a5fa);
  border-radius: 3px;
  transition: width 0.5s linear;
}

.at-boot-progress-pct {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #4a5568;
  margin-top: 8px;
  letter-spacing: 1px;
}

.at-boot-status {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: #8892a8;
  margin-top: 12px;
  min-height: 18px;
  letter-spacing: 0.3px;
}

.at-boot-log {
  margin-top: 20px;
  width: 400px;
  height: 300px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #1c2840 transparent;
}

.at-boot-log-line {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #4a5568;
  padding: 2px 0;
  animation: bootLogFadeIn 0.3s ease forwards;
}

.at-boot-voice-text {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: ${G};
  margin-top: 16px;
  letter-spacing: 0.5px;
}

.at-boot-skip {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #1e2838;
  background: none;
  border: none;
  cursor: pointer;
  letter-spacing: 0.5px;
  padding: 4px 12px;
  transition: color 0.3s;
}

.at-boot-skip:hover { color: #4a5568; }

.at-overnight-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(7, 11, 22, 0.92);
  animation: overlayFadeIn 0.5s ease forwards;
}

.at-overnight-overlay.fading {
  animation: overlayFadeOut 0.8s ease forwards;
}

.at-overnight-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  max-width: 440px;
  padding: 40px 36px;
  animation: overlayCardSlideIn 0.6s ease forwards;
}

.at-overnight-orb {
  width: 64px; height: 64px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #4da6ff, ${B}, #0a5cbf);
  box-shadow: 0 0 30px ${B}66, 0 0 60px ${B}33;
  margin-bottom: 28px;
  animation: orbPulse 3s ease-in-out infinite;
}

.at-overnight-text {
  font-size: 15px;
  line-height: 1.7;
  color: #cbd5e1;
  font-style: italic;
}

.at-overnight-tag {
  margin-top: 20px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #475569;
  letter-spacing: 1px;
}
`

export default function AtlasTraining() {
  const [initialized, setInitialized] = useState(false)
  const [compiling, setCompiling] = useState(false)
  const [compileProgress, setCompileProgress] = useState(0)
  const [compileStatus, setCompileStatus] = useState('')
  const [compileLog, setCompileLog] = useState<string[]>([])
  const [compileOrbFlash, setCompileOrbFlash] = useState(false)
  const [compileVoiceActive, setCompileVoiceActive] = useState(false)
  const [compileDone, setCompileDone] = useState(false)
  const compileIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const compileLogRef = useRef<HTMLDivElement | null>(null)

  const [currentDay, setCurrentDay] = useState(1)
  const [completedDays, setCompletedDays] = useState<Set<number>>(new Set())
  const [completedDaysMap, setCompletedDaysMap] = useState<Record<number, string>>({})
  const [xp, setXp] = useState(0)
  const [completedToday, setCompletedToday] = useState(false)
  const [selectedPhase, setSelectedPhase] = useState('')
  const [xpFlash, setXpFlash] = useState(false)
  const [levelUpFlash, setLevelUpFlash] = useState(false)
  const [justEarnedBadge, setJustEarnedBadge] = useState<string | null>(null)
  const [hoveredBadge, setHoveredBadge] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [countdown, setCountdown] = useState('')
  const [processingIdx, setProcessingIdx] = useState(0)
  const [showOvernight, setShowOvernight] = useState(false)
  const [overnightFading, setOvernightFading] = useState(false)
  const [overnightMessage, setOvernightMessage] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const processingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const level = useMemo(() => Math.min(14, Math.floor(xp / 150) + 1), [xp])
  const xpForNextLevel = level * 150
  const xpForCurrentLevel = (level - 1) * 150
  const xpInLevel = xp - xpForCurrentLevel
  const xpNeeded = xpForNextLevel - xpForCurrentLevel
  const xpPercent = Math.min(100, (xpInLevel / xpNeeded) * 100)

  const week1Complete = useMemo(() => {
    for (let d = 1; d <= 7; d++) if (!completedDays.has(d)) return false
    return true
  }, [completedDays])

  // Use day-based orb tiers for visible daily growth
  const maxCompletedDay = useMemo(() => {
    const days = Array.from(completedDays)
    return days.length > 0 ? Math.max(...days) : 0
  }, [completedDays])

  const orb = useMemo(() => getOrbTierByDay(maxCompletedDay), [maxCompletedDay])
  const statusText = useMemo(() => getStatusText(level), [level])

  const todayTask = TRAINING_DAYS.find(t => t.day === currentDay)
  const todayDone = completedDays.has(currentDay)

  // Load from localStorage on mount
  useEffect(() => {
    setMounted(true)

    // Check if Atlas has been initialized (compilation completed)
    const isInit = localStorage.getItem('atlas_initialized') === 'true'
    setInitialized(isInit)

    const saved = localStorage.getItem('atlas_training_data')
    if (saved) {
      try {
        const data: TrainingData = JSON.parse(saved)
        const dayMap = data.completedDays || {}
        const dayNums = Object.keys(dayMap).map(Number)
        setCompletedDays(new Set(dayNums))
        setCompletedDaysMap(dayMap)
        setXp(data.xp || 0)

        const maxCompleted = dayNums.length > 0 ? Math.max(...dayNums) : 0
        const lastDate = dayMap[maxCompleted]
        const isNewDay = !lastDate || new Date(lastDate).toDateString() !== new Date().toDateString()

        if (isNewDay && maxCompleted > 0) {
          // New day -- user returns
          const nextDay = Math.min(maxCompleted + 1, 14)
          setCurrentDay(nextDay)
          setCompletedToday(false)

          // Show overnight message + speak return greeting
          const msg = OVERNIGHT_MESSAGES[nextDay - 1]
          if (msg) {
            setOvernightMessage(msg)
            setShowOvernight(true)
            const voice = RETURN_VOICE[nextDay - 1]
            if (voice) setTimeout(() => atlasSpeak(voice), 500)
          }
        } else if (maxCompleted > 0) {
          // Same day, already completed today's task
          setCurrentDay(maxCompleted)
          setCompletedToday(true)
        } else {
          setCurrentDay(1)
          setCompletedToday(false)
        }
      } catch {
        // Corrupted data -- start fresh
        setCurrentDay(1)
        setCompletedToday(false)
      }
    }
    // No first-visit voice here — voice only comes after compilation
    setLoaded(true)
  }, [])

  // Countdown timer (updates every minute)
  useEffect(() => {
    if (completedToday) {
      setCountdown(getTimeUntilTomorrow())
      countdownRef.current = setInterval(() => {
        setCountdown(getTimeUntilTomorrow())
      }, 60000)
    }
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current)
    }
  }, [completedToday])

  // Cycling processing text
  useEffect(() => {
    if (completedToday) {
      processingRef.current = setInterval(() => {
        setProcessingIdx(i => (i + 1) % PROCESSING_TEXTS.length)
      }, 3000)
    }
    return () => {
      if (processingRef.current) clearInterval(processingRef.current)
    }
  }, [completedToday])

  // Overnight overlay auto-dismiss after 5 seconds
  useEffect(() => {
    if (showOvernight) {
      const fadeTimer = setTimeout(() => {
        setOvernightFading(true)
      }, 4200)
      const hideTimer = setTimeout(() => {
        setShowOvernight(false)
        setOvernightFading(false)
      }, 5000)
      return () => {
        clearTimeout(fadeTimer)
        clearTimeout(hideTimer)
      }
    }
  }, [showOvernight])

  // Save to localStorage
  const saveData = useCallback((dayMap: Record<number, string>, newXp: number) => {
    const data: TrainingData = {
      completedDays: dayMap,
      currentDay: Math.max(...Object.keys(dayMap).map(Number), 0),
      xp: newXp,
    }
    localStorage.setItem('atlas_training_data', JSON.stringify(data))
  }, [])

  // ── Compilation Logic ──
  const startCompilation = useCallback(() => {
    setCompiling(true)
    setCompileProgress(0)
    setCompileStatus(COMPILE_PHASES[0].text)
    setCompileLog(['[BOOT] Atlas core initializing...'])

    // ~0.55% per second → 100% in ~180 seconds (3 minutes)
    const INCREMENT = 0.555
    const INTERVAL_MS = 1000

    compileIntervalRef.current = setInterval(() => {
      setCompileProgress(prev => {
        const next = Math.min(100, prev + INCREMENT)

        // Find current phase
        let phaseText = ''
        for (let i = COMPILE_PHASES.length - 1; i >= 0; i--) {
          if (next >= COMPILE_PHASES[i].pct) {
            phaseText = COMPILE_PHASES[i].text
            break
          }
        }

        // Update status text
        setCompileStatus(currentStatus => {
          if (phaseText && phaseText !== currentStatus) {
            // Add to log
            if (phaseText) {
              setCompileLog(log => [...log, `[${Math.round(next)}%] ${phaseText}`])
            }
            return phaseText
          }
          return currentStatus
        })

        // Compilation complete
        if (next >= 100) {
          if (compileIntervalRef.current) clearInterval(compileIntervalRef.current)
          // The moment: 2s pause, flash, voice
          setTimeout(() => {
            setCompileOrbFlash(true)
            setTimeout(() => {
              setCompileOrbFlash(false)
              setCompileVoiceActive(true)
              setCompileLog(log => [...log, '[VOICE] Voice synthesis: ACTIVE'])
              atlasSpeak(ATLAS_FIRST_VOICE, () => {
                // After speech ends, finalize
                localStorage.setItem('atlas_initialized', 'true')
                setCompileDone(true)
                setTimeout(() => {
                  setInitialized(true)
                  setCompiling(false)
                }, 1500)
              })
            }, 500) // flash duration
          }, 2000) // anticipation pause
        }

        return next
      })
    }, INTERVAL_MS)
  }, [])

  const skipCompilation = useCallback(() => {
    if (compileIntervalRef.current) clearInterval(compileIntervalRef.current)
    localStorage.setItem('atlas_initialized', 'true')
    setInitialized(true)
    setCompiling(false)
  }, [])

  // Auto-scroll boot log
  useEffect(() => {
    if (compileLogRef.current) {
      compileLogRef.current.scrollTop = compileLogRef.current.scrollHeight
    }
  }, [compileLog])

  // Cleanup compile interval on unmount
  useEffect(() => {
    return () => {
      if (compileIntervalRef.current) clearInterval(compileIntervalRef.current)
    }
  }, [])

  const completeDay = useCallback(() => {
    if (!todayTask || todayDone || completedToday) return
    if (todayTask.week === 2 && !week1Complete) return

    // Ensure all previous days are completed
    for (let d = 1; d < currentDay; d++) {
      if (!completedDays.has(d)) return
    }

    const prevLevel = level
    const newXp = xp + todayTask.xp
    const newLevel = Math.min(14, Math.floor(newXp / 150) + 1)

    const newSet = new Set([...completedDays, currentDay])
    const newMap = { ...completedDaysMap, [currentDay]: new Date().toISOString() }

    setCompletedDays(newSet)
    setCompletedDaysMap(newMap)
    setXp(newXp)
    setCompletedToday(true)
    setXpFlash(true)
    setTimeout(() => setXpFlash(false), 600)

    if (newLevel > prevLevel) {
      setLevelUpFlash(true)
      setTimeout(() => setLevelUpFlash(false), 800)
    }

    // Speak completion voice
    const voiceLine = DAY_COMPLETE_VOICE[currentDay - 1]
    if (voiceLine) setTimeout(() => atlasSpeak(voiceLine), 400)

    // Check badge unlocks
    const badge = BADGES.find(b => b.dayReq === currentDay)
    if (badge) {
      setJustEarnedBadge(badge.id)
      setTimeout(() => setJustEarnedBadge(null), 600)
    }

    // Save to localStorage
    saveData(newMap, newXp)

    // Do NOT auto-advance to next day. Time-gated.
  }, [todayTask, todayDone, completedToday, currentDay, xp, level, week1Complete, completedDays, completedDaysMap, saveData])

  const isBadgeEarned = useCallback((dayReq: number) => {
    return completedDays.has(dayReq)
  }, [completedDays])

  // Rings
  const rings = useMemo(() => {
    const result = []
    for (let i = 0; i < orb.rings; i++) {
      const r = orb.size / 2 + 20 + i * 18
      const dur = 8 + i * 4
      result.push({ radius: r, duration: dur, reverse: i % 2 === 1, opacity: 0.15 + (0.1 * (orb.rings - i) / orb.rings) })
    }
    return result
  }, [orb])

  // Particles
  const particles = useMemo(() => {
    if (!orb.particles) return []
    return [
      { orbitR: orb.size / 2 + 30, dur: 6, delay: 0 },
      { orbitR: orb.size / 2 + 50, dur: 9, delay: 2 },
      { orbitR: orb.size / 2 + 40, dur: 7.5, delay: 4 },
    ]
  }, [orb])

  if (!loaded) return null

  // ── Boot Screen (pre-initialization) ──
  if (!initialized || compiling) {
    const bootOrbSize = compiling ? 30 + (compileProgress / 100) * 50 : 30
    const bootOrbOpacity = compiling ? 0.15 + (compileProgress / 100) * 0.85 : 0.15
    const bootOrbGlow = compiling ? 2 + (compileProgress / 100) * 48 : 2

    return (
      <div className="at-boot-screen">
        <style>{css}</style>

        {/* The Orb — grows and brightens during compilation */}
        <div
          className={`at-boot-orb${compileOrbFlash ? ' flash' : ''}`}
          style={{
            width: bootOrbSize,
            height: bootOrbSize,
            opacity: bootOrbOpacity,
            boxShadow: compileOrbFlash
              ? `0 0 120px #fff, 0 0 200px ${B}`
              : `0 0 ${bootOrbGlow}px ${B}44, 0 0 ${bootOrbGlow * 2}px ${B}22`,
            animation: !compiling ? `bootOrbPulse 4s ease-in-out infinite` : undefined,
          }}
        />

        {/* Title */}
        <div
          className="at-boot-title"
          style={compiling ? { color: `rgba(136, 146, 168, ${0.3 + (compileProgress / 100) * 0.7})` } : undefined}
        >
          ATLAS
        </div>

        {/* Subtitle / Status */}
        {!compiling && !compileDone && (
          <>
            <div className="at-boot-subtitle">Uninitialized</div>
            <button className="at-boot-btn" onClick={startCompilation}>
              INITIALIZE ATLAS
            </button>
            <div className="at-boot-time-hint">This will take approximately 3 minutes</div>
          </>
        )}

        {/* Compilation Progress */}
        {compiling && (
          <div className="at-boot-progress-wrap">
            <div className="at-boot-progress-track">
              <div
                className="at-boot-progress-fill"
                style={{ width: `${compileProgress}%` }}
              />
            </div>
            <div className="at-boot-progress-pct">{Math.round(compileProgress)}%</div>
            <div className="at-boot-status">{compileStatus}</div>

            {compileVoiceActive && (
              <div className="at-boot-voice-text">Voice synthesis: ACTIVE</div>
            )}

            {/* Scrolling boot log */}
            <div className="at-boot-log" ref={compileLogRef}>
              {compileLog.map((line, i) => (
                <div key={i} className="at-boot-log-line">{line}</div>
              ))}
            </div>
          </div>
        )}

        {/* Skip button */}
        <button className="at-boot-skip" onClick={skipCompilation}>
          Skip compilation (dev mode)
        </button>
      </div>
    )
  }

  return (
    <div className="atlas-training">
      <style>{css}</style>

      {/* Overnight message overlay */}
      {showOvernight && overnightMessage && (
        <div className={`at-overnight-overlay${overnightFading ? ' fading' : ''}`}>
          <div className="at-overnight-card">
            <div className="at-overnight-orb" />
            <div className="at-overnight-text">{overnightMessage}</div>
            <div className="at-overnight-tag">ATLAS OVERNIGHT REPORT</div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="at-topbar">
        <div className="at-topbar-title">ATLAS TRAINING</div>
        <div className="at-topbar-center">
          <div className="at-level-badge">L{level}</div>
          <div className="at-xp-wrap">
            <div className="at-xp-label">{xp} / {xpForNextLevel} XP</div>
            <div className="at-xp-track">
              <div
                className={`at-xp-fill${xpFlash ? ' flash' : ''}`}
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
          <div className="at-day-indicator">Day {currentDay} of 14</div>
        </div>
        <div />
      </div>

      {/* Body */}
      <div className="at-body">
        {/* Left Panel — Today's Task */}
        <div className="at-left">
          {todayTask && (
            <div className="at-task-card">
              <div className="at-task-week">
                {todayTask.week === 1 ? 'WEEK 1 \u2014 FOUNDATION' : 'WEEK 2 \u2014 AUTONOMOUS'}
              </div>
              <div className="at-task-title">Day {todayTask.day}: {todayTask.title}</div>
              <div className="at-task-desc">{todayTask.desc}</div>
              <div className="at-task-xp">+{todayTask.xp} XP</div>

              {completedToday || todayDone ? (
                <>
                  <button className="at-task-cta at-task-done">Completed Today {'\u2713'}</button>
                  {currentDay < 14 && (
                    <div className="at-countdown-wrap">
                      <div className="at-countdown-text">
                        Atlas is training... Next session in {countdown}
                      </div>
                      <div className="at-processing-text">
                        {PROCESSING_TEXTS[processingIdx]}
                      </div>
                    </div>
                  )}
                </>
              ) : todayTask.week === 2 && !week1Complete ? (
                <button className="at-task-cta at-task-locked" disabled>
                  Complete Week 1 First
                </button>
              ) : (
                <button className="at-task-cta" onClick={completeDay}>{todayTask.cta}</button>
              )}
            </div>
          )}
        </div>

        {/* Center — Orb */}
        <div className="at-center">
          <div className="at-orb-container" style={{ width: orb.size + 140, height: orb.size + 140 }}>
            {/* Radiance */}
            {orb.radiance && (
              <div
                className="at-radiance"
                style={{
                  width: orb.size * 2.5,
                  height: orb.size * 2.5,
                  marginLeft: -(orb.size * 2.5) / 2,
                  marginTop: -(orb.size * 2.5) / 2,
                }}
              />
            )}

            {/* Rings */}
            {rings.map((ring, i) => (
              <div
                key={i}
                className="at-ring"
                style={{
                  width: ring.radius * 2,
                  height: ring.radius * 2,
                  marginLeft: -ring.radius,
                  marginTop: -ring.radius,
                  borderColor: `${B}${Math.round(ring.opacity * 255).toString(16).padStart(2, '0')}`,
                  animation: `${ring.reverse ? 'ringRotateReverse' : 'ringRotate'} ${ring.duration}s linear infinite`,
                }}
              />
            ))}

            {/* Particles */}
            {particles.map((p, i) => (
              <div
                key={i}
                className="at-particle"
                style={{
                  '--orbit-r': `${p.orbitR}px`,
                  animation: `particleOrbit ${p.dur}s linear infinite`,
                  animationDelay: `${p.delay}s`,
                } as React.CSSProperties}
              />
            ))}

            {/* Processing ring when completed today */}
            {completedToday && (
              <div
                className="at-orb-processing-ring"
                style={{
                  width: orb.size + 16,
                  height: orb.size + 16,
                  marginLeft: -(orb.size + 16) / 2,
                  marginTop: -(orb.size + 16) / 2,
                }}
              />
            )}

            {/* The Orb */}
            <div
              className={`at-orb${levelUpFlash ? ' level-up' : ''}`}
              style={{
                width: orb.size,
                height: orb.size,
                opacity: orb.opacity,
                boxShadow: `0 0 ${orb.glow}px ${B}66, 0 0 ${orb.glow * 2}px ${B}33, inset 0 0 ${orb.glow / 2}px ${B}44`,
                animation: `orbPulse ${orb.pulse}s ease-in-out infinite`,
                filter: orb.blueTint ? 'hue-rotate(15deg) saturate(1.2)' : undefined,
              }}
            />
          </div>
          <div className="at-status-text">
            {completedToday ? 'Atlas is learning from what you taught it. Come back tomorrow.' : statusText}
          </div>
        </div>

        {/* Right Panel — Phases */}
        <div className="at-right" style={{ display: 'flex', flexDirection: 'column', gap: 6, overflow: 'auto' }}>
          {[
            { id: 'p1', name: 'PHASE 1: IDENTITY', desc: 'Atlas learns who you are', days: [1, 2, 3], color: B },
            { id: 'p2', name: 'PHASE 2: TRADING', desc: 'First trades and coaching', days: [4, 5], color: G, requires: 'p1' },
            { id: 'p3', name: 'PHASE 3: FOUNDATION', desc: 'Schedule and digital twin', days: [6, 7], color: A, requires: 'p2' },
            { id: 'p4', name: 'PHASE 4: AUTONOMOUS', desc: 'Atlas researches and trades alone', days: [8, 9, 10], color: '#a855f7', requires: 'p3' },
            { id: 'p5', name: 'PHASE 5: EVOLUTION', desc: 'Self-reflection and calibration', days: [11, 12, 13], color: '#22d3c5', requires: 'p4' },
            { id: 'p6', name: 'PHASE 6: GRADUATION', desc: 'Full intelligence unlocked', days: [14], color: '#eab308', requires: 'p5' },
          ].map((phase, pi) => {
            return null; }).filter(Boolean) }

          {/* ─── DIVIDER ─── */}
          <div style={{ padding: '8px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, height: 1, background: BD }} />
            <span style={{ fontSize: 8, color: '#556', fontWeight: 700, letterSpacing: 2 }}>ROADMAP</span>
            <div style={{ flex: 1, height: 1, background: BD }} />
          </div>

          {/* ─── ROADMAP PHASES (milestone-based) ─── */}
          {[
            { id: 'r1', name: 'INTELLIGENCE', desc: 'Atlas thinks with real data', duration: 'Weeks 1-4', milestones: ['Real LLM responses', 'Live price data', 'HMM regime detection', 'Independent departments'], color: B, icon: '🧠' },
            { id: 'r2', name: 'PROVE EDGE', desc: '90 days paper trading with proof', duration: 'Weeks 5-12', milestones: ['Paper trades every 4 hours', 'Beat BTC buy-and-hold', 'Sharpe > 0.5', 'Validation dashboard'], color: G, icon: '📊' },
            { id: 'r3', name: 'ASSISTED TRADING', desc: 'Real exchange, user approves', duration: 'Weeks 13-20', milestones: ['Binance testnet connected', 'One-tap approval', '60 days trust built', 'Mobile app'], color: A, icon: '🤝' },
            { id: 'r4', name: 'SEMI-AUTONOMOUS', desc: 'Atlas trades within your rules', duration: 'Weeks 21-32', milestones: ['User sets boundaries', 'Autonomous within limits', 'Portfolio management', 'Multi-strategy'], color: '#a855f7', icon: '⚡' },
            { id: 'r5', name: 'FULL AUTONOMOUS', desc: 'Atlas runs your trading', duration: 'Weeks 33-52', milestones: ['365-day track record', 'Self-improvement loop', 'Darwinian strategy selection', 'Complete autonomy'], color: '#ef4444', icon: '🚀' },
            { id: 'r6', name: 'SCALE', desc: 'Personal VPS, collective intelligence', duration: 'Year 2', milestones: ['Personal server per user', 'Revenue model active', 'Enterprise white-label', 'Network intelligence'], color: '#eab308', icon: '🌐' },
          ].map((phase, i) => {
            const allTrainingDone = completedDays.has(14)
            const isLocked = !allTrainingDone
            const isExpanded = selectedPhase === phase.id
            return (
              <div key={phase.id} style={{
                background: CD, borderRadius: 10, overflow: 'hidden',
                border: '1px solid transparent',
                opacity: isLocked ? 0.3 : 0.7,
                transition: 'all 0.3s ease',
              }}>
                <div
                  onClick={() => setSelectedPhase(isExpanded ? '' : phase.id)}
                  style={{
                    padding: '10px 12px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}
                >
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                    background: isLocked ? BD : `${phase.color}22`,
                    border: `2px solid ${isLocked ? BD : phase.color}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13,
                  }}>
                    {isLocked ? '🔒' : phase.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: isLocked ? '#556' : phase.color, letterSpacing: 1 }}>{phase.name}</div>
                    <div style={{ fontSize: 9, color: '#8892a8' }}>{phase.desc}</div>
                    <div style={{ fontSize: 8, color: '#556', marginTop: 2 }}>{phase.duration}</div>
                  </div>
                  <span style={{ fontSize: 10, color: '#556', transform: isExpanded ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>▶</span>
                </div>
                {isExpanded && (
                  <div style={{ padding: '0 12px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {phase.milestones.map((m, mi) => (
                      <div key={mi} style={{
                        display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0',
                        borderTop: `1px solid ${BD}33`,
                      }}>
                        <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#1a2438', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, color: '#556' }}>
                          {mi + 1}
                        </div>
                        <span style={{ fontSize: 10, color: isLocked ? '#556' : '#8892a8' }}>{m}</span>
                      </div>
                    ))}
                    {isLocked && (
                      <div style={{ fontSize: 9, color: A, marginTop: 4, textAlign: 'center' }}>
                        Complete 14-day training to unlock
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* HIDDEN — original training phases render logic */}
        <div style={{ display: 'none' }}>
          {[
            { id: 'p1', name: 'PHASE 1: IDENTITY', desc: 'Atlas learns who you are', days: [1, 2, 3], color: B },
            { id: 'p2', name: 'PHASE 2: TRADING', desc: 'First trades and coaching', days: [4, 5], color: G, requires: 'p1' },
            { id: 'p3', name: 'PHASE 3: FOUNDATION', desc: 'Schedule and digital twin', days: [6, 7], color: A, requires: 'p2' },
            { id: 'p4', name: 'PHASE 4: AUTONOMOUS', desc: 'Atlas researches and trades alone', days: [8, 9, 10], color: '#a855f7', requires: 'p3' },
            { id: 'p5', name: 'PHASE 5: EVOLUTION', desc: 'Self-reflection and calibration', days: [11, 12, 13], color: '#22d3c5', requires: 'p4' },
            { id: 'p6', name: 'PHASE 6: GRADUATION', desc: 'Full intelligence unlocked', days: [14], color: '#eab308', requires: 'p5' },
          ].map((phase, pi) => {
            const phaseDays = TRAINING_DAYS.filter(d => phase.days.includes(d.day))
            const doneCount = phaseDays.filter(d => completedDays.has(d.day)).length
            const allDone = doneCount === phaseDays.length
            const prevPhase = pi > 0 ? [1,2,3,4,5,6].slice(0, pi).flatMap((_,i) => [
              { id: 'p1', days: [1,2,3] }, { id: 'p2', days: [4,5] }, { id: 'p3', days: [6,7] },
              { id: 'p4', days: [8,9,10] }, { id: 'p5', days: [11,12,13] }, { id: 'p6', days: [14] }
            ][i].days) : []
            const prevDone = prevPhase.every(d => completedDays.has(d))
            const phaseLocked = pi > 0 && !prevDone
            const hasCurrentDay = phaseDays.some(d => d.day === currentDay)
            const isExpanded = hasCurrentDay || (selectedPhase === phase.id)

            return (
              <div key={phase.id} style={{
                background: CD, borderRadius: 10, overflow: 'hidden',
                border: hasCurrentDay ? `1px solid ${phase.color}44` : '1px solid transparent',
                opacity: phaseLocked ? 0.4 : 1,
                transition: 'all 0.3s ease',
                animationDelay: `${pi * 60}ms`,
              }}>
                {/* Phase Header — clickable */}
                <div
                  onClick={() => !phaseLocked && setSelectedPhase(isExpanded ? '' : phase.id)}
                  style={{
                    padding: '10px 12px', cursor: phaseLocked ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}
                >
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                    background: allDone ? phase.color : phaseLocked ? BD : `${phase.color}22`,
                    border: `2px solid ${allDone ? phase.color : phaseLocked ? BD : phase.color}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700, color: allDone ? '#fff' : phase.color,
                  }}>
                    {allDone ? '✓' : phaseLocked ? '🔒' : `${doneCount}/${phaseDays.length}`}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: phaseLocked ? '#556' : phase.color, letterSpacing: 1 }}>{phase.name}</div>
                    <div style={{ fontSize: 9, color: '#8892a8' }}>{phase.desc}</div>
                  </div>
                  <span style={{ fontSize: 10, color: '#556', transform: isExpanded ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>▶</span>
                </div>

                {/* Expanded Days */}
                {isExpanded && !phaseLocked && (
                  <div style={{ padding: '0 12px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {phaseDays.map(day => {
                      const done = completedDays.has(day.day)
                      const isCurrent = day.day === currentDay && !completedToday
                      const isNext = day.day === currentDay + 1 && completedToday
                      return (
                        <div key={day.day} style={{
                          display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0',
                          borderTop: `1px solid ${BD}33`,
                        }}>
                          <div style={{
                            width: 16, height: 16, borderRadius: '50%', flexShrink: 0, fontSize: 8,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: done ? G : isCurrent ? B : '#1a2438',
                            color: done || isCurrent ? '#fff' : '#556',
                            fontWeight: 700,
                          }}>
                            {done ? '✓' : day.day}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 11, color: done ? '#cbd5e1' : isCurrent ? '#fff' : '#556' }}>{day.title}</div>
                          </div>
                          <div style={{ fontSize: 9, fontFamily: 'JetBrains Mono, monospace', color: done ? G : isCurrent ? B : '#556' }}>
                            {done ? `+${day.xp}` : isCurrent ? 'NOW' : isNext ? countdown : ''}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Bottom — Badges */}
        <div className="at-bottom">
          {BADGES.map(badge => {
            const earned = isBadgeEarned(badge.dayReq)
            return (
              <div
                key={badge.id}
                className="at-badge"
                onMouseEnter={() => setHoveredBadge(badge.id)}
                onMouseLeave={() => setHoveredBadge(null)}
              >
                {hoveredBadge === badge.id && (
                  <div className="at-badge-tooltip">{badge.desc}</div>
                )}
                <div className={`at-badge-icon ${earned ? 'earned' : 'locked'}${justEarnedBadge === badge.id ? ' just-earned' : ''}`}>
                  {badge.icon}
                </div>
                <div className={`at-badge-name ${earned ? 'earned' : ''}`}>{badge.name}</div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
