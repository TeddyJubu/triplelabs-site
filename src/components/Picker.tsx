import {
  ArrowRightIcon,
  ChatCircleTextIcon,
  CheckIcon,
  ListChecksIcon,
  PlayIcon,
  ShieldCheckIcon,
  type Icon,
} from '@phosphor-icons/react'
import { useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './arc/tabs/tabs'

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

const STACKED_QUERY = '(max-width: 767px)'

function subscribeStacked(onChange: () => void) {
  const query = window.matchMedia(STACKED_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function Picker({ onStart }: { onStart: () => void }) {
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const stacked = useSyncExternalStore(
    subscribeStacked,
    () => window.matchMedia(STACKED_QUERY).matches,
    () => false,
  )

  function showStep(index: number) {
    flushSync(() => setActive(index))
    rootRef.current
      ?.querySelector<HTMLElement>('[role="tabpanel"]:not([inert])')
      ?.focus({ preventScroll: true })
  }

  return (
    <div className="getting-started" ref={rootRef}>
      <p className="journey-intro">Three steps. No jargon.</p>
      <Tabs
        value={String(active)}
        onValueChange={(value) => setActive(Number(value))}
        orientation={stacked ? 'vertical' : 'horizontal'}
      >
        <TabsList bare className="journey-steps" aria-label="Explore how we get started">
          {STEPS.map((item, index) => (
            <TabsTrigger
              bare
              key={item.title}
              value={String(index)}
              className="journey-step"
              selectionClassName="journey-step-selection"
              labelClassName="journey-step-label"
            >
              <span className="journey-number">0{index + 1}</span>
              <span className="journey-step-copy">
                <strong>{item.title}</strong>
                <span>{item.hint}</span>
              </span>
              <item.icon size={26} aria-hidden="true" />
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="journey-detail">
          {STEPS.map((step, index) => (
            <TabsContent bare key={step.title} value={String(index)} className="journey-panel">
              <div className="journey-explanation">
                <span className="journey-eyebrow">STEP {index + 1} OF 3</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
                <button
                  type="button"
                  className="button button-dark journey-next"
                  onClick={() => (index < 2 ? showStep(index + 1) : onStart())}
                >
                  {index < 2 ? 'See the next step' : 'Start my brief'}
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
            </TabsContent>
          ))}
        </div>
      </Tabs>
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
