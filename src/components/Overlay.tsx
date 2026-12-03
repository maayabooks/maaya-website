import { useEffect, useRef, type ReactNode } from 'react'
import { motion, useIsPresent, useReducedMotion } from 'motion/react'
import { X } from 'lucide-react'
import { ui } from '../content'

export function Overlay({ children, title, close, bookPreview = false, drawer = false, id, className }: {
  children: ReactNode; title: string; close: () => void; bookPreview?: boolean; drawer?: boolean; id?: string; className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const present = useIsPresent()
  const reduced = useReducedMotion()
  useEffect(() => {
    const previous = document.activeElement as HTMLElement
    const element = ref.current
    element?.showModal()
    element?.querySelector<HTMLElement>('[data-dialog-initial-focus]')?.focus()
    return () => {
      const focused = document.activeElement
      element?.close()
      if (previous?.isConnected && (!focused || focused === document.body || element?.contains(focused))) {
        previous.focus({ preventScroll: true })
      }
    }
  }, [])
  const dialogClass = 'animated-dialog' + (bookPreview ? ' book-preview-dialog' : '') + (drawer ? ' bookshelf-drawer' : '') + (present ? '' : ' leaving') + (className ? ' ' + className : '')
  return <motion.dialog
    ref={ref}
    id={id}
    aria-label={title}
    className={dialogClass}
    initial={reduced ? false : drawer ? { opacity: 0, x: 38 } : { opacity: 0, y: 22, scale: bookPreview ? .965 : .98 }}
    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
    exit={{ opacity: 0, x: drawer && !reduced ? 38 : 0, y: drawer || reduced ? 0 : 14, scale: drawer || reduced ? 1 : .98, transition: { duration: reduced ? 0 : .2 } }}
    transition={bookPreview || drawer ? { duration: reduced ? 0 : .38, ease: [.22, 1, .36, 1] } : { duration: reduced ? 0 : .2 }}
    onKeyDown={e => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      close()
    }}
    onCancel={e => {
      e.preventDefault()
      const dialogs = document.querySelectorAll('dialog.animated-dialog[open]')
      if (dialogs[dialogs.length - 1] === e.currentTarget) close()
    }}
    onClick={e => {
      if (e.target !== ref.current) return
      const rect = e.currentTarget.getBoundingClientRect()
      if (!drawer || e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close()
    }}
  >
    <button className="dialog-close icon-button" aria-label={ui.accessibility.closeDialog} onClick={close}><X size={22} /></button>
    {children}
  </motion.dialog>
}
