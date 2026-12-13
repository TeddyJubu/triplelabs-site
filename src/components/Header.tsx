import { ArrowUpRightIcon, ListIcon, XIcon } from '@phosphor-icons/react'
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList } from '@ui-sdk/react/navigation-menu'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { CONTACT_EMAIL, MAILTO, NAV_LINKS } from '../content'
import { motionTokens } from './arc/motion-tokens'
import styles from './Header.module.css'

/** Matches the site's mobile breakpoint; the stylesheet collapses the bar at the same width. */
const COLLAPSED_QUERY = '(max-width: 767px)'
const enter = [...motionTokens.ease.enter] as [number, number, number, number]
const STATUS = 'Taking new projects'

/** The three bars of the Triple Labs mark, drawn as vectors so the chip can tint them. */
function LogoMark() {
  return (
    <svg className={styles.markGlyph} viewBox="0 0 458 526" aria-hidden="true" focusable="false">
      <path d="M12 160 125 105v319L12 479zM172 65l115-55v450l-115 55zM332 220l114-55v270l-114 55z" />
    </svg>
  )
}

/** Runs once the sheet has left the page, so a deferred jump lands where the collapsed layout puts its target. */
function AfterUnmount({ run }: { run: () => void }) {
  const latest = useRef(run)
  useLayoutEffect(() => {
    latest.current = run
  })
  useEffect(() => () => latest.current(), [])
  return null
}

export function Header({ onStartBrief }: { onStartBrief: () => void }) {
  const reduced = !!useReducedMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  // A same-page link in the sheet waits for the sheet to collapse, so the page does not shift under the target it scrolled to.
  const pendingHash = useRef<string | null>(null)

  // The sheet belongs to narrow layouts: widening the viewport closes it.
  useEffect(() => {
    const query = window.matchMedia(COLLAPSED_QUERY)
    const update = () => {
      if (!query.matches) setMenuOpen(false)
    }
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  function deferHash(event: MouseEvent, href: string) {
    const url = new URL(href, window.location.href)
    if (!url.hash || url.origin !== window.location.origin || url.pathname !== window.location.pathname) return
    event.preventDefault()
    pendingHash.current = url.hash
  }

  function followHash() {
    const hash = pendingHash.current
    pendingHash.current = null
    if (!hash) return
    if (window.location.hash === hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
    else window.location.hash = hash
  }

  const rowMotion = (index: number) =>
    ({
      initial: reduced ? false : { opacity: 0, y: -6 },
      animate: { opacity: 1, y: 0 },
      transition: {
        duration: motionTokens.duration.standard,
        ease: enter,
        delay: reduced ? 0 : 0.04 + index * motionTokens.stagger.item,
      },
    }) as const

  return (
    <header className={`${styles.header} site-header`}>
      <Popover modal open={menuOpen} onOpenChange={setMenuOpen}>
        <div className={`${styles.inner} shell`}>
          <div className={styles.bar}>
            <p className={`${styles.pill} ${styles.status} glass-panel`}>
              <span className={styles.statusDot} aria-hidden="true" />
              {STATUS}
            </p>
            <div className={`${styles.pill} ${styles.navPill} glass-panel`}>
              <a className={styles.mark} aria-label="Triple Labs home" href="/">
                <LogoMark />
              </a>
              <NavigationMenu className={`${styles.nav} desktop-nav`} aria-label="Main navigation">
                <NavigationMenuList className={styles.navList}>
                  {NAV_LINKS.map(([href, label]) => (
                    <NavigationMenuItem key={href} className={styles.navCell}>
                      <NavigationMenuLink className={styles.navItem} href={href}>
                        <span className={styles.navLabel}>{label}</span>
                      </NavigationMenuLink>
                    </NavigationMenuItem>
                  ))}
                </NavigationMenuList>
              </NavigationMenu>
              <PopoverTrigger
                className={`${styles.menuButton} mobile-toggle icon-button`}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={menuOpen ? 'close' : 'open'}
                    className={styles.menuIcon}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, rotate: menuOpen ? -45 : 45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, rotate: menuOpen ? 45 : -45, scale: 0.8 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { ...motionTokens.spring.snappy, opacity: { duration: motionTokens.duration.instant } }
                    }
                  >
                    {menuOpen ? <XIcon size={22} /> : <ListIcon size={22} />}
                  </motion.span>
                </AnimatePresence>
              </PopoverTrigger>
            </div>
            <div className={`${styles.pill} ${styles.contactPill} glass-panel`}>
              <a className={styles.email} href={MAILTO} aria-label={`Email ${CONTACT_EMAIL}`}>
                <span className={styles.emailIcon} aria-hidden="true" />
                <span className={styles.emailText}>{CONTACT_EMAIL}</span>
              </a>
              <button type="button" className={`${styles.cta} button-dark`} onClick={onStartBrief}>
                Start a project <ArrowUpRightIcon size={15} />
              </button>
            </div>
          </div>
        </div>
        <PopoverContent inline className={styles.sheet} aria-label="Menu">
          <AfterUnmount run={followHash} />
          <nav className={`${styles.sheetInner} glass-panel`} aria-label="Mobile navigation">
            <div className={styles.sheetScroll}>
              <ul className={styles.sheetList}>
                {NAV_LINKS.map(([href, label], index) => (
                  <motion.li key={href} {...rowMotion(index)}>
                    <a
                      className={styles.sheetRow}
                      href={href}
                      onClick={(event) => {
                        deferHash(event, href)
                        setMenuOpen(false)
                      }}
                    >
                      <span>{label}</span>
                      <ArrowUpRightIcon />
                    </a>
                  </motion.li>
                ))}
              </ul>
              <motion.div className={styles.sheetActions} {...rowMotion(NAV_LINKS.length)}>
                <button
                  type="button"
                  className={`${styles.action} ${styles.sheetRow}`}
                  onClick={() => {
                    setMenuOpen(false)
                    onStartBrief()
                  }}
                >
                  Start a project <ArrowUpRightIcon />
                </button>
                <a className={styles.sheetRow} href={MAILTO} aria-label={`Email ${CONTACT_EMAIL}`}>
                  <span className={styles.sheetEmail}>
                    <span className={styles.emailIcon} aria-hidden="true" />
                    {CONTACT_EMAIL}
                  </span>
                  <ArrowUpRightIcon />
                </a>
              </motion.div>
              <motion.p className={styles.sheetStatus} {...rowMotion(NAV_LINKS.length + 1)}>
                <span className={styles.statusDot} aria-hidden="true" />
                {STATUS}
              </motion.p>
              {/* Focus stays inside the open sheet, so the sheet carries its own close button for keyboard users. It shows only
                  while it has keyboard focus; pointer and touch users close the sheet with the X in the bar or a tap outside. */}
              <PopoverClose className={`${styles.sheetRow} ${styles.sheetClose}`}>
                Close menu <XIcon />
              </PopoverClose>
            </div>
          </nav>
        </PopoverContent>
      </Popover>
    </header>
  )
}
