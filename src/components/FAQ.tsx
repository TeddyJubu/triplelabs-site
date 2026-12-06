import { FAQS } from '../content'
import { Accordion } from './arc/accordion/accordion'
import { SplitText } from './bits/SplitText'

const ITEMS = FAQS.map(([title, answer]) => ({ title, content: <p>{answer}</p> }))

export function FAQ() {
  return (
    <section id="faq" className="section shell faq-section">
      <div className="reveal">
        <span className="eyebrow">05 / A FEW GOOD QUESTIONS</span>
        <SplitText>
          Before we
          <br />
          <span className="serif">begin.</span>
        </SplitText>
        <p>Straight answers.</p>
      </div>
      <Accordion
        bare
        items={ITEMS}
        className="faq-list reveal"
        itemClassName="faq-item"
        iconClassName="faq-chevron"
        icon={
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4 6.5L8 9.5L12 6.5" />
          </svg>
        }
      />
    </section>
  )
}
