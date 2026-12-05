import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { BriefModal, type BriefController } from './components/BriefModal'
import { Noise } from './components/bits/Noise'
import { FAQ } from './components/FAQ'
import { FinalCTA } from './components/FinalCTA'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Modal } from './components/Modal'
import { People } from './components/People'
import { Process } from './components/Process'
import { QuestionsWidget } from './components/QuestionsWidget'
import { Ribbon } from './components/Ribbon'
import { ServiceCards } from './components/ServiceCards'
import { Studio } from './components/Studio'
import { SystemExamples } from './components/SystemExamples'
import { CONTACT_EMAIL, MAILTO, type SystemExample } from './content'
import { useRevealOnScroll } from './hooks/useRevealOnScroll'
import { useWebMcpTools, type BriefDraft } from './lib/webmcp'

function clearSubmittedParam() {
  window.history.replaceState(null, '', window.location.pathname + window.location.hash)
}

export default function App() {
  const [submitted, setSubmitted] = useState(
    () => new URLSearchParams(window.location.search).get('enquiry') === 'submitted',
  )
  const [briefOpen, setBriefOpen] = useState(false)
  const [briefSession, setBriefSession] = useState(0)
  const [example, setExample] = useState<SystemExample | null>(null)
  const briefController = useRef<BriefController>(null)

  useRevealOnScroll()

  function startBrief() {
    setExample(null)
    setSubmitted(false)
    openBrief()
  }

  function openBrief() {
    if (!briefOpen) setBriefSession((session) => session + 1)
    setBriefOpen(true)
  }

  function closeSubmitted() {
    setSubmitted(false)
    clearSubmittedParam()
  }

  useWebMcpTools({
    navigate(section) {
      if (document.querySelector('dialog[open], [role="dialog"][data-state="open"]'))
        throw new Error('Close the open dialog before navigating to a page section.')
      const target = document.getElementById(section)
      if (!target || target.hidden) throw new Error('This section is currently unavailable.')
      window.location.hash = section
      target.scrollIntoView({ behavior: 'instant', block: 'start' })
      return { status: 'navigated', section, url: window.location.href }
    },
    startBrief() {
      flushSync(startBrief)
      return { status: briefController.current?.status() ?? 'editing', sent: false }
    },
    prepareBrief(brief) {
      flushSync(startBrief)
      let draft: BriefDraft | undefined
      flushSync(() => {
        draft = briefController.current?.prepare(brief)
      })
      if (!draft) throw new Error('The enquiry form could not be opened. Please use Start a project.')
      return draft
    },
  })

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header onStartBrief={startBrief} />
      <Noise />
      <main id="main">
        <Hero onStartBrief={startBrief} />
        <Ribbon />
        <ServiceCards onStartBrief={startBrief} />
        <SystemExamples onExplore={setExample} />
        <Process />
        <Studio />
        <People />
        <FAQ />
        <FinalCTA onStartBrief={startBrief} />
      </main>
      <Footer />
      <QuestionsWidget onStartBrief={startBrief} briefOpen={briefOpen} />
      <BriefModal
        key={briefSession}
        open={briefOpen}
        controller={briefController}
        onClose={() => setBriefOpen(false)}
      />
      <Modal open={submitted} title="Check your submission." onClose={closeSubmitted}>
        <p className="modal-description">
          If you completed FormSubmit’s verification, your enquiry has been submitted to the provider. This page
          can’t confirm email delivery. For help, email <a href={MAILTO}>{CONTACT_EMAIL}</a>.
        </p>
        <button className="button button-orange" onClick={closeSubmitted}>
          Back to Triple Labs
        </button>
      </Modal>
      {example && (
        <Modal open title={example.detail} onClose={() => setExample(null)}>
          <p className="modal-description">{example.body}</p>
          <ol className="project-steps">
            {example.steps.map((step, index) => (
              <li key={step}>
                <span>0{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <p className="form-note">
            An illustrative system overview, not a client case study. The scope and integrations are tailored to
            each project.
          </p>
          <button
            className="button button-dark mt-6"
            onClick={() => {
              setExample(null)
              openBrief()
            }}
          >
            Build a system like this <ArrowUpRightIcon />
          </button>
        </Modal>
      )}
    </>
  )
}
