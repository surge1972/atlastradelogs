import { useEffect, useRef } from 'react'

const G = '#3dd68c'
const BLUE = '#4a9eff'

interface Node { x: number; y: number; r: number; vx: number; vy: number; color: string; pulse: number }

export default function NetworkVisualization({ width = 500, height = 400 }: { width?: number; height?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nodesRef = useRef<Node[]>([])


  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    // Create nodes
    const nodes: Node[] = []
    for (let i = 0; i < 24; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 2 + Math.random() * 4,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        color: Math.random() > 0.3 ? G : BLUE,
        pulse: Math.random() * Math.PI * 2,
      })
    }
    // Center node (larger, represents "your" AI)
    nodes.push({ x: width / 2, y: height / 2, r: 8, vx: 0, vy: 0, color: G, pulse: 0 })
    nodesRef.current = nodes

    let animId: number
    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const t = Date.now() / 1000

      // Update positions
      for (const n of nodes) {
        if (n.r < 8) {
          n.x += n.vx
          n.y += n.vy
          if (n.x < 0 || n.x > width) n.vx *= -1
          if (n.y < 0 || n.y > height) n.vy *= -1
        }
      }

      // Draw connections
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x
          const dy = nodes[i].y - nodes[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 120) {
            const alpha = (1 - dist / 120) * 0.15
            ctx.strokeStyle = `rgba(61, 214, 140, ${alpha})`
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(nodes[i].x, nodes[i].y)
            ctx.lineTo(nodes[j].x, nodes[j].y)
            ctx.stroke()
          }
        }
      }

      // Draw nodes
      for (const n of nodes) {
        const glow = 0.5 + 0.5 * Math.sin(t * 2 + n.pulse)
        // Outer glow
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 4)
        grad.addColorStop(0, n.color + Math.round(glow * 30).toString(16).padStart(2, '0'))
        grad.addColorStop(1, 'transparent')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.r * 4, 0, Math.PI * 2)
        ctx.fill()
        // Core
        ctx.fillStyle = n.color
        ctx.globalAlpha = 0.7 + glow * 0.3
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      // Data flow particles
      for (let i = 0; i < 5; i++) {
        const progress = ((t * 0.3 + i * 0.2) % 1)
        const src = nodes[i % (nodes.length - 1)]
        const dst = nodes[nodes.length - 1] // center
        const px = src.x + (dst.x - src.x) * progress
        const py = src.y + (dst.y - src.y) * progress
        ctx.fillStyle = G
        ctx.globalAlpha = 0.6 * (1 - Math.abs(progress - 0.5) * 2)
        ctx.beginPath()
        ctx.arc(px, py, 1.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      animId = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(animId)
  }, [width, height])

  return <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />
}
