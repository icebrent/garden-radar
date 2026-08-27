import { Leaf, ListTree, Plus, Radar, RefreshCw, Settings, Sprout, Undo2, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useAppData } from '../hooks/useAppData'
import { applyServiceWorkerUpdate, UPDATE_READY_EVENT } from '../pwa'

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
  const [updateRegistration, setUpdateRegistration] = useState<ServiceWorkerRegistration>()
  useEffect(() => {
    const onUpdate = (event: Event) => setUpdateRegistration((event as CustomEvent<ServiceWorkerRegistration>).detail)
    window.addEventListener(UPDATE_READY_EVENT, onUpdate)
    return () => window.removeEventListener(UPDATE_READY_EVENT, onUpdate)
  }, [])
  return <div className="app-shell"><div className="app-rail"><aside className="brand" aria-hidden="true"><span className="brand__icon"><Sprout size={24} /></span><span className="brand__name">Garden Radar</span></aside><nav className="primary-nav" aria-label="主导航">{destinations.map(item => <button type="button" key={item.id} className={`${page === item.id ? 'active' : ''} ${item.special ? 'primary-nav__add' : ''}`} onClick={() => onNavigate(item.id)} aria-current={page === item.id ? 'page' : undefined}><span className="primary-nav__icon"><item.icon size={item.special ? 26 : 22} /></span><span>{item.label}</span></button>)}</nav></div><main className="app-main" id="main-content">{children}</main>{toast ? <div className={`toast toast--${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'} aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}><span>{toast.message}</span>{toast.undo && <button onClick={undoToast}><Undo2 size={15} />撤销</button>}<button className="toast__close" onClick={dismissToast} aria-label="关闭提示"><X size={17} /></button></div> : updateRegistration && <div className="toast toast--info" role="status" aria-live="polite"><span>发现新版本，可在准备好后刷新更新。</span><button onClick={() => applyServiceWorkerUpdate(updateRegistration)}><RefreshCw size={15} />刷新更新</button><button className="toast__close" onClick={() => setUpdateRegistration(undefined)} aria-label="关闭更新提示"><X size={17} /></button></div>}</div>
}

export function PageHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) { return <header className="page-header">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</header> }
