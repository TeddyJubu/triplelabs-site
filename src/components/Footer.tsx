import { ArrowUpRightIcon } from '@phosphor-icons/react'
import { CONTACT_EMAIL, MAILTO } from '../content'
import { BrandLogo } from './BrandLogo'

const YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="site-footer shell">
      <div className="footer-top">
        <BrandLogo footer />
        <p>
          AI and software that take
          <br />
          the busywork off small teams.
        </p>
        <div className="footer-contact">
          <a href={MAILTO}>{CONTACT_EMAIL}</a>
          <a href="#contact">Start a brief</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {YEAR} Triple Labs</span>
        <span>Independent studio. Dhaka & remote, working worldwide.</span>
        <a href="#top">
          Back to top <ArrowUpRightIcon size={14} />
        </a>
      </div>
    </footer>
  )
}
