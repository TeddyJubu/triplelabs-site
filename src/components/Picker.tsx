import {
  ArrowRightIcon,
  ChatCircleTextIcon,
  CheckIcon,
  ListChecksIcon,
  PlayIcon,
  ShieldCheckIcon,
  type Icon,
} from '@phosphor-icons/react'
import { useState } from 'react'

interface PickerStep {
  title: string
  hint: string
  icon: Icon
  description: string
  exampleTitle: string
  example: string
  notes: string[]
}

const STEPS: PickerStep[] = [
  {
    title: 'Show us the task',
    hint: 'Walk us through how you do it today.',
    icon: ChatCircleTextIcon,
    description: 'Tell us how it works now and where it hurts. Plain words are perfect.',
    exampleTitle: 'It can be as simple as this',
    example: '“I spend every morning answering the same customer questions. Can you help with that?”',
    notes: ['What you do now', 'What takes too long', 'What you wish was easier'],
  },
  {
    title: 'Agree on a plan',
    hint: 'Scope, timeline and price, in writing.',
    icon: ListChecksIcon,
    description:
      'Together, we agree on one useful first step. We explain what we suggest, what it will cost to build and run, and what you’ll be able to try.',
    exampleTitle: 'An example first step',
    example: 'A helper that prepares answers to common questions. You check every reply before it goes out.',
    notes: ['A clear first goal', 'Build and running costs', 'What you will be able to try'],
  },
  {
    title: 'Use it for real',
    hint: 'We launch it with you and stay close.',
    icon: PlayIcon,
    description:
      'We build and test the agreed tool, walk you through it, and explain what still needs your attention. You get to try it on your everyday work.',
    exampleTitle: 'See the difference for yourself',
    example:
      'Open a customer question, review the suggested reply, and decide what to send. We show you each step.',
    notes: ['A guided walkthrough', 'Practice with a real task', 'Clear limits and instructions'],
  },
]

export function Picker({ onStart }: { onStart: () => void }) {
  const [active, setActive] = useState(0)
  const step = STEPS[active]

  return (
    <div className="getting-started">
      <p className="journey-intro">Three steps. No jargon.</p>
      <div className="journey-steps" role="group" aria-label="Explore how we get started">
        {STEPS.map((item, index) => (
          <button
            key={item.title}
            type="button"
            className={`journey-step ${active === index ? 'is-active' : ''}`}
            aria-pressed={active === index}
            aria-controls="journey-detail"
            onClick={() => setActive(index)}
          >
            <span className="journey-number">0{index + 1}</span>
            <span className="journey-step-copy">
              <strong>{item.title}</strong>
              <span>{item.hint}</span>
            </span>
            <item.icon size={26} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div id="journey-detail" className="journey-detail" aria-live="polite" aria-atomic="true">
        <div className="journey-panel">
          <div className="journey-explanation">
            <span className="journey-eyebrow">STEP {active + 1} OF 3</span>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
            <button
              type="button"
              className="button button-dark journey-next"
              onClick={() => (active < 2 ? setActive(active + 1) : onStart())}
            >
              {active < 2 ? 'See the next step' : 'Start my brief'}
              <ArrowRightIcon size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="journey-example">
            <span className="journey-example-icon">
              <step.icon size={32} aria-hidden="true" />
            </span>
            <h4>{step.exampleTitle}</h4>
            <p>{step.example}</p>
            <ul>
              {step.notes.map((note) => (
                <li key={note}>
                  <CheckIcon size={17} weight="bold" aria-hidden="true" />
                  {note}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="journey-control">
        <ShieldCheckIcon size={32} aria-hidden="true" />
        <div>
          <h3>You stay in charge.</h3>
          <p>
            You decide what it can see, what it can do alone, and what needs your OK. Start with drafts you
            approve, and hand over more when you trust it.
          </p>
        </div>
      </div>
    </div>
  )
}
