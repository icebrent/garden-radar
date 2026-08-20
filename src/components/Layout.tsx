import { Leaf, ListTree, Plus, Radar, Settings, Sprout, Undo2, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAppData } from '../hooks/useAppData'

export type MainPage = 'radar' | 'plantings' | 'add' | 'season' | 'settings'
const destinations = [
  { id: 'radar' as const, label: '雷达', icon: Radar },
  { id: 'plantings' as const, label: '种植', icon: ListTree },
  { id: 'add' as const, label: '新增', icon: Plus, special: true },
  { id: 'season' as const, label: '当季', icon: Leaf },
  { id: 'settings' as const, label: '设置', icon: Settings },
]

export function Layout({ page, onNavigate, children }: { page: MainPage; onNavigate: (page: MainPage) => void; children: ReactNode }) {
  const { toast, dismissToast, undoToast } = useAppData()
  return <div className="app-shell"><aside className="brand" aria-hidden="true"><Sprout size={24} /><span>Garden Radar</span></aside><main className="app-main" id="main-content">{children}</main><nav className="primary-nav" aria-label="主导航">{destinations.map(item => <button type="button" key={item.id} className={`${page === item.id ? 'active' : ''} ${item.special ? 'primary-nav__add' : ''}`} onClick={() => onNavigate(item.id)} aria-current={page === item.id ? 'page' : undefined}><span className="primary-nav__icon"><item.icon size={item.special ? 26 : 22} /></span><span>{item.label}</span></button>)}</nav>{toast && <div className={`toast toast--${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'} aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}><span>{toast.message}</span>{toast.undo && <button onClick={undoToast}><Undo2 size={15} />撤销</button>}<button className="toast__close" onClick={dismissToast} aria-label="关闭提示"><X size={17} /></button></div>}</div>
}

export function PageHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) { return <header className="page-header">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</header> }
