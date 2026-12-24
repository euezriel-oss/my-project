'use client'

import { ReactNode, RefObject, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Dialog({ open, onClose, title, description, children, footer, initialFocusRef, wide = false }: {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  initialFocusRef?: RefObject<HTMLElement | null>
  wide?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => { closeRef.current = onClose }, [onClose])

  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTarget = initialFocusRef?.current || panelRef.current?.querySelector<HTMLElement>(FOCUSABLE) || panelRef.current
    focusTarget?.focus()

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter((element) => element.getAttribute('aria-hidden') !== 'true')
      if (focusable.length === 0) {
        event.preventDefault()
        panelRef.current.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [open, initialFocusRef])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div className="dialog-backdrop fixed inset-0 z-[70] flex items-end justify-center bg-[#2A2622]/30 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closeRef.current() }}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`dialog-panel max-h-[90dvh] w-full overflow-y-auto rounded-[2rem] border border-[#D9D0C4] bg-[#F7F3EC] p-6 shadow-2xl outline-none sm:rounded-[2.5rem] sm:p-8 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
        style={{
          '--transform-origin': 'center',
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-bold text-2xl sm:text-3xl text-[#2A2622]">{title}</h2>
            {description && <div id={descriptionId} className="mt-2 text-sm leading-relaxed text-[#4A443C]">{description}</div>}
          </div>
          <button
            type="button"
            onClick={() => closeRef.current()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#4A443C] transition-colors hover:bg-[#F0E6DA] hover:text-[#7A4A2C] active:scale-95"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
        {footer && <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
