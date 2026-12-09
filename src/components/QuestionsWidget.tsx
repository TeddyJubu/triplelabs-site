import { XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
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
  const dialogRef = useRef<HTMLDialogElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!open) {
      dialog?.close()
      return
    }
    const previousOverflow = document.body.style.overflow
    dialog?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        className="ask-launcher"
        aria-haspopup="dialog"
        aria-controls="ask-dialog"
        onClick={() => setOpen(true)}
      >
        <EyeTracker decorative shape="Ball" size={22} eyeScale={1.7} follow={40} within="#root" idle={touch} />
        <span>Questions?</span>
      </button>
      <dialog
        ref={dialogRef}
        id="ask-dialog"
        className="ask-dialog"
        aria-labelledby="ask-title"
        onClose={() => {
          if (!document.querySelector('dialog[open]')) launcherRef.current?.focus()
        }}
        onCancel={(event) => {
          event.preventDefault()
          close()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close()
        }}
      >
        <div className="ask-shell">
          <header className="ask-header">
            <h2 id="ask-title">Questions for Triple Labs</h2>
            <button type="button" className="ask-close" onClick={close} aria-label="Close questions">
              <XIcon size={22} aria-hidden="true" />
            </button>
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
                dialogRef.current?.close()
                close()
                onStartBrief()
              }}
            >
              Prepare a project brief
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}
