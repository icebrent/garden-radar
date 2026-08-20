import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Sprout } from 'lucide-react'
import { useModalDialog } from '../hooks/useModalDialog'

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) { return <button className={`button button--${variant} ${className}`} {...props} /> }
export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) { return <div className="empty-state"><span className="empty-state__icon"><Sprout size={24} /></span><h2>{title}</h2><p>{description}</p>{action}</div> }

export function ConfirmDialog({ title, description, confirmText, onConfirm, onClose }: { title: string; description: string; confirmText: string; onConfirm: () => void; onClose: () => void }) {
  const { dialogRef, titleId } = useModalDialog(onClose)
  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}><h2 id={titleId}>{title}</h2><p>{description}</p><div className="modal__actions"><Button variant="secondary" onClick={onClose} data-autofocus>取消</Button><Button variant="danger" onClick={onConfirm}>{confirmText}</Button></div></section></div>
}
