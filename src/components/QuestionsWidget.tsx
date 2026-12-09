import { XIcon } from '@phosphor-icons/react'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import { useState } from 'react'
import { CONTACT_EMAIL, FAQS, MAILTO, QUESTIONS_WIDGET_FAQS } from '../content'
import { EyeTracker } from './EyeTracker'

interface QuestionsWidgetProps {
  onStartBrief: () => void
  briefOpen: boolean
}

export function QuestionsWidget({ onStartBrief, briefOpen }: QuestionsWidgetProps) {
  const [open, setOpen] = useState(false)
  const [touch] = useState(() => window.matchMedia('(hover: none)').matches)
  const [shownWithBrief, setShownWithBrief] = useState(briefOpen)
  if (shownWithBrief !== briefOpen) {
    setShownWithBrief(briefOpen)
    if (briefOpen) setOpen(false)
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="ask-launcher">
        <EyeTracker decorative shape="Ball" size={22} eyeScale={1.7} follow={40} within="#root" idle={touch} />
        <span>Questions?</span>
      </DialogTrigger>
      <DialogContent className="ask-dialog" keepMounted>
        <div className="ask-shell">
          <header className="ask-header">
            <DialogTitle>Questions for Triple Labs</DialogTitle>
            <DialogClose className="ask-close" aria-label="Close questions">
              <XIcon size={22} aria-hidden="true" />
            </DialogClose>
          </header>
          <div className="ask-conversation">
            <div className="ask-welcome">
              <h3>Quick questions?</h3>
              <p>The short answers are below. For anything else, email us.</p>
            </div>
            <div className="ask-faqs">
              {FAQS.filter(([question]) => QUESTIONS_WIDGET_FAQS.includes(question)).map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
          <div className="ask-contact-actions">
            <a href={MAILTO}>{CONTACT_EMAIL}</a>
            <button
              type="button"
              className="button button-dark"
              onClick={() => {
                setOpen(false)
                onStartBrief()
              }}
            >
              Prepare a project brief
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
