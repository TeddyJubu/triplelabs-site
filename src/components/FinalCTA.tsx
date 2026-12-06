import { CONTACT_EMAIL, MAILTO } from '../content'
import Magnet from './bits/Magnet'
import { SplitText } from './bits/SplitText'

export function FinalCTA({ onStartBrief }: { onStartBrief: () => void }) {
  return (
    <section className="contact-section" id="contact">
      <div className="shell contact-inner reveal">
        <div>
          <span className="eyebrow">ONE PROBLEM IS ENOUGH</span>
          <SplitText>
            What’s slowing you down?
            <br />
            <span className="serif">Let’s work on it.</span>
          </SplitText>
          <p className="contact-note">
            Tell us the task, the tools and the result you want. We’ll reply within one business day. Or email{' '}
            <a href={MAILTO}>{CONTACT_EMAIL}</a>.
          </p>
        </div>
        <button onClick={onStartBrief} className="contact-button" type="button">
          <span className="contact-emblem" aria-hidden="true">
            <Magnet padding={120} magnetStrength={5} maxOffset={14} className="contact-emblem-magnet" style={{ display: 'block' }}>
              <img src="/images/triple-labs-logo.svg?v=4" alt="" width={1040} height={820} loading="lazy" decoding="async" />
            </Magnet>
          </span>
          <span className="contact-button-label">Start a brief</span>
        </button>
      </div>
    </section>
  )
}
