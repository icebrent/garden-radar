import { useEffect, useId, useRef } from 'react'

const focusableSelector = ['button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])', 'textarea:not([disabled])', '[href]', '[tabindex]:not([tabindex="-1"])'].join(',')

export function useModalDialog(onClose: () => void) {
  const dialogRef = useRef<HTMLElement>(null); const onCloseRef = useRef(onClose); const titleId = useId(); onCloseRef.current = onClose
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; const previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'
    const dialog = dialogRef.current; dialog?.querySelector<HTMLElement>('[data-autofocus], button:not([disabled])')?.focus()
    const keydown = (event: KeyboardEvent) => {
      const current = dialogRef.current; if (!current) return
      if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); return }
      if (event.key !== 'Tab') return
      const focusable = [...current.querySelectorAll<HTMLElement>(focusableSelector)].filter(element => !element.hidden && element.getClientRects().length > 0)
      if (!focusable.length) { event.preventDefault(); current.focus(); return }
      const first = focusable[0]; const last = focusable.at(-1)!
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); document.body.style.overflow = previousOverflow; opener?.focus() }
  }, [])
  return { dialogRef, titleId }
}
