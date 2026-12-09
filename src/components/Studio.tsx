import { PRODUCT_STATUS, STUDIO_PROMISE, STUDIO_SUMMARY } from '../content'
import { SplitText } from './bits/SplitText'
import { StudioPlanet } from './StudioPlanet'
import './Studio.css'

export function Studio() {
  return (
    <section id="studio" className="studio-section studio-night">
      <div className="shell studio-grid">
        <div className="studio-copy reveal">
          <span className="eyebrow">03 / THE STUDIO</span>
          <SplitText>
            Small by design.
            <br />
            <span className="serif">Invested by nature.</span>
          </SplitText>
          <p>{STUDIO_SUMMARY}</p>
          <p>{PRODUCT_STATUS}</p>
          <p>{STUDIO_PROMISE}</p>
        </div>
      </div>
      <StudioPlanet />
    </section>
  )
}
