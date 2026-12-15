import gsap from 'gsap'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

const VIEW_WIDTH = 1200
const VIEW_HEIGHT = 520
const CENTER_X = VIEW_WIDTH / 2
const CENTER_Y = VIEW_HEIGHT / 2
const EDGE_PADDING = 6

type Shape = 'circle' | 'infinity' | 'arch' | 'line' | 'wave'

function shapePath(shape: Shape, curviness: number, ribbonWidth: number) {
  const curve = Math.max(0, curviness)
  const maxRadius = Math.max(20, CENTER_Y - Math.max(0, ribbonWidth) / 2 - EDGE_PADDING)
  switch (shape) {
    case 'circle': {
      const r = Math.min(90 + curve * 0.95, maxRadius)
      return `M ${CENTER_X - r} ${CENTER_Y} A ${r} ${r} 0 1 1 ${CENTER_X + r} ${CENTER_Y} A ${r} ${r} 0 1 1 ${CENTER_X - r} ${CENTER_Y} Z`
    }
    case 'infinity': {
      const w = 150 + curve * 1.4
      const h = Math.min(60 + curve * 0.95, maxRadius)
      return [
        `M ${CENTER_X} ${CENTER_Y}`,
        `C ${CENTER_X + w * 0.55} ${CENTER_Y - h} ${CENTER_X + w} ${CENTER_Y - h} ${CENTER_X + w} ${CENTER_Y}`,
        `C ${CENTER_X + w} ${CENTER_Y + h} ${CENTER_X + w * 0.55} ${CENTER_Y + h} ${CENTER_X} ${CENTER_Y}`,
        `C ${CENTER_X - w * 0.55} ${CENTER_Y - h} ${CENTER_X - w} ${CENTER_Y - h} ${CENTER_X - w} ${CENTER_Y}`,
        `C ${CENTER_X - w} ${CENTER_Y + h} ${CENTER_X - w * 0.55} ${CENTER_Y + h} ${CENTER_X} ${CENTER_Y}`,
        'Z',
      ].join(' ')
    }
    case 'arch': {
      const h = Math.min(120 + curve * 1.1, maxRadius * 2)
      return `M 120 ${CENTER_Y + h / 2} Q ${CENTER_X} ${CENTER_Y - h * 1.5} ${VIEW_WIDTH - 120} ${CENTER_Y + h / 2}`
    }
    case 'line':
      return `M -320 ${CENTER_Y} L ${VIEW_WIDTH + 320} ${CENTER_Y}`
    case 'wave':
    default: {
      const a = Math.min(curve * 2.2, maxRadius * 2)
      return `M -320 ${CENTER_Y} Q -160 ${CENTER_Y - a} 0 ${CENTER_Y} T 320 ${CENTER_Y} T 640 ${CENTER_Y} T 960 ${CENTER_Y} T 1280 ${CENTER_Y} T ${VIEW_WIDTH + 320} ${CENTER_Y}`
    }
  }
}

interface TextLoopProps {
  text?: string
  shape?: Shape
  path?: string
  speed?: number
  direction?: 'forward' | 'reverse'
  separator?: string
  curviness?: number
  fontSize?: number
  fontWeight?: number
  letterSpacing?: number
  uppercase?: boolean
  color?: string
  ribbon?: boolean
  ribbonColor?: string
  ribbonWidth?: number
  pauseOnHover?: boolean
  paused?: boolean
  scrollVelocity?: number
  className?: string
  style?: CSSProperties
}

