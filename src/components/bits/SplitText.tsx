// Adapted from React Bits SplitText (https://reactbits.dev/text-animations/split-text), MIT + Commons Clause, see /public/licenses/react-bits.md.
// Masked line rise for section headings. Accepts markup (line breaks, serif spans) instead of a plain string,
// reveals once when it scrolls into view, then reverts the split so the heading at rest is the original DOM.
// The content is expected to be static: GSAP takes over the child nodes while the heading is split.
import type { SplitText as GSAPSplitText } from 'gsap/SplitText'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { whenNearViewport } from '../../hooks/useNearViewport'
import { houseEase } from '../../lib/ease'
import './SplitText.css'

// GSAP and its SplitText plugin load once the first heading nears the viewport, keeping them out of the entry bundle.
let gsapLoad: Promise<{ gsap: typeof import('gsap').gsap; SplitText: typeof GSAPSplitText }> | undefined
function loadGsap() {
  gsapLoad ??= Promise.all([import('gsap'), import('gsap/SplitText')]).then(([{ gsap }, { SplitText }]) => {
    gsap.registerPlugin(SplitText)
    return { gsap, SplitText }
  })
  return gsapLoad
}

type HeadingTag = 'h1' | 'h2' | 'h3' | 'p'

export interface SplitTextProps {
  as?: HeadingTag
  id?: string
  className?: string
  children: ReactNode
  duration?: number
  stagger?: number
  rootMargin?: string
}

export function SplitText({
  as: Tag = 'h2',
  id,
  className,
  children,
  duration = 1.05,
  stagger = 0.09,
  rootMargin = '0px 0px -64px 0px',
}: SplitTextProps) {
  const ref = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.dataset.splitState = 'done'
      return
    }

    let split: GSAPSplitText | null = null
    let tween: gsap.core.Tween | null = null
    let observer: IntersectionObserver | null = null
    let cancelled = false
    let lib: Awaited<ReturnType<typeof loadGsap>>
    const copy = el.cloneNode(true) as HTMLElement
    copy.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
    const label = (copy.textContent ?? '').replace(/\s+/g, ' ').trim()

    const finish = () => {
      split?.revert()
      split = null
      el.removeAttribute('aria-label')
      el.dataset.splitState = 'done'
    }

    const run = () => {
      if (cancelled) return
      try {
        start()
      } catch {
        tween?.kill()
        split?.revert()
        split = null
        el.removeAttribute('aria-label')
        el.dataset.splitState = 'done'
      }
    }

    const start = () => {
      const { gsap, SplitText: GSAPSplitText } = lib
      split = new GSAPSplitText(el, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'split-line',
        aria: 'auto',
      })
      el.setAttribute('aria-label', label)
      el.dataset.splitState = 'ready'
      tween = gsap.from(split.lines, {
        yPercent: 125,
        duration,
        stagger,
        ease: houseEase,
        paused: true,
        onComplete: finish,
      })
      if (typeof IntersectionObserver === 'undefined') {
        tween.progress(1)
        return
      }
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer?.disconnect()
          tween?.play()
        },
        { rootMargin },
      )
      observer.observe(el)
    }

    const stopNear = whenNearViewport(el, () => {
      const fonts = document.fonts?.status === 'loaded' ? undefined : document.fonts.ready
      Promise.all([loadGsap(), fonts]).then(
        ([loaded]) => {
          lib = loaded
          run()
        },
        () => {
          if (!cancelled) el.dataset.splitState = 'done'
        },
      )
    })

    return () => {
      cancelled = true
      stopNear()
      observer?.disconnect()
      tween?.kill()
      split?.revert()
    }
  }, [duration, stagger, rootMargin])

  return (
    <Tag ref={ref} id={id} className={className} data-split-text>
      {children}
    </Tag>
  )
}
