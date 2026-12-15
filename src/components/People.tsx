import { TEAM } from '../content'
import { useRef } from 'react'
import { SplitText } from './bits/SplitText'
import { useTiltedCards } from './bits/useTiltedCards'

const PORTRAIT_WIDTHS = [480, 640, 960, 1400]
const PORTRAIT_SIZES = '(max-width: 767px) calc(100vw - 72px), (max-width: 1023px) 27vw, 16vw'

function portraitSrcSet(stem: string, format: 'avif' | 'webp') {
  return PORTRAIT_WIDTHS.map((width) => `${stem}-${width}.${format} ${width}w`).join(', ')
}

export function People() {
  const gridRef = useRef<HTMLDivElement>(null)
  useTiltedCards(gridRef, '.team-card')

  return (
    <section id="team" className="team-section" aria-labelledby="team-title">
      <div className="shell team-shell">
        <div className="team-kicker">
          <span>04 / OUR TEAM</span>
          <p>
            Three people.
            <br />
            Every project.
          </p>
        </div>
        <SplitText id="team-title" className="team-title">
          People
        </SplitText>
        <div className="team-grid" ref={gridRef}>
          {TEAM.map((member, index) => (
            <article key={member.name} className="team-card team-card--initials">
              {member.portrait ? (
                <div className="team-portrait-frame">
                  <picture>
                    <source type="image/avif" srcSet={portraitSrcSet(member.portrait, 'avif')} sizes={PORTRAIT_SIZES} />
                    <img
                      className="team-portrait team-portrait--tile"
                      src={`${member.portrait}-960.webp`}
                      srcSet={portraitSrcSet(member.portrait, 'webp')}
                      sizes={PORTRAIT_SIZES}
                      alt={`Illustrated portrait of ${member.name}`}
                      width={960}
                      height={960}
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                </div>
              ) : (
                <div className="team-initial" aria-hidden="true">
                  {member.initial}
                </div>
              )}
              <span className="team-card-glare" aria-hidden="true" />
              <div className="team-card-top">
                <span className="team-card-index">0{index + 1}</span>
              </div>
              <div className="team-card-caption">
                <h3>{member.name}</h3>
                <p>{member.role}</p>
                <p>{member.line}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="team-bottom">
          <p>
            Your project <span>gets all three of us.</span>
          </p>
        </div>
      </div>
    </section>
  )
}
