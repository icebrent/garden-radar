import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Sprout } from 'lucide-react'

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) { return <button className={`button button--${variant} ${className}`} {...props} /> }
export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) { return <div className="empty-state"><span className="empty-state__icon"><Sprout size={24} /></span><h2>{title}</h2><p>{description}</p>{action}</div> }
