import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

export interface Headline {
  text: string
  accent: string
}

const TYPE_MS = 48
const ERASE_MS = 18
const PAUSE_MS = 450

// types a headline, holds it, erases it and types the next one, on a loop; each headline owns one full turn of `every` ms
export function TypedHeadline({ headlines, every = 30000 }: { headlines: Headline[]; every?: number }) {
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [count, setCount] = useState(0)
  const [erasing, setErasing] = useState(false)
  const { text, accent } = headlines[index]
  const shown = reduceMotion ? text.length : count

  useEffect(() => {
    if (reduceMotion) return
    let wait = TYPE_MS + (/[.,]/.test(text[count - 1] ?? '') ? 220 : 0)
    let step = () => setCount(count + 1)
    if (erasing && count > 0) { wait = ERASE_MS; step = () => setCount(count - 1) }
    else if (erasing) { wait = PAUSE_MS; step = () => { setErasing(false); setIndex((index + 1) % headlines.length) } }
    else if (count >= text.length) { wait = Math.max(2000, every - text.length * (TYPE_MS + ERASE_MS) - PAUSE_MS); step = () => setErasing(true) }
    const timer = window.setTimeout(step, wait)
    return () => window.clearTimeout(timer)
  }, [count, erasing, index, text, every, headlines.length, reduceMotion])

  const accentStart = text.indexOf(accent)
  const accentEnd = accentStart < 0 ? -1 : accentStart + accent.length
  // the untyped rest stays in place, invisible, so the lines never reflow while the pen catches up
  const part = (from: number, to: number, hidden: boolean) => {
    const cuts = [from, accentStart, accentEnd, to].filter((cut) => cut >= from && cut <= to).sort((a, b) => a - b)
    return cuts.slice(1).map((cut, i) => cut > cuts[i] && (
      <span
        key={`${hidden}-${cuts[i]}`}
        className={cuts[i] >= accentStart && cut <= accentEnd ? 'blur-text-accent' : undefined}
        style={hidden ? { visibility: 'hidden' } : undefined}
      >
        {text.slice(cuts[i], cut)}
      </span>
    ))
  }

  return (
    <h1 className="typed-headline" aria-label={headlines[0].text}>
      <span aria-hidden="true">
        {part(0, shown, false)}
        {!reduceMotion && <span className={`typed-caret${count >= text.length && !erasing ? ' is-resting' : ''}`} />}
        {part(shown, text.length, true)}
      </span>
    </h1>
  )
}
