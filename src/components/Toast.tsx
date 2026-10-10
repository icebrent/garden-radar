import { useEffect, useRef, useState } from 'react'
import { Undo2, X } from 'lucide-react'
import type { ToastMessage } from '../models/types'

// The parent keys each message by id, so a new message gets its own full window.
export function Toast({ toast, onDismiss, onUndo }: { toast: ToastMessage; onDismiss: () => void; onUndo: () => void }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const remaining = useRef(toast.undo ? 7000 : 5000)
  const dismiss = useRef(onDismiss)
  dismiss.current = onDismiss
  useEffect(() => {
    if (hovered || focused) return
    const started = performance.now()
    const timer = window.setTimeout(() => dismiss.current(), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(0, remaining.current - (performance.now() - started))
    }
  }, [hovered, focused])
  return <div className={`toast toast--${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'} aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
    <span>{toast.message}</span>
    {toast.undo && <button onClick={onUndo}><Undo2 size={15} />撤销</button>}
    <button className="toast__close" onClick={onDismiss} aria-label="关闭提示"><X size={17} /></button>
  </div>
}
