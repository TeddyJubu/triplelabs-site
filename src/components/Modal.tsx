import { XIcon } from '@phosphor-icons/react'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from '@ui-sdk/react/dialog'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { motionTokens } from './arc/motion-tokens'
import styles from './Modal.module.css'

interface ModalProps {
  open: boolean
  children: ReactNode
  title: string
  onClose: () => void
  busy?: boolean
}

/** When the title changes while open, the new copy rises in and the old copy leaves upward. */
function SwapText({ text }: { text: string }) {
  const reduced = useReducedMotion()
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={text}
        className={styles.swap}
        initial={reduced ? false : { opacity: 0, y: '0.3em', filter: `blur(${motionTokens.blur.soft}px)` }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={
          reduced
            ? { opacity: 0, transition: { duration: 0 } }
            : {
                opacity: 0,
                y: '-0.3em',
                filter: `blur(${motionTokens.blur.subtle}px)`,
                transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
              }
        }
        transition={{ duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}
      >
        {text}
      </motion.span>
    </AnimatePresence>
  )
}

export function Modal({ open, children, title, onClose, busy = false }: ModalProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const shownTitle = useRef(title)
  // Focus goes back to whatever opened the dialog, if it is still on the page.
  const returnFocus = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (open && document.activeElement instanceof HTMLElement && document.activeElement !== document.body)
      returnFocus.current = document.activeElement
  }, [open])
  // A new step's title takes focus, so screen readers read it.
  useEffect(() => {
    if (shownTitle.current === title) return
    shownTitle.current = title
    titleRef.current?.focus()
  }, [title])

  return (
    <Dialog
      open={open}
      dismissible={!busy}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogBackdrop className={styles.backdrop} />
      <DialogContent
        className={`${styles.content} modal`}
        initialFocus={() => titleRef.current}
        finalFocus={() => (returnFocus.current?.isConnected ? returnFocus.current : null)}
      >
        <div className={`${styles.inner} modal-inner`}>
          <div>
            <div>
              <span className="eyebrow">LET’S MAKE IT WORK</span>
              <DialogTitle ref={titleRef} tabIndex={-1} className={styles.title}>
                <SwapText text={title} />
              </DialogTitle>
            </div>
            <DialogClose className="icon-button modal-close" aria-label="Close dialog" disabled={busy}>
              <XIcon size={23} />
            </DialogClose>
          </div>
          <div>{children}</div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
