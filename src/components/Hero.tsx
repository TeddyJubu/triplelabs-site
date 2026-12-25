import { ArrowUpRightIcon, SparkleIcon } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import Magnet from './bits/Magnet'
import { CursorGrid } from './CursorGrid'

function HeroArtwork() {
  const slotRef = useRef<HTMLDivElement>(null)
  const botRef = useRef<HTMLDivElement>(null)

  // the bot and its pen words load once the page has painted; the poster stays if WebGL is unavailable
  useEffect(() => {
    const slot = slotRef.current
    const host = botRef.current
    if (!slot || !host) return
    let cancelled = false
    const cleanups: Array<() => void> = []
    const start = () => {
      const pick = document.documentElement.dataset.heroBot
      if (pick === 'troupe') {
        Promise.all([import('./hero-bot/heroBot.js'), import('./hero-bot/cast.js'), import('./hero-bot/troupe.js')])
          .then(([{ mountHeroBot }, { CAST }, { mountTroupe }]) => { if (!cancelled) cleanups.push(mountTroupe(slot, mountHeroBot, CAST)) })
          .catch((error) => console.warn('Hero troupe unavailable', error))
      } else {
        const character = pick
          ? import('./hero-bot/cast.js').then(({ CAST }) => CAST.find((member) => member.id === pick)?.bot)
          : Promise.resolve(undefined)
        Promise.all([import('./hero-bot/heroBot.js'), character])
          .then(([{ mountHeroBot }, bot]) => { if (!cancelled) cleanups.push(mountHeroBot(host, bot)) })
          .catch((error) => console.warn('Hero bot unavailable, keeping the still image', error))
      }
      if (!pick) {
        import('./hero-bot/penWords.js')
          .then(({ mountPenWords }) => { if (!cancelled) cleanups.push(mountPenWords(slot)) })
          .catch((error) => console.warn('Hero pen words unavailable', error))
      }
    }
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 1))
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout
    let handle = 0
    const schedule = () => { handle = idle(start, { timeout: 1500 }) }
    if (document.readyState === 'complete') schedule()
    else window.addEventListener('load', schedule, { once: true })
    return () => {
      cancelled = true
      window.removeEventListener('load', schedule)
      cancelIdle(handle)
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [])

  return (
    <div className="hero-artwork hero-artwork--bot" ref={slotRef}>
      <div className="hero-bot" ref={botRef} aria-hidden="true" />
    </div>
  )
}

export function Hero({ onStartBrief }: { onStartBrief: () => void }) {
  return (
    <section className="hero hero-centered launch-hero shell" id="top">
      <CursorGrid />
      <div className="hero-copy" data-reveal-whole>
        <div className="eyebrow hero-eyebrow">
          <span className="orange-dot" /> AI · AUTOMATION · SOFTWARE, FOR SMALL TEAMS
        </div>
        <h1>Let AI handle the <span className="blur-text-accent">boring parts</span> of your business.</h1>
        <div className="hero-lower">
          <p>We build AI agents, connect your tools and automate the repetitive work, so your team can focus on what matters.</p>
          <div className="hero-actions">
            <Magnet padding={40} magnetStrength={7} maxOffset={7}>
              <button type="button" className="button button-dark" onClick={onStartBrief}>
                Tell us what’s slowing you down <ArrowUpRightIcon size={19} />
              </button>
            </Magnet>
            <a className="button button-outline launch-work-link" href="#work">
              See our work <ArrowUpRightIcon size={19} />
            </a>
          </div>
          <div className="hero-footnote">
            <SparkleIcon className="tiny-cross" size={15} /> Takes two minutes. We reply within one business day.
          </div>
        </div>
        <HeroArtwork />
      </div>
    </section>
  )
}
