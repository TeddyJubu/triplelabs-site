import RidgelineDitherFooter, { type RidgelineColumn } from '@/components/ui/ridgeline-dither-footer'
import { CONTACT_EMAIL, MAILTO, SERVICE_BANDS } from '../content'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

const YEAR = new Date().getFullYear()

const COLUMNS: RidgelineColumn[] = [
  {
    title: 'Services',
    links: SERVICE_BANDS.map((band) => ({ label: band.label, href: '#services' })),
  },
  {
    title: 'Studio',
    links: [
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

export function Footer() {
  const reducedMotion = usePrefersReducedMotion()

  return (
    <RidgelineDitherFooter
      className="tl-footer"
      name="Triple Labs"
      brandHref="#top"
      logo={
        <span className="tl-footer-brand" aria-hidden="true">
          <span className="tl-footer-chip">
            <img src="/images/logo-mark.svg?v=5" alt="" width={26} height={26} decoding="async" />
          </span>
          <img
            className="tl-footer-wordmark"
            src="/images/triple-labs-wordmark.svg?v=5"
            alt=""
            width={1034}
            height={218}
            decoding="async"
          />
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
      height="620px"
      sceneMinHeight="300px"
    />
  )
}
