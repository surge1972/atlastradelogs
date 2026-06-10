/**
 * Shared SVG icon components — replaces all emoji usage across the platform.
 * Clean stroke icons, 16x16 default, single-color via currentColor.
 */
import type { CSSProperties, ReactNode } from 'react'

interface IconProps {
  size?: number
  style?: CSSProperties
}

const d = (size: number) => ({ width: size, height: size, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }) as CSSProperties

export function BrainIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1C5.5 1 4 3 4 5s.8 3 .8 3-1.5 1.2-1.5 2.8S5 14 8 14s4.7-1.6 4.7-3.2S11.2 8 11.2 8s.8-1 .8-3S10.5 1 8 1z"/><path d="M8 1v13"/></svg></span>
}

export function WhaleIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 8c0-3 2.5-5 6-5s6 2 6 5-2 5-6 5c-2 0-3.5-.5-4.5-1.5"/><path d="M1 10c.5.5 1.5 1 2 .5"/><circle cx="5" cy="7" r=".5" fill="currentColor"/></svg></span>
}

export function ChartUpIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="2 12 6 7 9 9 14 3"/><polyline points="10 3 14 3 14 7"/></svg></span>
}

export function ChartDownIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="2 3 6 8 9 6 14 12"/><polyline points="10 12 14 12 14 8"/></svg></span>
}

export function ShieldIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1L2 4v4c0 4 2.5 6.5 6 7.5 3.5-1 6-3.5 6-7.5V4L8 1z"/></svg></span>
}

export function BarChartIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="8" width="3" height="6" rx=".5"/><rect x="6" y="4" width="3" height="10" rx=".5"/><rect x="11" y="1" width="3" height="13" rx=".5"/></svg></span>
}

export function FireIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1C6 4 4 5 4 8.5 4 11.5 5.8 14 8 14s4-2.5 4-5.5C12 5 10 4 8 1z"/><path d="M8 14c-1 0-2-1-2-2.5S7 9 8 8c1 1 2 2 2 3.5S9 14 8 14z"/></svg></span>
}

export function MoneyIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 4v8M6 5.5h3c.8 0 1.5.7 1.5 1.5s-.7 1.5-1.5 1.5H5.5c-.8 0-1.5.7-1.5 1.5s.7 1.5 1.5 1.5H10"/></svg></span>
}

export function LightningIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 1L3 9h4l-1 6 6-8H8l1-6z"/></svg></span>
}

export function TargetIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="3"/><circle cx="8" cy="8" r=".5" fill="currentColor"/></svg></span>
}

export function LoopIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 8a6 6 0 0110-4.5M14 8a6 6 0 01-10 4.5"/><polyline points="12 2 12 5.5 8.5 5.5"/><polyline points="4 14 4 10.5 7.5 10.5"/></svg></span>
}

export function StopIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="10" height="10" rx="1.5"/></svg></span>
}

export function EyeIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/></svg></span>
}

export function BellIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 6a4 4 0 00-8 0c0 4-1.5 5.5-1.5 5.5h11S12 10 12 6z"/><path d="M7 13.5a1.2 1.2 0 002.5 0"/></svg></span>
}

export function UnlockIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 016 0"/></svg></span>
}

export function AlertTriangleIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1L1 14h14L8 1z"/><path d="M8 6v4"/><circle cx="8" cy="12" r=".5" fill="currentColor"/></svg></span>
}

export function HoneypotIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 6c0-2 1.5-3.5 3-3.5S11 4 11 6"/><path d="M3 6h10v2c0 3.5-2 6-5 6s-5-2.5-5-6V6z"/></svg></span>
}

export function ChatIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 3h12v8H6L2 14V3z"/></svg></span>
}

export function NewsIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M5 5h6M5 8h6M5 11h3"/></svg></span>
}

export function InsiderIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="5" r="3"/><path d="M3 14c0-2.8 2.2-5 5-5s5 2.2 5 5"/><path d="M6 4h4"/></svg></span>
}

export function MegaphoneIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M13 3L6 6H3v4h3l7 3V3z"/><path d="M6 6v4"/></svg></span>
}

export function WaveIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 8c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0"/></svg></span>
}

export function PlusCircleIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 5v6M5 8h6"/></svg></span>
}

export function SparkleIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1v3M8 12v3M1 8h3M12 8h3M3 3l2 2M11 11l2 2M13 3l-2 2M5 11l-2 2"/></svg></span>
}

export function LiquidityIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 14V2"/><path d="M2 14h12"/><polyline points="4 10 7 6 10 8 14 3"/><polyline points="11 3 14 3 14 6"/></svg></span>
}

export function BotIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="5" width="10" height="8" rx="1.5"/><path d="M8 5V3"/><circle cx="8" cy="2" r="1"/><circle cx="6" cy="9" r="1" fill="currentColor"/><circle cx="10" cy="9" r="1" fill="currentColor"/></svg></span>
}

export function RocketIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1c-1.5 2-2 5-2 7h4c0-2-.5-5-2-7z"/><path d="M6 8l-2 3h2"/><path d="M10 8l2 3h-2"/><path d="M6 14c0-1 1-2 2-2s2 1 2 2"/></svg></span>
}

