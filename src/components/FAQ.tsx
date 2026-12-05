import { useState } from 'react'
import { FAQS } from '../content'

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <section id="faq" className="section shell faq-section">
      <div className="reveal">
        <span className="eyebrow">05 / A FEW GOOD QUESTIONS</span>
        <h2>
          Before we
          <br />
          <span className="serif">begin.</span>
        </h2>
        <p>Straight answers.</p>
      </div>
      <div className="faq-list reveal">
        {FAQS.map(([question, answer], index) => {
          const isOpen = open === index
          return (
            <div key={question} className={`faq-item t-acc ${isOpen ? 'is-open' : ''}`} data-open={isOpen}>
              <h3>
                <button
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${index}`}
                  id={`faq-question-${index}`}
                  onClick={() => setOpen(isOpen ? null : index)}
                >
                  {question}
                  <span className="t-acc-chevron" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M4 6.5L8 9.5L12 6.5" />
                    </svg>
                  </span>
                </button>
              </h3>
              <div
                id={`faq-panel-${index}`}
                role="region"
                aria-labelledby={`faq-question-${index}`}
                className="t-acc-panel"
                aria-hidden={!isOpen}
                inert={!isOpen}
              >
                <div className="t-acc-panel-inner">
                  <p>{answer}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
