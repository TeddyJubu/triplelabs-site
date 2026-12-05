import { XIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Dialog, DialogContent } from './arc/dialog/dialog'

interface ModalProps {
  open: boolean
  children: ReactNode
  title: string
  onClose: () => void
  busy?: boolean
}

export function Modal({ open, children, title, onClose, busy = false }: ModalProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        title={title}
        eyebrow="LET’S MAKE IT WORK"
        className="modal"
        innerClassName="modal-inner"
        eyebrowClassName="eyebrow"
        closeClassName="icon-button modal-close"
        closeIcon={<XIcon size={23} />}
        closeDisabled={busy}
        focusTitle
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}
