import { XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, type ReactNode } from 'react'

interface ModalProps {
  children: ReactNode
  title: string
  onClose: () => void
  busy?: boolean
}

export function Modal({ children, title, onClose, busy = false }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function requestClose() {
    const dialog = dialogRef.current
    if (!dialog || closeTimer.current || busy) return
    dialog.classList.remove('is-open')
    dialog.classList.add('is-closing')
    const value = getComputedStyle(document.documentElement).getPropertyValue('--modal-close-dur').trim()
    const duration = parseFloat(value) * (value.endsWith('ms') ? 1 : 1000)
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : Number.isFinite(duration)
        ? duration
        : 150
    closeTimer.current = setTimeout(onClose, delay)
  }

  useEffect(() => {
    const dialog = dialogRef.current
    const previousFocus = document.activeElement as HTMLElement | null
    dialog?.showModal()
    if (dialog) {
      dialog.classList.remove('is-closing')
      void dialog.offsetHeight
      dialog.classList.add('is-open')
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current)
      dialog?.close()
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [])

  useEffect(() => {
    dialogRef.current?.querySelector('h2')?.focus()
  }, [title])

  return (
    <dialog
      ref={dialogRef}
      className="modal t-modal"
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose()
      }}
    >
      <div className="modal-inner">
        <button className="icon-button modal-close" onClick={requestClose} aria-label="Close dialog" disabled={busy}>
          <XIcon size={23} />
        </button>
        <span className="eyebrow">LET’S MAKE IT WORK</span>
        <h2 id="dialog-title" tabIndex={-1}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  )
}
