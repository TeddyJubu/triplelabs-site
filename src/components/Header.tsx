import { ArrowUpRightIcon, ListIcon, XIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { NAV_LINKS } from '../content'
import { BrandLogo } from './BrandLogo'

export function Header({ onStartBrief }: { onStartBrief: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)

  function startBrief() {
    setMenuOpen(false)
    onStartBrief()
  }

  return (
    <header className="site-header">
      <div className="shell flex items-center justify-between">
        <BrandLogo />
        <nav className="desktop-nav" aria-label="Main navigation">
          {NAV_LINKS.map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <button className="header-cta" onClick={startBrief}>
          Start a project <ArrowUpRightIcon size={17} />
        </button>
        <button
          className="mobile-toggle icon-button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <XIcon size={24} /> : <ListIcon size={24} />}
        </button>
      </div>
      {menuOpen && (
        <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">
          {NAV_LINKS.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>
              {label}
              <ArrowUpRightIcon />
            </a>
          ))}
          <button onClick={startBrief}>
            Start a project <ArrowUpRightIcon />
          </button>
        </nav>
      )}
    </header>
  )
}
