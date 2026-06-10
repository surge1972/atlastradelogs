import { useState, useEffect } from 'react'

const G = '#22c55e', R = '#ef4444', B = '#1a8fff', A = '#f59e0b', BG = '#060a12', CD = '#0a0f1a', BD = '#1a2538'

// Extended palette from original design
const BLUE = '#3d8bff', PURPLE = '#a855f7', TEAL = '#22d3c5', ORANGE = '#f59e0b', GOLD = '#eab308'
const TXT = '#e8eefc', TXT2 = '#9fb0cf', TXT3 = '#647391'
const PANEL = '#0c1322', CARD = '#0f1829', LINE = '#1c2840', LINE_SOFT = '#16203a'
const BG_MAIN = '#070b16'
const BLUE_SOFT = '#1a2b4d'

const CHEVRON_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ width: 11, height: 11 }}>
    <path d="m9 6 6 6-6 6" />
  </svg>
)

const CHECK_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="m5 12 5 5L20 7" />
  </svg>
)

const CLOCK_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
    <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
  </svg>
)

const SPINNER_SVG = (size: number, color = BLUE) => (
  <svg className="atlas-spin" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" style={{ width: size, height: size }}>
    <path d="M21 12a9 9 0 1 1-6.2-8.5" opacity=".9" />
  </svg>
)

const tabs = [
  { label: 'BUILD', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="m14.7 6.3 3 3M3 21l3.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L3 21z" /></svg> },
  { label: 'ATLAS', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg> },
  { label: 'MEMORY', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><path d="M4 7v10a3 3 0 0 0 3 3h10M4 7a3 3 0 0 1 3-3h7l3 3v4" /><circle cx="16" cy="16" r="3" /></svg> },
  { label: 'TRAINING', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><rect x="3" y="4" width="18" height="14" rx="2" /><path d="M8 20h8M12 18v2" /></svg> },
  { label: 'TESTING', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3" /></svg> },
  { label: 'DEPLOY', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg> },
]

// Phase color mapping for dynamic phases
const PHASE_COLORS: Record<string, { color: string; fillGrad: string }> = {
  foundation: { color: BLUE, fillGrad: 'linear-gradient(90deg,#2563eb,#5aa9ff)' },
  companion: { color: PURPLE, fillGrad: 'linear-gradient(90deg,#7c3aed,#c084fc)' },
  intelligence: { color: G, fillGrad: 'linear-gradient(90deg,#16a34a,#4ade80)' },
  trading: { color: ORANGE, fillGrad: 'linear-gradient(90deg,#d97706,#fbbf24)' },
  autonomy: { color: GOLD, fillGrad: 'linear-gradient(90deg,#eab308,#facc15)' },
}

// Metric card icon definitions (static)
const metricIcons = {
  departments: {
    iconBg: '#0f2e1f', iconColor: G,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16 }}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
  },
  training: {
    iconBg: '#241340', iconColor: PURPLE,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}><path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 1 5 3 3 0 0 0 5 2V3z" /><path d="M15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-1 5 3 3 0 0 1-5 2V3z" /></svg>,
  },
  model: {
    iconBg: '#10243f', iconColor: BLUE,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 16, height: 16 }}><rect x="3" y="4" width="18" height="14" rx="2" /><path d="M8 20h8M12 18v2" /></svg>,
  },
  observer: {
    iconBg: '#10243f', iconColor: '#5aa9ff',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16 }}><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
  },
  database: {
    iconBg: '#33260c', iconColor: ORANGE,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16 }}><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></svg>,
  },
}

// Roadmap data
interface RoadmapModule {
  name: string
  icon: JSX.Element
}

interface RoadmapPhase {
  phase: number
  label: string
  title: string
  week: string
  color: string
  badgeBg: string
  weekBg: string
  weekColor: string
  modBg: string
  unlockColor: string
  borderColor: string
  unlocks: string
  est: string
  badgeIcon: JSX.Element
  modules: RoadmapModule[]
}

