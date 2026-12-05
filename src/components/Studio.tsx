import { CubeIcon } from '@phosphor-icons/react'
import { PRODUCT_STATUS, STUDIO_SUMMARY } from '../content'

export function Studio() {
  return (
    <section id="studio" className="studio-section">
      <div className="shell studio-grid">
        <div className="studio-art reveal" data-reveal-whole aria-hidden="true">
          <div className="studio-orbit orbit-one" />
          <div className="studio-orbit orbit-two" />
          <div className="studio-orbit orbit-three" />
          <div className="studio-center">
            <CubeIcon size={43} weight="light" />
          </div>
          <span className="orbit-label label-one">THINK</span>
          <span className="orbit-label label-two">BUILD</span>
          <span className="orbit-label label-three">CONNECT</span>
          <span className="studio-art-note">THINK · BUILD · CONNECT. THAT’S THE WHOLE STUDIO.</span>
        </div>
        <div className="studio-copy reveal">
          <span className="eyebrow">03 / THE STUDIO</span>
          <h2>
            Small by design.
            <br />
            <span className="serif">Invested by nature.</span>
          </h2>
          <p>{STUDIO_SUMMARY}</p>
          <p>{PRODUCT_STATUS}</p>
          <p>
            No account managers and no hand-offs. You talk to the people building your project, from the first
            call to launch day.
          </p>
        </div>
      </div>
    </section>
  )
}