export function StopSignIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M4 4l8 8"/></svg></span>
}

export function SearchIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg></span>
}

export function TrophyIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 2h6v5c0 1.7-1.3 3-3 3s-3-1.3-3-3V2z"/><path d="M5 4H3c0 2 1 3 2 3"/><path d="M11 4h2c0 2-1 3-2 3"/><path d="M8 10v2"/><path d="M5 14h6"/><path d="M6 12h4"/></svg></span>
}

export function GemIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 6l5 8 5-8"/><path d="M2 6h12"/><path d="M5 2l-3 4"/><path d="M11 2l3 4"/><path d="M5 2h6"/><path d="M8 6l-3-4"/><path d="M8 6l3-4"/></svg></span>
}

export function CrossoverIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 12C5 12 6 4 8 4s3 8 6 8"/><path d="M2 4c3 0 4 8 6 8s3-8 6-8"/></svg></span>
}

export function RSIIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="2" width="14" height="12" rx="1.5"/><path d="M1 5h14" strokeDasharray="2 2"/><path d="M1 11h14" strokeDasharray="2 2"/><polyline points="3 9 6 4 9 10 13 6"/></svg></span>
}

export function MACDIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 10c2-4 4-4 6 0s4 4 6 0"/><path d="M2 8h12" strokeDasharray="2 2"/><rect x="3" y="11" width="1.5" height="2" fill="currentColor"/><rect x="6" y="10" width="1.5" height="3" fill="currentColor"/><rect x="9" y="11" width="1.5" height="2" fill="currentColor"/><rect x="12" y="12" width="1.5" height="1" fill="currentColor"/></svg></span>
}

export function TrendUpIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 14L14 2"/><polyline points="8 2 14 2 14 8"/><path d="M2 10l3-3 2 2 3-3"/></svg></span>
}

export function TrendDownIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 2l12 12"/><polyline points="8 14 14 14 14 8"/><path d="M2 6l3 3 2-2 3 3"/></svg></span>
}

export function BreakoutIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 6h14" strokeDasharray="3 2"/><polyline points="2 12 5 9 8 10 11 6 14 2"/><polyline points="11 2 14 2 14 5"/></svg></span>
}

export function SupportIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 12h14"/><polyline points="3 10 6 4 8 8 10 5 13 10"/><path d="M6 12v-2"/><path d="M10 12v-2"/></svg></span>
}

export function VolatilityIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="1 8 3 3 5 13 7 2 9 14 11 5 13 11 15 8"/></svg></span>
}

export function BuyPressureIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 14V2"/><polyline points="4 6 8 2 12 6"/><path d="M3 14h10"/></svg></span>
}

export function SellPressureIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 2v12"/><polyline points="4 10 8 14 12 10"/><path d="M3 2h10"/></svg></span>
}

export function ContractIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="1" width="10" height="14" rx="1.5"/><path d="M6 5h4"/><path d="M6 8h4"/><path d="M6 11h2"/></svg></span>
}

export function TaxIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5" cy="5" r="2"/><circle cx="11" cy="11" r="2"/><path d="M13 3L3 13"/></svg></span>
}

export function RugIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 4h12v8H2z"/><path d="M4 12v2"/><path d="M12 12v2"/><path d="M4 4V2"/><path d="M12 4V2"/><path d="M6 7h4"/><path d="M8 7v3"/></svg></span>
}

export function ScaleIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 2v12"/><path d="M4 6l4-4 4 4"/><rect x="2" y="8" width="4" height="2" rx=".5"/><rect x="6" y="10" width="4" height="2" rx=".5"/><rect x="10" y="12" width="4" height="2" rx=".5"/></svg></span>
}

export function DCAIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 14V2"/><path d="M2 14h12"/><rect x="4" y="10" width="2" height="4" fill="currentColor" opacity=".3"/><rect x="7" y="7" width="2" height="7" fill="currentColor" opacity=".5"/><rect x="10" y="4" width="2" height="10" fill="currentColor" opacity=".7"/></svg></span>
}

export function LimitIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 8h14" strokeDasharray="3 2"/><polyline points="2 12 6 6 10 10 14 4"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/></svg></span>
}

export function TrailingStopIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="2 10 5 6 8 4 11 3 14 4"/><path d="M2 13l3-3 3-2 3-1 3 1" strokeDasharray="3 2"/><polyline points="12 2 14 4 12 6"/></svg></span>
}

export function EmergencyIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 5v4"/><circle cx="8" cy="11" r=".5" fill="currentColor"/><path d="M5 3L3 1"/><path d="M11 3l2-2"/></svg></span>
}

export function PlayIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 2l10 6-10 6V2z"/></svg></span>
}

export function PauseIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg></span>
}

export function ClockIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 4v4l3 2"/></svg></span>
}

export function RestartIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 8a6 6 0 1 1 1.5 4"/><polyline points="2 5 2 8 5 8"/></svg></span>
}

