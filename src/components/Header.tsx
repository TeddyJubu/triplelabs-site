import { ArrowUpRightIcon, ListIcon, XIcon } from '@phosphor-icons/react'
import { NAV_LINKS } from '../content'
import { SiteHeader } from './arc/blocks/site-header/site-header'

const ITEMS = NAV_LINKS.map(([href, label]) => ({ value: href, label, href }))

export function Header({ onStartBrief }: { onStartBrief: () => void }) {
  return (
    <SiteHeader
      variant="simple"
      sticky={false}
      className="site-header"
      innerClassName="shell"
      navClassName="desktop-nav"
      menuButtonClassName="mobile-toggle icon-button"
      label="Main navigation"
      sheetLabel="Mobile navigation"
      brand={{
        name: 'Triple Labs home',
        href: '/',
        className: 'brand',
        mark: (
          <img
            className="brand-logo"
            src="/images/triple-labs-horizontal.svg?v=4"
            alt="Triple Labs"
            width={292}
            height={64}
            decoding="async"
          />
        ),
      }}
      items={ITEMS}
      current=""
      secondaryAction={null}
      primaryAction={{
        label: 'Start a project',
        onClick: onStartBrief,
        className: 'header-cta',
        icon: <ArrowUpRightIcon size={17} />,
      }}
      menuIcon={<ListIcon size={24} />}
      closeIcon={<XIcon size={24} />}
      sheetIcon={<ArrowUpRightIcon />}
    />
  )
}
