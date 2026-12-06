import { CONTACT_EMAIL, MAILTO } from '../content'

export function FinalCTA({ onStartBrief }: { onStartBrief: () => void }) {
  return (
    <section className="contact-section" id="contact">
      <div className="shell contact-inner reveal">
        <div>
          <span className="eyebrow">ONE PROBLEM IS ENOUGH</span>
          <h2>
            What’s slowing you down?
            <br />
            <span className="serif">Let’s work on it.</span>
          </h2>
          <p className="contact-note">
            Tell us the task, the tools and the result you want. We’ll reply within one business day. Or email{' '}
            <a href={MAILTO}>{CONTACT_EMAIL}</a>.
          </p>
        </div>
        <button onClick={onStartBrief} className="contact-button" type="button">
          <span className="contact-emblem" aria-hidden="true">
            <img src="/images/triple-labs-logo.svg?v=4" alt="" width={1040} height={820} loading="lazy" decoding="async" />
          </span>
          <span className="contact-button-label">Start a brief</span>
        </button>
      </div>
    </section>
  )
}
