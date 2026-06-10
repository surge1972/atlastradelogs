import { useEffect, useRef } from 'react'

interface Props {
  color?: string
  count?: number
  speed?: number
  connectDist?: number
  style?: React.CSSProperties
}

export default function ParticleField({ color = '#1a8fff', count = 60, speed = 0.3, connectDist = 120, style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    let w = 0, h = 0
    const particles: { x: number; y: number; vx: number; vy: number; r: number; pulse: number }[] = []

    function resize() {
      w = c!.clientWidth; h = c!.clientHeight
      c!.width = w * dpr; c!.height = h * dpr
      ctx.scale(dpr, dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * speed, vy: (Math.random() - 0.5) * speed,
        r: 1 + Math.random() * 2, pulse: Math.random() * Math.PI * 2,
      })
    }

    let id: number
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      const t = Date.now() / 1000

      for (const p of particles) {
        p.x += p.vx; p.y += p.vy
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0
        if (p.y < 0) p.y = h; if (p.y > h) p.y = 0
      }

      // connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x
          const dy = particles[i].y - particles[j].y
          const d = Math.sqrt(dx * dx + dy * dy)
          if (d < connectDist) {
            ctx.strokeStyle = color + Math.round((1 - d / connectDist) * 25).toString(16).padStart(2, '0')
            ctx.lineWidth = 0.5
            ctx.beginPath()
            ctx.moveTo(particles[i].x, particles[i].y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.stroke()
          }
        }
      }

      // nodes
      for (const p of particles) {
        const glow = 0.4 + 0.3 * Math.sin(t * 1.5 + p.pulse)
        ctx.fillStyle = color
        ctx.globalAlpha = glow
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
        // outer glow
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6)
        g.addColorStop(0, color + '15')
        g.addColorStop(1, 'transparent')
        ctx.globalAlpha = 1
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 6, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
      id = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', resize) }
  }, [color, count, speed, connectDist])

  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', ...style }} />
}