export function TextLoop({
  text = 'React ✦ Bits',
  shape = 'wave',
  path,
  speed = 90,
  direction = 'forward',
  separator = '✦',
  curviness = 90,
  fontSize = 46,
  fontWeight = 800,
  letterSpacing = 2,
  uppercase = true,
  color = '#ffffff',
  ribbon = true,
  ribbonColor = '#5227FF',
  ribbonWidth = 86,
  pauseOnHover = true,
  paused = false,
  scrollVelocity = 0,
  className = '',
  style = {},
}: TextLoopProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const measureRef = useRef<SVGTextElement>(null)
  const leadRef = useRef<SVGTextPathElement>(null)
  const trailRef = useRef<SVGTextPathElement>(null)
  const tweenRef = useRef<gsap.core.Tween | null>(null)
  const pausedRef = useRef(paused)
  const inViewRef = useRef(true)

  useLayoutEffect(() => {
    pausedRef.current = paused
    tweenRef.current?.paused(paused || !inViewRef.current)
  }, [paused])

  const [metrics, setMetrics] = useState({ length: 0, reps: 1 })
  const pathId = `text-loop-${useId().replace(/:/g, '')}`
  const d = useMemo(() => path || shapePath(shape, curviness, ribbonWidth), [path, shape, curviness, ribbonWidth])
  const unit = useMemo(() => {
    const label = uppercase ? String(text).toUpperCase() : String(text)
    const gap = separator ? `\u00a0${separator}\u00a0` : '\u00a0\u00a0\u00a0'
    return `${label}${gap}`
  }, [text, separator, uppercase])
  const textStyle = useMemo(
    () => ({ fontSize: `${fontSize}px`, fontWeight, letterSpacing: `${letterSpacing}px` }),
    [fontSize, fontWeight, letterSpacing],
  )

  useLayoutEffect(() => {
    const pathElement = pathRef.current
    const measure = measureRef.current
    if (!pathElement || !measure) return
    let cancelled = false
    const update = () => {
      if (cancelled) return
      let pathLength = 0
      let unitLength = 0
      try {
        pathLength = pathElement.getTotalLength()
        unitLength = measure.getComputedTextLength()
      } catch {
        return
      }
      if (!pathLength) return
      const reps = unitLength > 0 ? Math.max(1, Math.round(pathLength / unitLength)) : 1
      setMetrics((current) =>
        current.length === pathLength && current.reps === reps ? current : { length: pathLength, reps },
      )
    }
    update()
    if (typeof document !== 'undefined' && document.fonts?.ready) document.fonts.ready.then(update).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [d, unit, fontSize, fontWeight, letterSpacing])

  const reduceMotion = usePrefersReducedMotion()

  useEffect(() => {
    const { length } = metrics
    const lead = leadRef.current
    const trail = trailRef.current
    if (!lead || !trail || !length) return
    const place = (offset: number) => {
      const trailing = offset >= 0 ? offset - length : offset + length
      lead.setAttribute('startOffset', String(offset))
      trail.setAttribute('startOffset', String(trailing))
    }
    place(0)
    if (reduceMotion || speed <= 0) return

    const state = { offset: 0 }
    const tween = gsap.to(state, {
      offset: direction === 'reverse' ? -length : length,
      duration: length / speed,
      ease: 'none',
      repeat: -1,
      onUpdate: () => place(state.offset),
    })
    tweenRef.current = tween
    tween.paused(pausedRef.current || !inViewRef.current)

    const root = rootRef.current
    let hovering = false
    const sync = () => tween.paused(pausedRef.current || hovering || !inViewRef.current)
    const pause = () => {
      hovering = true
      sync()
    }
    const resume = () => {
      hovering = false
      sync()
    }
    if (pauseOnHover && root) {
      root.addEventListener('pointerenter', pause)
      root.addEventListener('pointerleave', resume)
    }
    const observer =
      root && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            inViewRef.current = entry.isIntersecting
            sync()
          })
        : null
    if (root) observer?.observe(root)

    let lastY = window.scrollY
    let lastTime = performance.now()
    const onScroll = () => {
      if (!inViewRef.current) {
        lastY = window.scrollY
        lastTime = performance.now()
        return
      }
      const now = performance.now()
      const velocity = (Math.abs(window.scrollY - lastY) / Math.max(16, now - lastTime)) * 1000
      lastY = window.scrollY
      lastTime = now
      const boost = Math.min(3, (velocity / 900) * scrollVelocity)
      gsap.to(tween, {
        timeScale: 1 + boost,
        duration: 0.25,
        ease: 'power2.out',
        overwrite: true,
        onComplete: () => {
          gsap.to(tween, { timeScale: 1, duration: 1.1, ease: 'power2.out' })
        },
      })
    }
    if (scrollVelocity > 0) window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer?.disconnect()
      window.removeEventListener('scroll', onScroll)
      gsap.killTweensOf(tween)
      tween.kill()
      tweenRef.current = null
      if (pauseOnHover && root) {
        root.removeEventListener('pointerenter', pause)
        root.removeEventListener('pointerleave', resume)
      }
    }
  }, [metrics, speed, direction, pauseOnHover, reduceMotion, scrollVelocity])

  const repeated = unit.repeat(metrics.reps)
  const textLength = metrics.length || undefined

  return (
    <div ref={rootRef} className={`text-loop ${className}`.trim()} style={style}>
      <svg
        className="text-loop-svg"
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={text}
      >
        <path
          ref={pathRef}
          id={pathId}
          d={d}
          fill="none"
          stroke={ribbon ? ribbonColor : 'none'}
          strokeWidth={ribbon ? ribbonWidth : 0}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text ref={measureRef} className="text-loop-measure" style={textStyle} aria-hidden="true">
          {unit}
        </text>
        <text
          className="text-loop-text"
          style={textStyle}
          fill={color}
          dominantBaseline="central"
          aria-hidden="true"
          textLength={textLength}
          lengthAdjust="spacing"
        >
          <textPath ref={leadRef} href={`#${pathId}`} startOffset={0}>
            {repeated}
          </textPath>
        </text>
        <text
          className="text-loop-text"
          style={textStyle}
          fill={color}
          dominantBaseline="central"
          aria-hidden="true"
          textLength={textLength}
          lengthAdjust="spacing"
        >
          <textPath ref={trailRef} href={`#${pathId}`} startOffset={0}>
            {repeated}
          </textPath>
        </text>
      </svg>
    </div>
  )
}
