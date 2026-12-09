import { FAQS } from '../content'
import { Accordion05 } from './ui/accordion-05'
import { SplitText } from './bits/SplitText'

const ITEMS = FAQS.map(([title, content], index) => ({ id: String(index + 1).padStart(2, '0'), title, content }))

export function FAQ() {
  return (
    <section id="faq" className="section shell faq-section">
      <div className="section-heading reveal">
        <span className="eyebrow">05 / A FEW GOOD QUESTIONS</span>
        <div>
          <SplitText>
            Before we
            <br />
            <span className="serif">begin.</span>
          </SplitText>
          <p>Straight answers.</p>
        </div>
      </div>
      <Accordion05 items={ITEMS} defaultValue={ITEMS[0]?.id} className="faq-list reveal" />
    </section>
  )
}
