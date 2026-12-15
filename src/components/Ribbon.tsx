import { Button } from '@ui-sdk/react/button'
import { lazy, Suspense, useState, type ComponentProps, type ComponentType, type Ref } from 'react'
import { useNearViewport } from '../hooks/useNearViewport'

const LOOP_TEXT = 'Human thinking. Working systems.'
const LOOP_CLASS = 'text-loop studio-text-ribbon'

function LoopPlaceholder({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return <div ref={ref} className={LOOP_CLASS} role="img" aria-label={LOOP_TEXT} />
}

const TextLoop = lazy<ComponentType<ComponentProps<typeof import('./TextLoop').TextLoop>>>(() =>
  import('./TextLoop').then(
    ({ TextLoop }) => ({ default: TextLoop }),
    () => ({ default: () => <LoopPlaceholder /> }),
  ),
)

const CAPABILITIES = [
  { label: 'AI agents', icon: 'ai-agents' },
  { label: 'Workflow automation', icon: 'workflow-automation' },
  { label: 'Internal tools', icon: 'internal-tools' },
  { label: 'Shopify ops', icon: 'shopify-ops' },
  { label: 'Websites', icon: 'websites' },
]

export function Ribbon() {
  const [paused, setPaused] = useState(false)
  const [loopRef, loopNear] = useNearViewport<HTMLDivElement>()

  return (
    <>
      <section className="hero-text-loop" aria-label="Our approach">
        <div className="shell loop-heading">
          <p>
            Small team. Real systems. <span>Shipped.</span>
          </p>
          <Button
            className="loop-toggle"
            aria-label={paused ? 'Play text animation' : 'Pause text animation'}
            onClick={() => setPaused(!paused)}
          >
            <span aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span>
            {paused ? 'Play' : 'Pause'}
          </Button>
        </div>
        {loopNear ? (
          <Suspense fallback={<LoopPlaceholder />}>
            <TextLoop
              text={LOOP_TEXT}
              shape="wave"
              speed={45}
              separator="✦"
              curviness={38}
              fontSize={38}
              fontWeight={650}
              letterSpacing={1}
              uppercase={false}
              color="#f5f4ee"
              ribbon
              ribbonColor="#344b3c"
              ribbonWidth={76}
              pauseOnHover={false}
              paused={paused}
              scrollVelocity={1}
              className="studio-text-ribbon"
            />
          </Suspense>
        ) : (
          <LoopPlaceholder ref={loopRef} />
        )}
      </section>
      <section className="capability-strip" aria-label="Our disciplines">
        <div className="shell">
          <span>WE BUILD</span>
          <div>
            {CAPABILITIES.map(({ label, icon }) => (
              <span key={icon} className="capability">
                <span className={`capability-icon capability-icon-${icon}`} aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
