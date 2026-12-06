import { ArrowRightIcon, CheckIcon } from '@phosphor-icons/react'
import { PROCESS_STEPS } from '../content'

export function Process() {
  return (
    <section id="process" className="section shell process-section">
      <div className="section-heading reveal">
        <span className="eyebrow">02 / HOW WE WORK</span>
        <div>
          <h2>
            From “what if”
            <br />
            to <span className="serif">“it works.”</span>
          </h2>
          <p>One useful version first. Scope, milestones and cost agreed before we build.</p>
        </div>
      </div>
      <div className="process-grid">
        {PROCESS_STEPS.map(([title, text], index) => (
          <article key={title} className="process-step reveal">
            <div className="step-top">
              <span>0{index + 1}</span>
              {index < PROCESS_STEPS.length - 1 ? (
                <ArrowRightIcon size={21} aria-hidden="true" />
              ) : (
                <CheckIcon size={21} aria-hidden="true" />
              )}
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
