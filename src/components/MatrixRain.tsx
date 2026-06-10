import { useEffect, useRef } from 'react'

export default function MatrixRain({ color = '#1a8fff', opacity = 0.15 }: { color?: string; opacity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    let w = 0, h = 0
    const cols: number[] = []
    const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン'
    const fontSize = 14

    function resize() {
      w = c!.clientWidth; h = c!.clientHeight
      c!.width = w * dpr; c!.height = h * dpr
      ctx.scale(dpr, dpr)
      const colCount = Math.ceil(w / fontSize)
      cols.length = 0
      for (let i = 0; i < colCount; i++) cols.push(Math.random() * -100)
    }
    resize()
    window.addEventListener('resize', resize)

    let id: number
    const draw = () => {
      ctx.fillStyle = `rgba(10, 14, 19, 0.08)`
      ctx.fillRect(0, 0, w, h)
      ctx.font = `${fontSize}px monospace`
      ctx.fillStyle = color

      for (let i = 0; i < cols.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)]
        const x = i * fontSize
        const y = cols[i] * fontSize
        ctx.globalAlpha = opacity * (0.3 + Math.random() * 0.7)
        ctx.fillText(ch, x, y)
        if (y > h && Math.random() > 0.975) cols[i] = 0
        cols[i] += 0.5
      }
      ctx.globalAlpha = 1
      id = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', resize) }
  }, [color, opacity])

  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
}
