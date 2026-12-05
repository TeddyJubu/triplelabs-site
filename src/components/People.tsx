import { TEAM } from '../content'
import { SplitText } from './bits/SplitText'

export function People() {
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
        <div className="team-grid">
          {TEAM.map((member, index) => (
            <article key={member.name} className="team-card team-card--initials">
              {member.portrait ? (
                <div className="team-portrait-frame">
                  <img
                    className="team-portrait team-portrait--tile"
                    src={member.portrait}
                    srcSet={`${member.portrait.replace('.webp', '-480.webp')} 480w, ${member.portrait} 900w`}
                    sizes="(max-width: 767px) calc(100vw - 72px), (max-width: 1023px) 30vw, 18vw"
                    alt={`Illustrated portrait of ${member.name}`}
                    width={900}
                    height={900}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ) : (
                <div className="team-initial" aria-hidden="true">
                  {member.initial}
                </div>
              )}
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
