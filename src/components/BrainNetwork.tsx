import { useEffect, useRef } from 'react'

const B = '#1a8fff'

export default function BrainNetwork() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    let w = 0, h = 0

    function resize() {
      w = c!.clientWidth; h = c!.clientHeight
      c!.width = w * dpr; c!.height = h * dpr
      ctx.scale(dpr, dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    // Central brain node
    const centerX = () => w / 2
    const centerY = () => h * 0.38

    // Edge nodes in a ring
    const nodeCount = 12
    const getNodes = () => {
      const nodes = []
      for (let i = 0; i < nodeCount; i++) {
        const angle = (i / nodeCount) * Math.PI * 2 - Math.PI / 2
        const rx = Math.min(w, h) * 0.34
        const ry = Math.min(w, h) * 0.28
        nodes.push({
          x: centerX() + Math.cos(angle) * rx,
          y: centerY() + Math.sin(angle) * ry + h * 0.12,
          angle,
          pulse: Math.random() * Math.PI * 2,
        })
      }
      return nodes
    }

    // Data packets traveling between center and nodes
    interface Packet {
      fromCenter: boolean
      nodeIdx: number
      progress: number
      speed: number
      color: string
    }
    const packets: Packet[] = []

    // Spawn packets
    const spawnPacket = () => {
      const fromCenter = Math.random() > 0.3 // 70% down, 30% up
      packets.push({
        fromCenter,
        nodeIdx: Math.floor(Math.random() * nodeCount),
        progress: 0,
        speed: 0.005 + Math.random() * 0.008,
        color: fromCenter ? B : '#22c55e', // blue down, green up
      })
    }

    let id: number
    let spawnTimer = 0

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      const t = Date.now() / 1000
      const nodes = getNodes()
      const cx = centerX()
      const cy = centerY()

      // Spawn packets periodically
      spawnTimer++
      if (spawnTimer % 8 === 0) spawnPacket()

      // Draw connections (center to each node)
      for (const node of nodes) {
        const pulse = 0.04 + 0.02 * Math.sin(t * 1.5 + node.pulse)
        ctx.strokeStyle = `rgba(26, 143, 255, ${pulse})`
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(node.x, node.y)
        ctx.stroke()
      }

      // Draw central brain — pulsing glow
      const brainPulse = 0.6 + 0.2 * Math.sin(t * 2)
      // Outer glow rings
      for (let ring = 3; ring >= 1; ring--) {
        const r = 20 + ring * 18
        const alpha = (0.03 + brainPulse * 0.02) / ring
        ctx.strokeStyle = `rgba(26, 143, 255, ${alpha})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      // Core glow
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 50)
      coreGrad.addColorStop(0, `rgba(26, 143, 255, ${0.15 + brainPulse * 0.1})`)
      coreGrad.addColorStop(0.5, `rgba(26, 143, 255, 0.03)`)
      coreGrad.addColorStop(1, 'transparent')
      ctx.fillStyle = coreGrad
      ctx.beginPath()
      ctx.arc(cx, cy, 50, 0, Math.PI * 2)
      ctx.fill()
      // Core dot
      ctx.fillStyle = B
      ctx.globalAlpha = brainPulse
      ctx.beginPath()
      ctx.arc(cx, cy, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1

      // Draw filter ring around center (the quality gate)
      const filterR = 70
      ctx.strokeStyle = `rgba(26, 143, 255, ${0.06 + 0.03 * Math.sin(t * 3)})`
      ctx.lineWidth = 2
      ctx.setLineDash([4, 8])
      ctx.beginPath()
      ctx.arc(cx, cy, filterR, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      // Draw edge nodes
      for (const node of nodes) {
        const glow = 0.3 + 0.2 * Math.sin(t * 1.5 + node.pulse)
        // Glow
        const ng = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 20)
        ng.addColorStop(0, `rgba(26, 143, 255, ${glow * 0.1})`)
        ng.addColorStop(1, 'transparent')
        ctx.fillStyle = ng
        ctx.beginPath()
        ctx.arc(node.x, node.y, 20, 0, Math.PI * 2)
        ctx.fill()
        // Core
        ctx.fillStyle = B
        ctx.globalAlpha = 0.4 + glow * 0.3
        ctx.beginPath()
        ctx.arc(node.x, node.y, 3, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      // Draw and update packets
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i]
        p.progress += p.speed

        if (p.progress >= 1) {
          packets.splice(i, 1)
          continue
        }

        const node = nodes[p.nodeIdx]
        let px, py
        if (p.fromCenter) {
          // Center → node
          px = cx + (node.x - cx) * p.progress
          py = cy + (node.y - cy) * p.progress
        } else {
          // Node → center
          px = node.x + (cx - node.x) * p.progress
          py = node.y + (cy - node.y) * p.progress
        }

        const alpha = 0.7 * (1 - Math.abs(p.progress - 0.5) * 2)
        ctx.fillStyle = p.color
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(px, py, 2.5, 0, Math.PI * 2)
        ctx.fill()
        // Trail glow
        const tg = ctx.createRadialGradient(px, py, 0, px, py, 8)
        tg.addColorStop(0, p.color + '30')
        tg.addColorStop(1, 'transparent')
        ctx.fillStyle = tg
        ctx.beginPath()
        ctx.arc(px, py, 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      id = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', resize) }
  }, [])

  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
}