const roadmapPhases: RoadmapPhase[] = [
  {
    phase: 1, label: 'FOUNDATION', title: 'Build the Core Foundation', week: 'Week 1',
    color: BLUE, badgeBg: '#0d213f', weekBg: '#13294e', weekColor: BLUE, modBg: '#0d1c34', unlockColor: '#7fb4ff', borderColor: BLUE,
    unlocks: 'Coach Atlas + Basic Memory + Personalized Insights', est: '2-4 Hours',
    badgeIcon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" style={{ width: 34, height: 34 }}><path d="M12 2 3 7v10l9 5 9-5V7l-9-5z" /><path d="M3 7l9 5 9-5M12 12v10" /></svg>,
    modules: [
      { name: 'Goals', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg> },
      { name: 'Risk Profile', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="M12 3 5 6v5c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3z" /></svg> },
      { name: 'Assets', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M3 17l5-5 4 3 8-8" /><path d="M16 7h5v5" /></svg> },
      { name: 'Digital Twin', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></svg> },
      { name: 'Personality', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></svg> },
      { name: 'Memory Core', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></svg> },
    ],
  },
  {
    phase: 2, label: 'COMPANION', title: 'Build Your Companion', week: 'Week 2',
    color: PURPLE, badgeBg: '#21133c', weekBg: '#2a1748', weekColor: '#c084fc', modBg: '#1a1030', unlockColor: '#c79bf5', borderColor: PURPLE,
    unlocks: 'Natural Conversations + Coaching + Proactive Support', est: '4-6 Hours',
    badgeIcon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" style={{ width: 34, height: 34 }}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3 20a6 6 0 0 1 12 0M15 20a5 5 0 0 1 6-4" /></svg>,
    modules: [
      { name: 'Conversation', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-6.5A8 8 0 1 1 21 12z" /></svg> },
      { name: 'Long-Term Memory', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M8 4v5" /></svg> },
      { name: 'Emotional Intelligence', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.5-7 10-7 10z" /></svg> },
      { name: 'Coaching Engine', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="m6 21 2-7 4 2 2-3 4 8" /><circle cx="12" cy="5" r="2.5" /></svg> },
      { name: 'Voice Interface', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg> },
      { name: 'Proactive Alerts', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg> },
    ],
  },
  {
    phase: 3, label: 'INTELLIGENCE', title: 'Build Core Intelligence', week: 'Week 3-4',
    color: TEAL, badgeBg: '#0c2e2c', weekBg: '#103b38', weekColor: '#5eead4', modBg: '#0c211f', unlockColor: '#7ee6da', borderColor: TEAL,
    unlocks: 'Advanced Research + Smart Reasoning + Self Learning', est: '6-8 Hours',
    badgeIcon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: 34, height: 34 }}><path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 1 5 3 3 0 0 0 5 2V3z" /><path d="M15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-1 5 3 3 0 0 1-5 2V3z" /></svg>,
    modules: [
      { name: 'Executive Brain', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M12 3a4 4 0 0 0-4 4v10a4 4 0 0 0 8 0V7a4 4 0 0 0-4-4z" /><path d="M8 12h8" /></svg> },
      { name: 'Knowledge Graph', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="8" r="2.5" /><circle cx="9" cy="18" r="2.5" /><path d="M8 7l8 1M8 8l1 8" /></svg> },
      { name: 'Research Engine', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg> },
      { name: 'Validation Layer', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="M12 3 5 6v5c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3z" /><path d="m9 12 2 2 4-4" /></svg> },
      { name: 'Learning System', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M4 19V5M4 12h7M4 5h12l-2 3 2 3H4" /></svg> },
      { name: 'Self Reflection', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M3 12a9 9 0 1 1 3 6.7L3 21" /><path d="M3 16v-4h4" /></svg> },
    ],
  },
  {
    phase: 4, label: 'TRADING', title: 'Build Trading Intelligence', week: 'Week 5-6',
    color: ORANGE, badgeBg: '#33260c', weekBg: '#3d2c0d', weekColor: '#fbbf24', modBg: '#241b08', unlockColor: '#f7c66a', borderColor: ORANGE,
    unlocks: 'Market Analysis + Risk Control + Smarter Decisions', est: '6-8 Hours',
    badgeIcon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: 34, height: 34 }}><path d="M3 17l5-5 4 3 5-7" /><path d="M16 8h5v5" /><path d="M3 21h18" /></svg>,
    modules: [
      { name: 'Observer', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg> },
      { name: 'Reputation Engine', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="m12 3 2.5 5 5.5.8-4 4 1 5.4L12 20l-5 2.6 1-5.4-4-4 5.5-.8L12 3z" /></svg> },
      { name: 'Governance System', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6" /></svg> },
      { name: 'Failure Learning', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="M10.3 3.8 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3l-8.5-14.2a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h0" /></svg> },
      { name: 'Risk Management', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="M12 3 5 6v5c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3z" /></svg> },
      { name: 'Decision Engine', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="M12 3v4M12 3 9 6M12 3l3 3M5 12H3M21 12h-2M12 17v4M9 18l3 3 3-3" /><circle cx="12" cy="12" r="3" /></svg> },
    ],
  },
  {
    phase: 5, label: 'AUTONOMY', title: 'Build Autonomous Atlas', week: 'Week 7-8+',
    color: GOLD, badgeBg: '#332d09', weekBg: '#3a330b', weekColor: '#facc15', modBg: '#241f06', unlockColor: '#f3d34d', borderColor: GOLD,
    unlocks: 'Semi-Autonomous Trading + Continuous Evolution', est: '8-12 Hours+',
    badgeIcon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: 34, height: 34 }}><path d="M5 14c-1 3-2 5-2 5s2-1 5-2M14 5c4-1 6 1 6 1s2 2 1 6c-1 3-4 6-9 8l-4-4c2-5 5-8 6-11z" /><circle cx="14.5" cy="9.5" r="1.6" /></svg>,
    modules: [
      { name: 'Autonomous Research', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4M11 8v6M8 11h6" /></svg> },
      { name: 'Strategy Builder', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 9h6M9 13h6M9 17h3" /></svg> },
      { name: 'Trust Engine', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="M12 3 5 6v5c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3z" /><circle cx="12" cy="11" r="2" /></svg> },
      { name: 'Auto Execution', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 15, height: 15 }}><path d="m13 2-9 12h7l-2 8 9-12h-7l2-8z" /></svg> },
      { name: 'Adaptive Learning', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 15, height: 15 }}><path d="M3 12a9 9 0 1 1 3 6.7L3 21M3 16v-4h4" /><path d="M12 8v4l3 2" /></svg> },
      { name: 'System Evolution', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 15, height: 15 }}><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.4-2.3l1.8-1.4-2-3.4-2.1.9A7 7 0 0 0 14 4.6L13.7 2.3h-3.4L10 4.6a7 7 0 0 0-2.3 1.2L5.6 4.9l-2 3.4 1.8 1.4A7 7 0 0 0 5 12c0 .8.1 1.6.4 2.3l-1.8 1.4 2 3.4 2.1-.9A7 7 0 0 0 10 19.4l.3 2.3h3.4l.3-2.3a7 7 0 0 0 2.3-1.2l2.1.9 2-3.4-1.8-1.4c.2-.7.4-1.5.4-2.3z" /></svg> },
    ],
  },
]

