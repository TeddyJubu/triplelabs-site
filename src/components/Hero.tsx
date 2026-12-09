import { ArrowUpRightIcon, SparkleIcon } from '@phosphor-icons/react'
import { BlurText } from './BlurText'
import Magnet from './bits/Magnet'
import { CursorGrid } from './CursorGrid'
import { DitherVeil } from './DitherVeil'
import { ScrollRevealWords } from './ScrollRevealWords'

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
  return (
    <section className="hero hero-centered shell" id="top">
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
        <div className="hero-lower" data-stagger-children>
          <ScrollRevealWords text="We connect your tools, automate the repetitive work, and build the software you’ve been missing, so your team spends its day on work that matters. Start with one problem." />
          <div className="hero-actions">
            <Magnet padding={70} magnetStrength={7} maxOffset={7}>
              <button className="button button-dark" onClick={onStartBrief}>
                Tell us what’s slowing you down <ArrowUpRightIcon size={19} />
              </button>
            </Magnet>
          </div>
          <div className="hero-footnote">
            <SparkleIcon className="tiny-cross" size={15} /> Takes two minutes. We reply within one business day.
          </div>
        </div>
      </div>
    </section>
  )
}
