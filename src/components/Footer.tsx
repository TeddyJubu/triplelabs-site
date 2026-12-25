import type { RidgelineColumn, RidgelineDitherFooterProps } from '@/components/ui/ridgeline-dither-footer'
import { lazy, Suspense, type ComponentType, type Ref } from 'react'
import { CONTACT_EMAIL, MAILTO, SERVICE_BANDS } from '../content'
import { useNearViewport } from '../hooks/useNearViewport'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

const RidgelineDitherFooter = lazy<ComponentType<RidgelineDitherFooterProps>>(() =>
  import('@/components/ui/ridgeline-dither-footer').catch(() => ({ default: () => <FooterPlaceholder /> })),
)

const HEIGHT = '620px'

const YEAR = new Date().getFullYear()

const COLUMNS: RidgelineColumn[] = [
  {
    title: 'Services',
    links: SERVICE_BANDS.map((band) => ({ label: band.label, href: '#services' })),
  },
  {
    title: 'Studio',
    links: [
      { label: 'Selected work', href: '#work' },
      { label: 'How we work', href: '#process' },
      { label: 'The studio', href: '#studio' },
      { label: 'People', href: '#team' },
      { label: 'FAQ', href: '#faq' },
    ],
  },
  {
    title: 'Contact',
    links: [
      { label: 'Start a brief', href: '#contact' },
      { label: CONTACT_EMAIL, href: MAILTO },
      { label: 'Back to top', href: '#top' },
    ],
  },
]

const PALETTE = {
  paper: '#dfe8d8',
  ink: '#242723',
  muted: '#62655b',
  line: '#75887729',
  tones: ['#dfe8d8', '#c8d6c0', '#b7c9aa', '#536136', '#242723', '#3a4231', '#2c3127'],
}

function FooterPlaceholder({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="tl-footer" aria-hidden="true" style={{ minHeight: HEIGHT, background: PALETTE.paper }} />
  )
}

export function Footer() {
  const reducedMotion = usePrefersReducedMotion()
  const [ref, near] = useNearViewport<HTMLDivElement>()

  if (!near) return <FooterPlaceholder ref={ref} />

  return (
    <Suspense fallback={<FooterPlaceholder />}>
      <RidgelineDitherFooter
        className="tl-footer"
        name="Triple Labs"
        brandHref="#top"
        logo={
          <span className="tl-footer-brand">
            <span className="tl-footer-chip" aria-hidden="true">
              <img src="/images/logo-mark.svg?v=5" alt="" width={26} height={26} decoding="async" />
            </span>
            <span className="tl-footer-wordmark">
              triple labs<span className="tl-footer-period">.</span>
            </span>
          </span>
        }
        tagline="AI and software that take the busywork off small teams."
        columns={COLUMNS}
        socials={[]}
        copyright={`© ${YEAR} Triple Labs. Independent studio — Dhaka & remote, working worldwide.`}
        credit={null}
        palette={PALETTE}
        interactive={!reducedMotion}
        altimeter={false}
        seed={3}
        fontFamily="var(--font-sans)"
        monoFamily="var(--font-mono)"
        maxWidth="var(--tl-footer-max)"
        height={HEIGHT}
        sceneMinHeight="300px"
      />
    </Suspense>
  )
}