const continuousItems = [
  {
    title: 'Atlas Gets Smarter', desc: 'Every interaction makes Atlas more accurate',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: 24, height: 24 }}><path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 1 5 3 3 0 0 0 5 2V3zM15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-1 5 3 3 0 0 1-5 2V3z" /></svg>,
  },
  {
    title: 'Unlock New Powers', desc: 'Complete modules to unlock new capabilities',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: 24, height: 24 }}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0" /></svg>,
  },
  {
    title: 'See Real Progress', desc: 'Watch your Atlas evolve in real-time',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: 24, height: 24 }}><path d="M3 17l5-5 4 3 8-8" /><path d="M16 7h5v5" /></svg>,
  },
  {
    title: 'Build Your Legacy', desc: 'Create your unique intelligence organization',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ width: 24, height: 24 }}><path d="M12 3 5 6v5c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3z" /><path d="m9 12 2 2 4-4" /></svg>,
  },
]

// Styles
const panelStyle: React.CSSProperties = {
  background: 'linear-gradient(180deg,#0b1220,#080d18)',
  border: `1px solid ${LINE}`,
  borderRadius: 20,
  width: 760,
  maxWidth: '100%',
  padding: 18,
  boxShadow: '0 30px 80px -40px #000',
}

const barBg: React.CSSProperties = {
  height: 5, borderRadius: 5, background: '#1a2438', overflow: 'hidden',
}

const barFill = (grad: string, pct: number): React.CSSProperties => ({
  display: 'block', height: '100%', borderRadius: 5, background: grad, width: `${pct}%`,
})

