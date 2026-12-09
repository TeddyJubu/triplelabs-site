import { Fragment, useLayoutEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

const GREY_ALPHA = 0.22
const OVERLAP = 4
const LAG = 0.25

export function ScrollRevealWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const reduced = usePrefersReducedMotion()
  const words = text.split(' ')

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const spans = Array.from(el.querySelectorAll<HTMLElement>('.scroll-reveal-word'))
    const rgb = getComputedStyle(el).color.match(/\d+(\.\d+)?/g)?.slice(0, 3).join(', ')
    if (!rgb || !spans.length) return

    const span = spans.length - 1 + OVERLAP
    const applied = spans.map(() => -1)
    let start = 0
    let end = 1
    let current = 0
    let target = 0
    let frame = 0
    let last = 0

    const measure = () => {
      const rect = el.getBoundingClientRect()
      const top = rect.top + window.scrollY
      start = Math.max(0, top - window.innerHeight)
      end = Math.max(start + 1, top + rect.height - window.innerHeight * 0.3)
    }
    const progress = () => Math.min(1, Math.max(0, (window.scrollY - start) / (end - start)))
    const paint = (value: number) => {
      const head = value * span
      spans.forEach((word, i) => {
        const t = Math.min(1, Math.max(0, (head - i) / OVERLAP))
        const alpha = Math.round((GREY_ALPHA + (1 - GREY_ALPHA) * (0.5 - 0.5 * Math.cos(Math.PI * t))) * 1000) / 1000
        if (alpha === applied[i]) return
        applied[i] = alpha
        word.style.color = `rgba(${rgb}, ${alpha})`
      })
    }
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      current += (target - current) * (1 - Math.exp(-dt / LAG))
      if (Math.abs(target - current) < 0.0005) current = target
      paint(current)
      frame = current === target ? 0 : requestAnimationFrame(step)
    }
    const update = () => {
      target = progress()
      if (frame || target === current) return
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
    const remeasure = () => {
      measure()
      update()
    }

    measure()
    current = target = progress()
    paint(current)

    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', remeasure)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(remeasure)
    observer?.observe(document.body)
    document.fonts?.ready.then(remeasure)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', remeasure)
      observer?.disconnect()
      spans.forEach((word) => word.style.removeProperty('color'))
    }
  }, [reduced])

  return (
    <p ref={ref} className={className} data-scroll-reveal>
      <span className="sr-only select-none">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className="scroll-reveal-word">{word}</span>
          </Fragment>
        ))}
      </span>
    </p>
  )
}
