export default function ScanLines({ opacity = 0.04 }: { opacity?: number }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10,
      background: `repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,${opacity}) 2px, rgba(255,255,255,${opacity}) 4px)`,
    }} />
  )
}