export default function AtlasBuilder() {
  const [activeTab, setActiveTab] = useState(0)
  const [activePhase, setActivePhase] = useState(0)
  const [mounted, setMounted] = useState(false)

  const [metrics, setMetrics] = useState<any>(null)
  const [systems, setSystems] = useState<any>(null)
  const [phases, setPhases] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const load = async () => {
      try {
        const [m, s, p] = await Promise.all([
          fetch('/api/atlas/builder/metrics').then(r => r.json()),
          fetch('/api/atlas/builder/systems').then(r => r.json()),
          fetch('/api/atlas/builder/phases').then(r => r.json()),
        ])
        setMetrics(m)
        setSystems(s)
        setPhases(p)
      } catch (e) { console.error(e) }
      setLoading(false)
    }
    load()
    const iv = setInterval(load, 30000)
    return () => clearInterval(iv)
  }, [])

  // Build metric cards from real data
  const metricCards = metrics ? [
    {
      label: 'Departments Online',
      value: <>{metrics.departments?.active} <span style={{ fontSize: 18, color: TXT3 }}>/ {metrics.departments?.total}</span></>,
      color: G, pct: metrics.departments?.pct ?? 0,
      foot: `${metrics.departments?.active} Active  \u2022  ${(metrics.departments?.total ?? 0) - (metrics.departments?.active ?? 0)} Locked`,
      fillGrad: 'linear-gradient(90deg,#16a34a,#4ade80)',
      ...metricIcons.departments,
    },
    {
      label: 'Training Pairs',
      value: (metrics.training_pairs?.count ?? 0).toLocaleString(),
      color: PURPLE, pct: metrics.training_pairs?.pct ?? 0,
      foot: `Target: ${(metrics.training_pairs?.target ?? 0).toLocaleString()}`,
      fillGrad: 'linear-gradient(90deg,#7c3aed,#c084fc)',
      ...metricIcons.training,
    },
    {
      label: 'Model Status',
      value: <>{metrics.model?.status === 'online' ? 'Online' : metrics.model?.status} <span style={{ fontSize: 14, color: TXT3 }}>{metrics.model?.speed_ms}ms</span></>,
      color: BLUE, pct: metrics.model?.status === 'online' ? 100 : 0,
      foot: metrics.model?.name ?? '',
      fillGrad: 'linear-gradient(90deg,#2563eb,#5aa9ff)',
      ...metricIcons.model,
    },
    {
      label: 'Observer Events',
      value: String(metrics.observer?.events ?? 0),
      color: '#5aa9ff', pct: metrics.observer?.chain === 'intact' ? 100 : 50,
      foot: `Chain: ${metrics.observer?.chain ?? 'unknown'}`,
      fillGrad: 'linear-gradient(90deg,#2563eb,#5aa9ff)',
      ...metricIcons.observer,
    },
    {
      label: 'Database',
      value: <>{metrics.database?.tables} <span style={{ fontSize: 14, color: TXT3 }}>tables</span></>,
      color: ORANGE, pct: Math.min(100, (metrics.database?.rows ?? 0) / 10),
      foot: `${metrics.database?.rows ?? 0} rows`,
      fillGrad: 'linear-gradient(90deg,#d97706,#fbbf24)',
      ...metricIcons.database,
    },
  ] : []

  // Build phase list from real data
  const phaseList = (phases?.phases ?? []).map((p: any, i: number) => {
    const colors = PHASE_COLORS[p.id] ?? { color: BLUE, fillGrad: 'linear-gradient(90deg,#2563eb,#5aa9ff)' }
    return {
      phase: i + 1,
      id: p.id,
      label: p.name?.toUpperCase() ?? `PHASE ${i + 1}`,
      name: p.name,
      color: colors.color,
      fillGrad: colors.fillGrad,
      pct: p.pct,
      locked: p.pct === 0 && p.passed === 0,
      passed: p.passed,
      total: p.total,
      checks: p.checks ?? [],
    }
  })

  // Active systems for sidebar
  const onlineSystems = (systems?.systems ?? []).filter((s: any) => s.status === 'online').slice(0, 10)
  const errorSystems = (systems?.systems ?? []).filter((s: any) => s.status === 'error')

  // Quick stats from real data
  const quickStats = [
    { label: 'Systems Online', value: `${systems?.online ?? '-'} / ${systems?.total ?? '-'}` },
    { label: 'DB Tables', value: String(metrics?.database?.tables ?? '-') },
    { label: 'Observer Chain', value: metrics?.observer?.chain ?? '-' },
    { label: 'Warehouse Events', value: String(metrics?.warehouse?.events ?? '-') },
    { label: 'Training Phases', value: String(metrics?.training_scores ? Object.keys(metrics.training_scores).length : '-') },
  ]

  // Selected phase details
  const selectedPhase = phaseList[activePhase] ?? null

  const wrapStyle: React.CSSProperties = {
    minHeight: '100vh',
    background: BG_MAIN,
    color: TXT,
    fontFamily: "'Inter', system-ui, sans-serif",
    WebkitFontSmoothing: 'antialiased',
    padding: 22,
    display: 'flex',
    gap: 22,
    alignItems: 'flex-start',
    justifyContent: 'center',
    flexWrap: 'wrap',
    opacity: mounted ? 1 : 0,
    transition: 'opacity 0.4s',
  }

  return (
    <div style={wrapStyle}>
      <style>{`
        @keyframes atlas-spin { to { transform: rotate(360deg); } }
        .atlas-spin { animation: atlas-spin 2.4s linear infinite; }
        @keyframes atlas-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
        .atlas-live { animation: atlas-pulse 2s ease-in-out infinite; }
        @keyframes atlas-skeleton { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        .atlas-skel { background: linear-gradient(90deg, #0f1829 25%, #1a2538 50%, #0f1829 75%); background-size: 200% 100%; animation: atlas-skeleton 1.5s ease-in-out infinite; border-radius: 8px; }
        @media(max-width:820px) {
          .ab-metrics { grid-template-columns: repeat(2,1fr) !important; }
          .ab-grid { grid-template-columns: 1fr !important; }
          .ab-tabs { flex-wrap: wrap !important; }
          .ab-build { flex-direction: column !important; align-items: flex-start !important; }
          .ab-cont-grid { grid-template-columns: repeat(2,1fr) !important; }
          .ab-rphase { flex-direction: column !important; }
          .ab-rp-badge { width: 100% !important; flex-direction: row !important; justify-content: flex-start !important; }
          .ab-modules { flex-wrap: wrap !important; }
        }
      `}</style>

      {/* ============ PANEL 1: DASHBOARD ============ */}
      <section style={panelStyle}>
        {/* Top Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* Logo */}
            <div style={{
              width: 42, height: 42, border: `1.5px solid ${BLUE}`, borderRadius: 11,
              display: 'grid', placeItems: 'center',
              background: 'radial-gradient(circle at 30% 20%,#13294e,#0a1322)',
            }}>
              <svg viewBox="0 0 24 24" fill="none" stroke={BLUE} strokeWidth="2" strokeLinejoin="round" style={{ width: 22, height: 22 }}>
                <path d="M12 3 4 20h16L12 3z" /><path d="M8.2 14h7.6" />
              </svg>
            </div>
            <div>
              <h1 style={{ fontSize: 19, fontWeight: 800, letterSpacing: 1.5, margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
                ATLAS <span style={{ fontWeight: 400, letterSpacing: 3, fontSize: 13, color: TXT2 }}>BUILDER</span>
                {!loading && <span className="atlas-live" style={{ width: 8, height: 8, borderRadius: '50%', background: G, boxShadow: `0 0 12px ${G}`, display: 'inline-block' }} title="Live — refreshes every 30s" />}
                {!loading && <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 2, color: G }}>LIVE</span>}
              </h1>
              <div style={{ fontSize: 9, letterSpacing: 4, color: TXT3, fontWeight: 600, marginTop: 2 }}>PERSONAL INTELLIGENCE</div>
            </div>
            <span style={{ marginLeft: 14, fontSize: 12.5, color: TXT2 }}>Atlas is Building Your Intelligence</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: G, letterSpacing: 1 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: G, boxShadow: `0 0 10px ${G}`, display: 'inline-block' }} />
              ONLINE
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {/* Bell */}
            <div style={{ width: 34, height: 34, border: `1px solid ${LINE}`, borderRadius: 9, display: 'grid', placeItems: 'center', color: TXT2, background: CARD }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 17, height: 17 }}>
                <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" />
              </svg>
            </div>
            {/* Help */}
            <div style={{ width: 34, height: 34, border: `1px solid ${LINE}`, borderRadius: 9, display: 'grid', placeItems: 'center', color: TXT2, background: CARD }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 17, height: 17 }}>
                <circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4" /><line x1="12" y1="17" x2="12" y2="17" />
              </svg>
            </div>
            {/* User */}
            <div style={{ width: 34, height: 34, border: `1px solid ${LINE}`, borderRadius: 9, display: 'grid', placeItems: 'center', color: TXT2, background: CARD }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 17, height: 17 }}>
                <circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
            </div>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="ab-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 11, marginBottom: 14 }}>
          {loading ? Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="atlas-skel" style={{ height: 130, borderRadius: 14 }} />
          )) : metricCards.map((m, i) => (
            <div key={i} style={{ background: CARD, border: `1px solid ${LINE_SOFT}`, borderRadius: 14, padding: '13px 13px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 9 }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, display: 'grid', placeItems: 'center', flexShrink: 0, background: m.iconBg, color: m.iconColor }}>{m.icon}</div>
                <div style={{ fontSize: 10, color: TXT2, lineHeight: 1.25, fontWeight: 500 }}>{m.label}</div>
              </div>
              <div style={{ fontSize: 27, fontWeight: 800, letterSpacing: -0.5, marginBottom: 9, color: m.color }}>{m.value}</div>
              <div style={barBg}><i style={barFill(m.fillGrad, m.pct)} /></div>
              <div style={{ fontSize: 9.5, color: TXT3, marginTop: 9 }}>{m.foot}</div>
            </div>
          ))}
        </div>

        {/* Current Build */}
        <div className="ab-build" style={{
          background: CARD, border: `1px solid ${LINE_SOFT}`, borderRadius: 16,
          padding: 18, display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16,
        }}>
          {/* Orb */}
          <div style={{
            width: 96, height: 96, borderRadius: '50%', flexShrink: 0,
            background: 'radial-gradient(circle at 38% 32%,#2f7bff 0%,#1b4fb8 30%,#0a2456 60%,#06122e 100%)',
            boxShadow: '0 0 40px -6px #2563eb,inset 0 0 30px #0a1c44',
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute', inset: 8, borderRadius: '50%', border: '1px solid #4a8dff55',
            }} />
            <div style={{
              position: 'absolute', inset: 20, borderRadius: '50%', border: '1px solid #7ab0ff33',
              transform: 'rotate(25deg)',
            }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 5, margin: 0 }}>Current Build: Digital Twin</h3>
            <p style={{ fontSize: 12.5, color: TXT2, marginBottom: 13, margin: '0 0 13px' }}>Creating your digital representation for personalized intelligence</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <div style={{ ...barBg, flex: 1 }}><i style={barFill('linear-gradient(90deg,#2563eb,#5aa9ff)', 65)} /></div>
              <span style={{ fontSize: 14, fontWeight: 700 }}>65%</span>
            </div>
            <div style={{ display: 'flex', gap: 22, fontSize: 11.5, color: TXT3 }}>
              <span>Elapsed: <b style={{ color: TXT2, fontWeight: 600 }}>1h 46m</b></span>
              <span>&#9201; Remaining: <b style={{ color: TXT2, fontWeight: 600 }}>38m</b></span>
            </div>
          </div>
          <button onClick={() => window.location.href = '/canvas'} style={{
            background: 'linear-gradient(90deg,#2563eb,#3d8bff)', color: '#fff', border: 'none',
            borderRadius: 10, padding: '13px 22px', fontSize: 14, fontWeight: 600,
            fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 8,
            cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: '0 8px 24px -8px #2563eb',
          }}>
            Continue Build
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}><path d="m9 6 6 6-6 6" /></svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="ab-tabs" style={{
          display: 'flex', background: CARD, border: `1px solid ${LINE_SOFT}`,
          borderRadius: 12, padding: 5, gap: 4, marginBottom: 16,
        }}>
          {tabs.map((t, i) => (
            <div key={i} onClick={() => setActiveTab(i)} style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              padding: '11px 6px', borderRadius: 8, fontSize: 12.5, fontWeight: 600,
              color: activeTab === i ? BLUE : TXT3, cursor: 'pointer',
              background: activeTab === i ? '#13294e' : 'transparent',
            }}>
              {t.icon}{t.label}
            </div>
          ))}
        </div>

        {/* Main Grid */}
        <div className="ab-grid" style={{ display: 'grid', gridTemplateColumns: '200px 1fr 215px', gap: 14 }}>
          {/* Phase List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {loading ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="atlas-skel" style={{ height: 80, borderRadius: 12 }} />
            )) : phaseList.map((p: any, i: number) => (
              <div key={i} onClick={() => setActivePhase(i)} style={{
                background: activePhase === i ? '#0d1c34' : CARD,
                border: `1px solid ${activePhase === i ? '#2f5fb0' : LINE_SOFT}`,
                borderRadius: 12, padding: '13px 14px', cursor: 'pointer',
                opacity: p.locked ? 0.62 : 1,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 3 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1.5, color: p.color }}>PHASE {p.phase}</span>
                  {p.locked ? (
                    <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1.5, color: TXT3 }}>&#128274; LOCKED</span>
                  ) : (
                    <span style={{ fontSize: 14, fontWeight: 700, color: p.color }}>{p.pct}%</span>
                  )}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 0.5, marginBottom: p.locked ? 0 : 10, color: p.locked ? TXT2 : TXT }}>{p.label}</div>
                {!p.locked && (
                  <div style={barBg}><i style={barFill(p.fillGrad, p.pct)} /></div>
                )}
              </div>
            ))}
          </div>

          {/* Detail */}
          <div style={{ background: CARD, border: `1px solid ${LINE_SOFT}`, borderRadius: 14, padding: 18 }}>
            {loading || !selectedPhase ? (
              <div className="atlas-skel" style={{ height: 300, borderRadius: 12 }} />
            ) : (<>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 6 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>PHASE {selectedPhase.phase}: {selectedPhase.label}</h3>
              <div style={{ textAlign: 'right', minWidth: 150 }}>
                <div style={{ fontSize: 11, color: TXT3, marginBottom: 6 }}>Progress: <b style={{ color: TXT, fontWeight: 600 }}>{selectedPhase.pct}%</b></div>
                <div style={barBg}><i style={barFill(selectedPhase.fillGrad, selectedPhase.pct)} /></div>
                <div style={{ fontSize: 11, color: TXT3, display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 9 }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 13, height: 13 }}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                  {selectedPhase.passed} / {selectedPhase.total} checks passed
                </div>
              </div>
            </div>
            <div style={{ fontSize: 12, color: TXT2, marginBottom: 18 }}>Build the {selectedPhase.name?.toLowerCase()} of your Atlas</div>

            {/* Passed Checks */}
            {selectedPhase.checks.filter((c: any) => c.status === 'pass').length > 0 && (
              <>
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1.5, margin: '16px 0 10px', color: G }}>PASSED</div>
                {selectedPhase.checks.filter((c: any) => c.status === 'pass').map((c: any, i: number) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '7px 0', fontSize: 13 }}>
                    <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#0f2e1f', color: G, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{CHECK_SVG}</span>
                    <span style={{ flex: 1 }}>{c.name ?? c.label ?? c.id}</span>
                  </div>
                ))}
              </>
            )}

            {/* Failed / Pending Checks */}
            {selectedPhase.checks.filter((c: any) => c.status !== 'pass').length > 0 && (
              <>
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1.5, margin: '16px 0 10px', color: '#d9a441' }}>REMAINING</div>
                {selectedPhase.checks.filter((c: any) => c.status !== 'pass').map((c: any, i: number) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '7px 0', fontSize: 13 }}>
                    <span style={{ width: 18, height: 18, color: c.status === 'fail' ? R : TXT3, flexShrink: 0, display: 'grid', placeItems: 'center' }}>
                      {c.status === 'fail' ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ width: 12, height: 12 }}><path d="M18 6 6 18M6 6l12 12" /></svg>
                      ) : CLOCK_SVG}
                    </span>
                    <span style={{ flex: 1, color: c.status === 'fail' ? R : TXT }}>{c.name ?? c.label ?? c.id}</span>
                  </div>
                ))}
              </>
            )}

            <button onClick={() => window.location.href = '/canvas'} style={{
              background: 'linear-gradient(90deg,#2563eb,#3d8bff)', color: '#fff', border: 'none',
              borderRadius: 10, padding: '13px 22px', fontSize: 14, fontWeight: 600,
              fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 8,
              cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: '0 8px 24px -8px #2563eb',
              width: '100%', justifyContent: 'center', marginTop: 18,
            }}>
              Continue Build
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}><path d="m9 6 6 6-6 6" /></svg>
            </button>
            </>)}
          </div>

          {/* Right Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Active Systems */}
            <div style={{ background: CARD, border: `1px solid ${LINE_SOFT}`, borderRadius: 14, padding: 15 }}>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 13, margin: '0 0 13px' }}>Active Systems</h4>
              {loading ? (
                <div className="atlas-skel" style={{ height: 120, borderRadius: 8 }} />
              ) : (<>
                {errorSystems.map((s: any, i: number) => (
                  <div key={`err-${i}`} style={{
                    display: 'flex', alignItems: 'center', gap: 11, padding: '8px 0',
                    borderTop: i > 0 ? `1px solid ${LINE_SOFT}` : 'none',
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: R, boxShadow: `0 0 8px ${R}`, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <b style={{ fontSize: 12.5, fontWeight: 600, display: 'block', color: R }}>{s.name}</b>
                      <span style={{ fontSize: 10.5, color: TXT3 }}>{s.module}</span>
                    </div>
                  </div>
                ))}
                {onlineSystems.map((s: any, i: number) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 11, padding: '8px 0',
                    borderTop: (i > 0 || errorSystems.length > 0) ? `1px solid ${LINE_SOFT}` : 'none',
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: G, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <b style={{ fontSize: 12.5, fontWeight: 600, display: 'block' }}>{s.name}</b>
                      <span style={{ fontSize: 10.5, color: TXT3 }}>{s.module}</span>
                    </div>
                  </div>
                ))}
              </>)}
            </div>

            {/* Quick Stats */}
            <div style={{ background: CARD, border: `1px solid ${LINE_SOFT}`, borderRadius: 14, padding: 15 }}>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 13, margin: '0 0 13px' }}>Quick Stats</h4>
              {loading ? (
                <div className="atlas-skel" style={{ height: 100, borderRadius: 8 }} />
              ) : quickStats.map((s, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontSize: 12.5, padding: '7px 0', color: TXT2,
                  borderTop: i > 0 ? `1px solid ${LINE_SOFT}` : 'none',
                }}>
                  <span>{s.label}</span>
                  <b style={{ fontSize: 14, fontWeight: 700, color: TXT }}>{s.value}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ PANEL 2: ROADMAP ============ */}
      <section style={panelStyle}>
        <div style={{ textAlign: 'center', marginBottom: 18, padding: '6px 0' }}>
          <h2 style={{ fontSize: 27, fontWeight: 900, letterSpacing: 1, margin: 0 }}>ATLAS BUILDER ROADMAP</h2>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 3, color: BLUE, marginTop: 6 }}>BUILD YOUR PERSONAL INTELLIGENCE ORGANIZATION</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          {roadmapPhases.map((rp) => (
            <div key={rp.phase} className="ab-rphase" style={{
              display: 'flex', gap: 14, border: `1px solid ${LINE_SOFT}`, borderRadius: 16,
              padding: 15, background: CARD, position: 'relative', overflow: 'hidden',
            }}>
              {/* Left accent bar */}
              <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: rp.borderColor }} />

              {/* Badge */}
              <div className="ab-rp-badge" style={{
                width: 118, flexShrink: 0, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', textAlign: 'center',
                borderRadius: 12, padding: '14px 8px', gap: 8,
                background: rp.badgeBg, color: rp.color,
              }}>
                <div style={{ width: 34, height: 34 }}>{rp.badgeIcon}</div>
                <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 2, opacity: 0.8 }}>PHASE {rp.phase}</div>
                <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: 0.5 }}>{rp.label}</div>
              </div>

              {/* Body */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>{rp.title}</h3>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '4px 11px', borderRadius: 20, background: rp.weekBg, color: rp.weekColor }}>{rp.week}</span>
                </div>

                {/* Modules */}
                <div className="ab-modules" style={{ display: 'flex', alignItems: 'flex-start', gap: 4 }}>
                  {rp.modules.map((mod, mi) => (
                    <div key={mi} style={{ display: 'contents' }}>
                      <div style={{ flex: 1, textAlign: 'center' }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: 9, margin: '0 auto 7px',
                          display: 'grid', placeItems: 'center',
                          border: `1px solid ${LINE}`, color: rp.color, background: rp.modBg,
                        }}>{mod.icon}</div>
                        <div style={{ fontSize: 8.5, color: TXT2, lineHeight: 1.25, fontWeight: 500 }}>{mod.name}</div>
                      </div>
                      {mi < rp.modules.length - 1 && (
                        <div style={{ alignSelf: 'center', color: TXT3, marginTop: -16, flexShrink: 0 }}>{CHEVRON_SVG}</div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
                  gap: 14, marginTop: 14, paddingTop: 13, borderTop: `1px solid ${LINE_SOFT}`,
                }}>
                  <div style={{ fontSize: 10.5, fontWeight: 600, color: rp.unlockColor }}>
                    <span style={{ color: TXT3, fontWeight: 700, letterSpacing: 0.5 }}>UNLOCKS:</span> {rp.unlocks}
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 8.5, color: TXT3, letterSpacing: 1, fontWeight: 700 }}>EST. TIME</div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{rp.est}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Continuous Progression */}
        <div style={{ marginTop: 14, background: CARD, border: `1px solid ${LINE_SOFT}`, borderRadius: 16, padding: 16 }}>
          <h4 style={{ textAlign: 'center', fontSize: 12, fontWeight: 800, letterSpacing: 2, color: TEAL, marginBottom: 14, margin: '0 0 14px' }}>CONTINUOUS PROGRESSION</h4>
          <div className="ab-cont-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
            {continuousItems.map((ci, i) => (
              <div key={i} style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                <div style={{ width: 24, height: 24, flexShrink: 0, color: TEAL }}>{ci.icon}</div>
                <div>
                  <b style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 2 }}>{ci.title}</b>
                  <span style={{ fontSize: 9.5, color: TXT3, lineHeight: 1.3 }}>{ci.desc}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 14, fontSize: 13, fontWeight: 700, color: BLUE }}>
            Total Estimated Build Time: 26-38 Hours Over 2 Months
          </div>
        </div>
      </section>
    </div>
  )
}
