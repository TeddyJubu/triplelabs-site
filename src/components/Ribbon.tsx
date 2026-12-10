import { Button } from '@ui-sdk/react/button'
import { useState } from 'react'
import { TextLoop } from './TextLoop'

const CAPABILITIES = [
  { label: 'AI agents', icon: 'ai-agents' },
  { label: 'Workflow automation', icon: 'workflow-automation' },
  { label: 'Internal tools', icon: 'internal-tools' },
  { label: 'Shopify ops', icon: 'shopify-ops' },
  { label: 'Websites', icon: 'websites' },
]

export function Ribbon() {
  const [paused, setPaused] = useState(false)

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
        <TextLoop
          text="Human thinking. Working systems."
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
