// Adapted from React Bits ScrollStack (https://reactbits.dev/components/scroll-stack), MIT + Commons Clause, see /public/licenses/react-bits.md.
// Keeps the site's native position: sticky stack and borrows ScrollStack's depth model: as the next card
// slides over a pinned card, the pinned card scales back and dims. Layout is measured on resize only, so
// scrolling does no layout reads, and only the transform-only `scale` and an overlay opacity are written.
import { useEffect, type RefObject } from 'react'

const STACKED = '(min-width: 768px) and (prefers-reduced-motion: no-preference)'

export interface ScrollStackOptions {
  itemScale?: number
  baseScale?: number
  dimAmount?: number
}

export function useScrollStack(
  ref: RefObject<HTMLElement | null>,
  { itemScale = 0.045, baseScale = 0.86, dimAmount = 0.1 }: ScrollStackOptions = {},
) {
  useEffect(() => {
    const container = ref.current
    if (!container) return
    const cards = Array.from(container.querySelectorAll<HTMLElement>(':scope > *'))
    const query = window.matchMedia(STACKED)
    const cache = new Map<string, string>()
    let frame = 0
    let containerTop = 0
    let pins: number[] = []
    let naturals: number[] = []
    let heights: number[] = []

    const write = (card: HTMLElement, key: string, value: string) => {
      const id = key + cards.indexOf(card)
      if (cache.get(id) === value) return
      cache.set(id, value)
      if (value) card.style.setProperty(key, value)
      else card.style.removeProperty(key)
    }

    const reset = () => {
      cards.forEach((card) => {
        write(card, 'scale', '')
        write(card, '--stack-dim', '')
      })
    }

    const measure = () => {
      containerTop = container.getBoundingClientRect().top + window.scrollY
      heights = cards.map((card) => card.offsetHeight)
      pins = cards.map((card) => parseFloat(getComputedStyle(card).top) || 0)
      let flow = 0
      naturals = cards.map((card, index) => {
        if (index > 0) flow += parseFloat(getComputedStyle(card).marginTop) || 0
        const top = flow
        flow += heights[index]
        return top
      })
    }

    const update = () => {
      frame = 0
      if (!query.matches) return reset()
      const scrollY = window.scrollY
      const depths = cards.map(() => 0)
      for (let j = 1; j < cards.length; j++) {
        const top = Math.max(pins[j], containerTop + naturals[j] - scrollY)
        const start = pins[j - 1] + heights[j - 1]
        const span = Math.max(1, start - pins[j])
        const cover = Math.min(1, Math.max(0, (start - top) / span))
        if (cover === 0) break
        for (let i = 0; i < j; i++) depths[i] += cover
      }
      cards.forEach((card, index) => {
        const depth = depths[index]
        const scale = Math.max(baseScale, 1 - depth * itemScale)
        const dim = 1 - Math.pow(1 - dimAmount, depth)
        write(card, 'scale', depth < 0.001 ? '' : scale.toFixed(4))
        write(card, '--stack-dim', depth < 0.001 ? '' : dim.toFixed(3))
      })
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const remeasure = () => {
      measure()
      schedule()
    }

    const resizeObserver = new ResizeObserver(remeasure)
    resizeObserver.observe(document.body)
    cards.forEach((card) => resizeObserver.observe(card))
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', remeasure)
    query.addEventListener('change', remeasure)
    remeasure()

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', remeasure)
      query.removeEventListener('change', remeasure)
      reset()
    }
  }, [ref, itemScale, baseScale, dimAmount])
}
