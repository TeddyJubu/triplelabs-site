import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { CAST, type CastMember } from './hero-bot/cast.js'
import { mountHeroBot } from './hero-bot/heroBot.js'
import '../styles/cast.css'

function CastCard({ member, index }: { member: CastMember; index: number }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    try {
      return mountHeroBot(host, member.bot)
    } catch (error) {
      console.warn(`${member.name} could not start`, error)
    }
  }, [member])

  return (
    <article className="cast-card" style={{ '--cast-tint': member.tint } as CSSProperties}>
      <div className="cast-stage" data-bot-stage>
        <span className="cast-index">{String(index + 1).padStart(2, '0')}</span>
        <div className="cast-slot">
          <div className="cast-bot" ref={hostRef} aria-hidden="true" />
        </div>
      </div>
      <div className="cast-copy">
        <p className="cast-role">{member.role}</p>
        <h2>{member.name}</h2>
        <p className="cast-blurb">{member.blurb}</p>
        <ul className="cast-traits">
          {member.traits.map((trait) => (
            <li key={trait}>{trait}</li>
          ))}
        </ul>
        <dl className="cast-tries">
          {member.tries.map(([action, result]) => (
            <div key={action}>
              <dt>{action}</dt>
              <dd>{result}</dd>
            </div>
          ))}
        </dl>
        <a className="cast-link" href={`/v3/hero/?bot=${member.id}`}>
          See {member.name} in the hero <ArrowUpRightIcon size={15} />
        </a>
      </div>
    </article>
  )
}

export function Cast() {
  return (
    <main className="cast shell">
      <header className="cast-header">
        <div className="eyebrow">
          <span className="orange-dot" /> V3 · CHARACTER STUDY · NOT ON THE LIVE SITE
        </div>
        <h1>
          Meet the <em>cast.</em>
        </h1>
        <p>
          Six takes on the fluffy bot, each with its own colour, outfit, temper and things to say. They all watch your
          cursor. Poke one, click beside it, double-click it for a twirl, or leave them alone and see who nods off first.
        </p>
        <a className="cast-link" href="/v3/hero/">
          See them come and go in the hero <ArrowUpRightIcon size={15} />
        </a>
      </header>
      <div className="cast-grid">
        {CAST.map((member, index) => (
          <CastCard key={member.id} member={member} index={index} />
        ))}
      </div>
    </main>
  )
}
