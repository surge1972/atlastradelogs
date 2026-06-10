import { useEffect, useRef } from 'react'

export default function NeuralWeb({ color = '#1a8fff', pulseColor = '#fff' }: { color?: string; pulseColor?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    let w = 0, h = 0

    interface Node { x: number; y: number; r: number; connections: number[]; pulsePhase: number }
    const nodes: Node[] = []

    function resize() {
      w = c!.clientWidth; h = c!.clientHeight
      c!.width = w * dpr; c!.height = h * dpr
      ctx.scale(dpr, dpr)
    }
    resize()

    // Create neural network layout
    const layers = [3, 5, 7, 5, 3]
    const layerSpacing = w / (layers.length + 1)
    let idx = 0
    for (let l = 0; l < layers.length; l++) {
      const count = layers[l]
      const ySpacing = h / (count + 1)
      for (let n = 0; n < count; n++) {
        nodes.push({
          x: layerSpacing * (l + 1),
          y: ySpacing * (n + 1),
          r: 3 + Math.random() * 2,
          connections: [],
          pulsePhase: Math.random() * Math.PI * 2,
        })
        // connect to previous layer
        if (l > 0) {
          const prevStart = layers.slice(0, l - 1).reduce((a, b) => a + b, 0)
          const prevCount = layers[l - 1]
          for (let p = 0; p < prevCount; p++) {
            if (Math.random() > 0.3) nodes[idx].connections.push(prevStart + p)
          }
        }
        idx++
      }
    }

    window.addEventListener('resize', resize)

    let id: number
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      const t = Date.now() / 1000

      // Draw connections
      for (const node of nodes) {
        for (const ci of node.connections) {
          const target = nodes[ci]
          const pulse = (Math.sin(t * 2 + node.pulsePhase) + 1) / 2
          ctx.strokeStyle = color + Math.round(8 + pulse * 20).toString(16).padStart(2, '0')
          ctx.lineWidth = 0.8
          ctx.beginPath()
          ctx.moveTo(node.x, node.y)
          ctx.lineTo(target.x, target.y)
          ctx.stroke()

          // data pulse traveling along connection
          const progress = ((t * 0.5 + node.pulsePhase / Math.PI) % 2) / 2
          if (progress < 1) {
            const px = target.x + (node.x - target.x) * progress
            const py = target.y + (node.y - target.y) * progress
            ctx.fillStyle = pulseColor
            ctx.globalAlpha = 0.6 * (1 - Math.abs(progress - 0.5) * 2)
            ctx.beginPath()
            ctx.arc(px, py, 1.5, 0, Math.PI * 2)
            ctx.fill()
            ctx.globalAlpha = 1
          }
        }
      }

      // Draw nodes
      for (const node of nodes) {
        const glow = 0.4 + 0.4 * Math.sin(t * 1.5 + node.pulsePhase)
        // glow
        const g = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, node.r * 8)
        g.addColorStop(0, color + Math.round(glow * 20).toString(16).padStart(2, '0'))
        g.addColorStop(1, 'transparent')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(node.x, node.y, node.r * 8, 0, Math.PI * 2)
        ctx.fill()
        // core
        ctx.fillStyle = color
        ctx.globalAlpha = 0.5 + glow * 0.5
        ctx.beginPath()
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      id = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', resize) }
  }, [color, pulseColor])

  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
}
