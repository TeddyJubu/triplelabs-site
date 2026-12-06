import { useEffect, useLayoutEffect, useRef } from 'react'

type Falloff = 'linear' | 'smooth' | 'sharp'

const FALLOFF: Record<Falloff, (t: number) => number> = {
  linear: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
  sharp: (t) => t * t * t,
}

const hexToRgb = (hex: string) => {
  const value = hex.replace('#', '')
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value
  const rgb = parseInt(full.slice(0, 6), 16)
  return [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255]
}

interface CursorGridProps {
  cellSize?: number
  color?: string
  radius?: number
  falloff?: Falloff
  holdTime?: number
  fadeDuration?: number
  lineWidth?: number
  maxOpacity?: number
  fillOpacity?: number
  gridOpacity?: number
  cellRadius?: number
  clickPulse?: boolean
  pulseSpeed?: number
  className?: string
}

interface Pulse {
  x: number
  y: number
  t0: number
}

export function CursorGrid({
  cellSize = 70,
  color = '#76966F',
  radius = 140,
  falloff = 'smooth',
  holdTime = 400,
  fadeDuration = 800,
  lineWidth = 1.2,
  maxOpacity = 0.32,
  fillOpacity = 0.035,
  gridOpacity = 0.025,
  cellRadius = 0,
  clickPulse = true,
  pulseSpeed = 600,
  className = '',
}: CursorGridProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settings = {
    cellSize,
    color,
    radius,
    falloff,
    holdTime,
    fadeDuration,
    lineWidth,
    maxOpacity,
    fillOpacity,
    gridOpacity,
    cellRadius,
    clickPulse,
    pulseSpeed,
  }
  const settingsRef = useRef(settings)
  useLayoutEffect(() => {
    settingsRef.current = settings
  })
  const wakeRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return
    const ctx = canvas.getContext('2d')
    const host = container.parentElement
    if (!ctx || !host) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motionQuery.matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let cols = 0
    let rows = 0
    let offsetX = 0
    let offsetY = 0
    let intensity = new Float32Array(0)
    let touchedAt = new Float64Array(0)
    let width = 0
    let height = 0
    const pulses: Pulse[] = []
    let frame = 0
    let running = false
    let lastTime = 0

    const resize = () => {
      const s = settingsRef.current
      width = container.offsetWidth
      height = container.offsetHeight
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(width / s.cellSize) + 1
      rows = Math.ceil(height / s.cellSize) + 1
      offsetX = (width - cols * s.cellSize) / 2
      offsetY = (height - rows * s.cellSize) / 2
      intensity = new Float32Array(cols * rows)
      touchedAt = new Float64Array(cols * rows)
    }

    const cellCenter = (index: number): [number, number] => {
      const s = settingsRef.current
      return [
        offsetX + (index % cols) * s.cellSize + s.cellSize / 2,
        offsetY + Math.floor(index / cols) * s.cellSize + s.cellSize / 2,
      ]
    }

    const light = (x: number, y: number, strength = 1) => {
      const s = settingsRef.current
      const r = Math.max(s.radius, 1)
      const ease = FALLOFF[s.falloff] ?? FALLOFF.linear
      const now = performance.now()
      const minCol = Math.max(0, Math.floor((x - r - offsetX) / s.cellSize))
      const maxCol = Math.min(cols - 1, Math.floor((x + r - offsetX) / s.cellSize))
      const minRow = Math.max(0, Math.floor((y - r - offsetY) / s.cellSize))
      const maxRow = Math.min(rows - 1, Math.floor((y + r - offsetY) / s.cellSize))
      for (let row = minRow; row <= maxRow; row++)
        for (let col = minCol; col <= maxCol; col++) {
          const index = row * cols + col
          const [cx, cy] = cellCenter(index)
          const distance = Math.hypot(cx - x, cy - y)
          if (distance > r) continue
          const value = ease(1 - distance / r) * s.maxOpacity * (strength ?? 1)
          if (value > intensity[index]) {
            intensity[index] = value
            touchedAt[index] = now
          } else if (value > 0) {
            touchedAt[index] = now
          }
        }
    }

    const draw = (time: number) => {
      const s = settingsRef.current
      const delta = Math.min(time - lastTime, 50)
      lastTime = time
      ctx.clearRect(0, 0, width, height)
      const [red, green, blue] = hexToRgb(s.color)

      if (s.gridOpacity > 0) {
        ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, ${s.gridOpacity})`
        ctx.lineWidth = 1
        ctx.beginPath()
        for (let col = 0; col <= cols; col++) {
          const x = Math.round(offsetX + col * s.cellSize) + 0.5
          ctx.moveTo(x, 0)
          ctx.lineTo(x, height)
        }
        for (let row = 0; row <= rows; row++) {
          const y = Math.round(offsetY + row * s.cellSize) + 0.5
          ctx.moveTo(0, y)
          ctx.lineTo(width, y)
        }
        ctx.stroke()
      }

      for (let p = pulses.length - 1; p >= 0; p--) {
        const pulse = pulses[p]
        const ring = ((time - pulse.t0) / 1000) * s.pulseSpeed
        if (s.pulseSpeed <= 0 || ring > Math.hypot(width, height)) {
          pulses.splice(p, 1)
          continue
        }
        const band = s.cellSize
        const minCol = Math.max(0, Math.floor((pulse.x - ring - band - offsetX) / s.cellSize))
        const maxCol = Math.min(cols - 1, Math.floor((pulse.x + ring + band - offsetX) / s.cellSize))
        const minRow = Math.max(0, Math.floor((pulse.y - ring - band - offsetY) / s.cellSize))
        const maxRow = Math.min(rows - 1, Math.floor((pulse.y + ring + band - offsetY) / s.cellSize))
        for (let row = minRow; row <= maxRow; row++)
          for (let col = minCol; col <= maxCol; col++) {
            const index = row * cols + col
            const [cx, cy] = cellCenter(index)
            const distance = Math.hypot(cx - pulse.x, cy - pulse.y)
            if (Math.abs(distance - ring) < band / 2 && s.maxOpacity > intensity[index]) {
              intensity[index] = s.maxOpacity
              touchedAt[index] = time
            }
          }
      }

      let active = pulses.length > 0
      const fadeStep = delta / Math.max(s.fadeDuration, 16)
      const half = s.cellSize / 2
      for (let index = 0; index < intensity.length; index++) {
        let value = intensity[index]
        if (value <= 0) continue
        if (time - touchedAt[index] > s.holdTime) {
          value = Math.max(0, value - fadeStep)
          intensity[index] = value
          if (value <= 0) continue
        }
        active = true
        const [cx, cy] = cellCenter(index)
        const gradient = ctx.createRadialGradient(cx, cy, half * 0.1, cx, cy, s.cellSize)
        gradient.addColorStop(0, `rgba(${red}, ${green}, ${blue}, ${value})`)
        gradient.addColorStop(1, `rgba(${red}, ${green}, ${blue}, 0)`)
        const x = cx - half + 0.5
        const y = cy - half + 0.5
        const size = s.cellSize - 1
        ctx.beginPath()
        if (s.cellRadius > 0) ctx.roundRect(x, y, size, size, s.cellRadius)
        else ctx.rect(x, y, size, size)
        if (s.fillOpacity > 0) {
          ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${value * s.fillOpacity})`
          ctx.fill()
        }
        ctx.strokeStyle = gradient
        ctx.lineWidth = s.lineWidth
        ctx.stroke()
      }

      if (active) {
        frame = requestAnimationFrame(draw)
      } else {
        running = false
        if (settingsRef.current.gridOpacity <= 0) ctx.clearRect(0, 0, width, height)
      }
    }

    const wake = () => {
      if (running) return
      running = true
      lastTime = performance.now()
      frame = requestAnimationFrame(draw)
    }
    wakeRef.current = wake

    const localPoint = (event: PointerEvent): [number, number] => {
      const rect = canvas.getBoundingClientRect()
      return [event.clientX - rect.left, event.clientY - rect.top]
    }
    const onPointerMove = (event: PointerEvent) => {
      if (reduced || event.pointerType === 'touch') return
      const [x, y] = localPoint(event)
      light(x, y)
      wake()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (reduced || event.pointerType === 'touch' || !settingsRef.current.clickPulse) return
      const [x, y] = localPoint(event)
      if (pulses.length >= 4) pulses.shift()
      pulses.push({ x, y, t0: performance.now() })
      wake()
    }
    const resizeObserver = new ResizeObserver(() => {
      resize()
      wake()
    })
    resizeObserver.observe(container)
    resize()
    wake()

    const onMotionChange = () => {
      reduced = motionQuery.matches
      if (reduced) {
        intensity.fill(0)
        pulses.length = 0
        wake()
      }
    }
    motionQuery.addEventListener('change', onMotionChange)
    host.addEventListener('pointermove', onPointerMove)
    host.addEventListener('pointerdown', onPointerDown)
    return () => {
      cancelAnimationFrame(frame)
      wakeRef.current = null
      motionQuery.removeEventListener('change', onMotionChange)
      resizeObserver.disconnect()
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerdown', onPointerDown)
    }
  }, [cellSize])

  useEffect(() => {
    wakeRef.current?.()
  }, [gridOpacity, color, lineWidth, maxOpacity, fillOpacity, cellRadius])

  return (
    <div aria-hidden="true" ref={containerRef} className={`cursor-grid${className ? ` ${className}` : ''}`}>
      <canvas ref={canvasRef} className="cursor-grid__canvas" />
    </div>
  )
}
