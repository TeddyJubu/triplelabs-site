import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { SERVICE_BANDS } from '../content'
import { BlurText } from './BlurText'
import { Picker } from './Picker'
import { useScrollStack } from './bits/useScrollStack'
import { SplitText } from './bits/SplitText'

const ICON_SIZES = '(max-width: 767px) 200px, 280px'

function iconSrcSet(src: string) {
  const stem = src.replace(/\.webp$/, '')
  return `${stem}-280.webp 280w, ${stem}-400.webp 400w, ${src} 560w`
}

function useStickyStack() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cards = Array.from(ref.current?.querySelectorAll<HTMLElement>('.service-band') ?? [])
    const update = () => {
      cards.forEach((card, index) => {
        const top = Math.min(110 + index * 8, window.innerHeight - card.offsetHeight - 24)
        card.style.setProperty('--card-sticky-top', `${top}px`)
      })
    }
    update()
    const observer = new ResizeObserver(update)
    cards.forEach((card) => observer.observe(card))
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  useScrollStack(ref)

  return ref
}

export function ServiceCards({ onStartBrief }: { onStartBrief: () => void }) {
  const bandsRef = useStickyStack()

  return (
    <section className="services-page shell" id="services" aria-labelledby="services-title">
      <header className="services-intro">
        <p className="services-kicker">01 / WHAT WE DO</p>
        <BlurText
          as="h2"
          id="services-title"
          text="Less busywork. More business."
          accentText="More business."
          delay={100}
          animateBy="words"
          direction="top"
        />
        <p className="services-intro-summary">
          You don’t need to speak AI. Tell us the task that eats your week, and we’ll build the thing that
          handles it.
        </p>
      </header>
      <section aria-labelledby="services-explained-title">
        <div className="services-section-heading">
          <SplitText id="services-explained-title">What we build</SplitText>
          <p>Seven things we do often. Every project is scoped with you before we write a line of code.</p>
        </div>
        <div className="service-bands" ref={bandsRef}>
          {SERVICE_BANDS.map((band, index) => (
            <article key={band.title} className={`service-band service-band--${band.tone}`}>
              <div className="service-band-content">
                <div className="service-band-heading">
                  <h3>{band.label}</h3>
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                </div>
                <div className="service-band-details">
                  <div>
                    <h4>{band.title}</h4>
                    <p>{band.description}</p>
                  </div>
                  <div className="service-band-example">
                    <h4>For example</h4>
                    <p>{band.example}</p>
                  </div>
                </div>
                <p className="service-band-benefit">
                  <strong>The outcome</strong>
                  {band.benefit}
                </p>
              </div>
              <div className="service-band-icon">
                <img
                  src={band.image}
                  srcSet={iconSrcSet(band.image)}
                  sizes={ICON_SIZES}
                  alt={band.imageAlt}
                  width={560}
                  height={560}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="services-start" aria-labelledby="getting-started-title">
        <SplitText id="getting-started-title">Pick one thing that takes too long.</SplitText>
        <Picker onStart={onStartBrief} />
        <div className="services-next">
          <div>
            <SplitText>What should we take off your plate?</SplitText>
            <p>A few sentences is enough. No need to pick a service.</p>
          </div>
          <button className="button button-dark" onClick={onStartBrief}>
            Start my brief <ArrowUpRightIcon size={20} />
          </button>
        </div>
      </section>
    </section>
  )
}
