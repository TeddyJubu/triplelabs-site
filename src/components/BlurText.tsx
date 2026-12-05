import { motion, useReducedMotion, type Easing, type TargetAndTransition } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ElementType } from 'react'

type Keyframe = Record<string, string | number>

interface BlurTextProps {
  text?: string
  delay?: number
  className?: string
  animateBy?: 'words' | 'letters'
  direction?: 'top' | 'bottom'
  threshold?: number
  rootMargin?: string
  animationFrom?: Keyframe
  animationTo?: Keyframe[]
  easing?: Easing
  onAnimationComplete?: () => void
  stepDuration?: number
  as?: ElementType
  accentText?: string
  id?: string
}

const linear = (t: number) => t

function buildKeyframes(from: Keyframe, steps: Keyframe[]) {
  const keys = new Set([...Object.keys(from), ...steps.flatMap((step) => Object.keys(step))])
  return Object.fromEntries([...keys].map((key) => [key, [from[key], ...steps.map((step) => step[key])]]))
}

export function BlurText({
  text = '',
  delay = 150,
  className = '',
  animateBy = 'words',
  direction = 'top',
  threshold = 0.1,
  rootMargin = '0px',
  animationFrom,
  animationTo,
  easing = linear,
  onAnimationComplete,
  stepDuration = 0.35,
  as: Tag = 'p',
  accentText = '',
  id = '',
}: BlurTextProps) {
  const [inView, setInView] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()

  const observable = typeof window !== 'undefined' && 'IntersectionObserver' in window
  const visible = inView || reduceMotion || !observable

  useEffect(() => {
    const element = ref.current
    if (!element || reduceMotion || !observable) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.unobserve(element)
        }
      },
      { threshold, rootMargin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [threshold, rootMargin, reduceMotion, observable])

  const defaultFrom = useMemo<Keyframe>(
    () => ({ filter: 'blur(10px)', opacity: 0, y: direction === 'top' ? -50 : 50 }),
    [direction],
  )
  const defaultTo = useMemo<Keyframe[]>(
    () => [
      { filter: 'blur(5px)', opacity: 0.5, y: direction === 'top' ? 5 : -5 },
      { filter: 'blur(0px)', opacity: 1, y: 0 },
    ],
    [direction],
  )

  const from = animationFrom ?? defaultFrom
  const to = animationTo ?? defaultTo
  const keyframes = buildKeyframes(from, to) as TargetAndTransition
  const times = Array.from({ length: to.length + 1 }, (_, index) => index / Math.max(1, to.length))
  const segments = animateBy === 'words' ? text.split(' ') : Array.from(text)
  const accentStart = accentText ? text.indexOf(accentText) : -1
  const offsets = segments.map((_, index) =>
    segments.slice(0, index).reduce((sum, segment) => sum + segment.length + (animateBy === 'words' ? 1 : 0), 0),
  )

  return (
    <Tag id={id} ref={ref} className={`blur-text ${className}`} data-blur-text aria-label={text}>
      {segments.map((segment, index) => {
        const offset = offsets[index]
        const accented = accentStart >= 0 && offset >= accentStart && offset < accentStart + accentText.length
        return (
          <span key={index} aria-hidden="true">
            <motion.span
              className={`blur-text-segment${accented ? ' blur-text-accent' : ''}`}
              initial={reduceMotion ? false : from}
              animate={reduceMotion ? { filter: 'blur(0px)', opacity: 1, y: 0 } : visible ? keyframes : from}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: stepDuration * to.length, times, delay: (index * delay) / 1000, ease: easing }
              }
              onAnimationComplete={index === segments.length - 1 && visible ? onAnimationComplete : undefined}
            >
              {segment === ' ' ? '\u00a0' : segment}
            </motion.span>
            {animateBy === 'words' && index < segments.length - 1 && ' '}
          </span>
        )
      })}
    </Tag>
  )
}
