import { ArrowUpRightIcon, SparkleIcon } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { BlurText } from './BlurText'
import { CursorGrid } from './CursorGrid'
import { DitherVeil } from './DitherVeil'

function HeroArtwork() {
  return (
    <div className="hero-artwork">
      <img
        src="/images/connected-systems-hero.webp"
        alt="Interlocking sage glass loops connecting smaller nodes around a terracotta sphere"
        width={1254}
        height={1254}
        fetchPriority="high"
        decoding="async"
      />
      <DitherVeil
        src="/images/connected-systems-hero.webp"
        className="hero-dither"
        pattern="bayer"
        inkColor="#536136"
        paperColor="#b7c9aa"
        levels={4}
        pixelSize={2}
        revealRadius={90}
        wander
      />
    </div>
  )
}

export function Hero({ onStartBrief }: { onStartBrief: () => void }) {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const progress = motionQuery.matches ? 0 : Math.max(0, Math.min(1, -rect.top / rect.height))
      section.style.setProperty('--hero-scroll', String(progress))
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motionQuery.addEventListener('change', schedule)
    update()
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motionQuery.removeEventListener('change', schedule)
    }
  }, [])

  return (
    <section ref={sectionRef} className="hero hero-centered shell" id="top">
      <CursorGrid />
      <div className="hero-copy">
        <div className="eyebrow hero-eyebrow">
          <span className="orange-dot" /> AI · AUTOMATION · SOFTWARE, FOR SMALL TEAMS
        </div>
        <BlurText
          as="h1"
          text="Let AI handle the boring parts of your business."
          accentText="boring parts"
          delay={100}
          animateBy="words"
          direction="top"
        />
        <HeroArtwork />
        <p>
          We connect your tools, automate the repetitive work, and build the software you’ve been missing, so
          your team spends its day on work that matters. Start with one problem.
        </p>
        <div className="hero-actions">
          <button className="button button-dark" onClick={onStartBrief}>
            Tell us what’s slowing you down <ArrowUpRightIcon size={19} />
          </button>
        </div>
        <div className="hero-footnote">
          <SparkleIcon className="tiny-cross" size={15} /> Takes two minutes. We reply within one business day.
        </div>
      </div>
    </section>
  )
}
