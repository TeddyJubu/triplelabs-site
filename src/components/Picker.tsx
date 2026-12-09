import {
  ArrowRightIcon,
  ChatCircleTextIcon,
  CheckIcon,
  ListChecksIcon,
  PlayIcon,
  ShieldCheckIcon,
  type Icon,
} from '@phosphor-icons/react'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import { animate, motion, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { motionTokens } from './arc/motion-tokens'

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
  const detailRef = useRef<HTMLDivElement>(null)
  const detailHeight = useRef<number | null>(null)
  const reduced = useReducedMotion()
  const stacked = useSyncExternalStore(
    subscribeStacked,
    () => window.matchMedia(STACKED_QUERY).matches,
    () => false,
  )

  // The incoming panel starts at the outgoing panel's height and settles at its own, so content below glides instead of jumping.
  useLayoutEffect(() => {
    const node = detailRef.current
    if (!node) return
    const from = detailHeight.current
    const to = node.offsetHeight
    detailHeight.current = to
    const observer = new ResizeObserver(() => {
      if (!node.style.height) detailHeight.current = node.offsetHeight
    })
    observer.observe(node)
    if (from === null || reduced || Math.abs(from - to) <= 1) return () => observer.disconnect()
    const controls = animate(node, { height: [from, to] }, {
      ...motionTokens.spring.smooth,
      onComplete: () => {
        node.style.height = ''
      },
    })
    return () => {
      observer.disconnect()
      controls.stop()
      node.style.height = ''
    }
  }, [active, reduced])

  function showStep(index: number) {
    flushSync(() => setActive(index))
    rootRef.current
      ?.querySelector<HTMLElement>('[role="tabpanel"][data-selected]')
      ?.focus({ preventScroll: true })
  }

  return (
    <div className="getting-started" ref={rootRef}>
      <p className="journey-intro">Three steps. No jargon.</p>
      <Tabs
        className="journey-tabs"
        value={String(active)}
        onValueChange={(value) => {
          if (value !== null) setActive(Number(value))
        }}
        orientation={stacked ? 'vertical' : 'horizontal'}
        activation="automatic"
      >
        <TabsList className="journey-steps" aria-label="Explore how we get started">
          {STEPS.map((item, index) => (
            <TabsTab
              key={item.title}
              value={String(index)}
              className="journey-step"
              // ui-sdk selects on arrow keys only; a tab that takes focus any other way (a screen reader, a script) selects too.
              onFocus={() => setActive(index)}
            >
              {active === index && (
                <motion.span
                  className="journey-step-selection"
                  layoutId="journey-step-selection"
                  layoutDependency={active}
                  transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
                  aria-hidden="true"
                />
              )}
              <span className="journey-step-label">
                <span className="journey-number">0{index + 1}</span>
                <span className="journey-step-copy">
                  <strong>{item.title}</strong>
                  <span>{item.hint}</span>
                </span>
                <item.icon size={26} aria-hidden="true" />
              </span>
            </TabsTab>
          ))}
        </TabsList>
        <div className="journey-detail" ref={detailRef}>
          {STEPS.map((step, index) => (
            <TabsPanel key={step.title} value={String(index)} className="journey-panel" tabIndex={-1}>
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
            </TabsPanel>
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
