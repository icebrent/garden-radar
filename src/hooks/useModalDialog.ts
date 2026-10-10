import { useEffect, useId, useRef } from 'react'

const focusableSelector = ['button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])', 'textarea:not([disabled])', '[href]', '[tabindex]:not([tabindex="-1"])'].join(',')

export function useModalDialog(onClose: () => void) {
  const dialogRef = useRef<HTMLElement>(null); const onCloseRef = useRef(onClose); const titleId = useId(); onCloseRef.current = onClose
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; const previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'
    const dialog = dialogRef.current
    const focusInside = () => {
      const current = dialogRef.current
      if (!current) return
      const target = current.querySelector<HTMLElement>('[data-autofocus]') ?? [...current.querySelectorAll<HTMLElement>(focusableSelector)].find(element => !element.hidden && element.getClientRects().length > 0) ?? current
      target.focus()
    }
    // Make background controls (including Toast actions) unavailable while modal.
    const backgrounds: HTMLElement[] = []
    for (let branch: HTMLElement | null = dialog ?? null; branch?.parentElement; branch = branch.parentElement) {
      for (const sibling of branch.parentElement.children) {
        if (sibling !== branch && sibling instanceof HTMLElement) backgrounds.push(sibling)
      }
      if (branch.parentElement === document.body) break
    }
    const previousInert = backgrounds.map(element => element.inert)
    backgrounds.forEach(element => { element.inert = true })
    focusInside()
    const containFocus = (event: FocusEvent) => { if (dialogRef.current && !dialogRef.current.contains(event.target as Node)) focusInside() }
    const keydown = (event: KeyboardEvent) => {
      const current = dialogRef.current; if (!current) return
      if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); return }
      if (event.key !== 'Tab') return
      const focusable = [...current.querySelectorAll<HTMLElement>(focusableSelector)].filter(element => !element.hidden && element.getClientRects().length > 0)
      if (!focusable.length) { event.preventDefault(); current.focus(); return }
      const first = focusable[0]; const last = focusable.at(-1)!
      if (!current.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first).focus() }
      else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', keydown)
    document.addEventListener('focusin', containFocus)
    return () => { document.removeEventListener('keydown', keydown); document.removeEventListener('focusin', containFocus); backgrounds.forEach((element, index) => { element.inert = previousInert[index] }); document.body.style.overflow = previousOverflow; if (opener?.isConnected) opener.focus() }
  }, [])
  return { dialogRef, titleId }
}