export function LadderIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 2v12"/><path d="M12 2v12"/><path d="M4 4h8"/><path d="M4 8h8"/><path d="M4 12h8"/></svg></span>
}

export function BreakevenIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 8h14"/><path d="M4 5l4 3-4 3"/><circle cx="12" cy="8" r="1" fill="currentColor"/></svg></span>
}

export function NotIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M5 5l6 6"/></svg></span>
}

export function IfElseIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 8h4"/><path d="M6 8l4-4h4"/><path d="M6 8l4 4h4"/><circle cx="6" cy="8" r="1.5" fill="currentColor"/></svg></span>
}

export function MultiTokenIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5" cy="6" r="3"/><circle cx="11" cy="6" r="3"/><circle cx="8" cy="11" r="3"/></svg></span>
}

export function RiskControlIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1L2 4v4c0 4 2.5 6.5 6 7.5 3.5-1 6-3.5 6-7.5V4L8 1z"/><path d="M6 8h4"/></svg></span>
}

export function CopyIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="5" y="5" width="9" height="9" rx="1.5"/><path d="M2 11V3c0-.6.4-1 1-1h8"/></svg></span>
}

export function CodeIcon({ size = 16, style }: IconProps) {
  return <span style={{ ...d(size), ...style }}><svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="5 4 1 8 5 12"/><polyline points="11 4 15 8 11 12"/><path d="M9 2l-2 12"/></svg></span>
}

/** Map signal IDs to icon components for Strategies.tsx */
export const signalIconMap: Record<string, ReactNode> = {
  smart_money_buy: <BrainIcon />,
  whale_buy: <WhaleIcon />,
  insider_wallet_buy: <InsiderIcon />,
  kol_wallet_buy: <MegaphoneIcon />,
  wallet_score: <TargetIcon />,
  price_increase: <ChartUpIcon />,
  price_drop: <ChartDownIcon />,
  volume_spike: <BarChartIcon />,
  volume_increase: <BarChartIcon />,
  buy_pressure: <BuyPressureIcon />,
  sell_pressure: <SellPressureIcon />,
  liquidity: <MoneyIcon />,
  liquidity_increase: <LiquidityIcon />,
  liquidity_drop: <LiquidityIcon />,
  volatility_increase: <VolatilityIcon />,
  new_pair_created: <SparkleIcon />,
  ema_cross: <CrossoverIcon />,
  ma_cross: <CrossoverIcon />,
  rsi: <RSIIcon />,
  macd: <MACDIcon />,
  trend_confirmed: <TrendUpIcon />,
  trend_broken: <TrendDownIcon />,
  breakout: <BreakoutIcon />,
  support_bounce: <SupportIcon />,
  risk_score: <ShieldIcon />,
  honeypot_detected: <HoneypotIcon />,
  developer_sell: <AlertTriangleIcon />,
  developer_selling: <AlertTriangleIcon />,
  whale_dump: <WhaleIcon />,
  liquidity_removed: <UnlockIcon />,
  honeypot_risk: <HoneypotIcon />,
  contract_risk: <ContractIcon />,
  tax_change: <TaxIcon />,
  rug_probability: <RugIcon />,
  lp_unlock: <UnlockIcon />,
  top_holder_concentration: <BarChartIcon />,
  social_surge: <FireIcon />,
  kol_mention: <ChatIcon />,
  narrative_trending: <NewsIcon />,
  jupiter_swap: <LightningIcon />,
  raydium_activity: <WaveIcon />,
  sol_whale_buy: <WhaleIcon />,
  sol_smart_money: <BrainIcon />,
  sol_new_listing: <PlusCircleIcon />,
  sol_volume_spike: <ChartUpIcon />,
  monitor_position: <EyeIcon />,
  loop_back: <LoopIcon />,
  stop_bot: <StopIcon />,
  take_profit_condition: <BarChartIcon />,
  stop_loss_condition: <StopSignIcon />,
}

/** Map template IDs / names to icon components */
export const templateIconMap: Record<string, ReactNode> = {
  'smart-money-hunter': <BrainIcon size={22} />,
  'Smart Money Hunter': <BrainIcon size={22} />,
  'meme-coin-hunter': <RocketIcon size={22} />,
  'Meme Coin Hunter': <RocketIcon size={22} />,
  'rug-protection': <ShieldIcon size={22} />,
  'Rug Protection': <ShieldIcon size={22} />,
  'breakout-sniper': <TargetIcon size={22} />,
  'Breakout Sniper': <TargetIcon size={22} />,
  'dip-buyer': <ChartDownIcon size={22} />,
  'Dip Buyer': <ChartDownIcon size={22} />,
  'whale-follow': <WhaleIcon size={22} />,
  'Whale Follow': <WhaleIcon size={22} />,
  'kol-alpha': <MegaphoneIcon size={22} />,
  'KOL Alpha': <MegaphoneIcon size={22} />,
  'narrative-rider': <NewsIcon size={22} />,
  'Narrative Rider': <NewsIcon size={22} />,
  'Loop: Buy & Monitor': <LoopIcon size={22} />,
}
