import { Leaf, ListTree, Plus, Radar, Settings, Sprout } from 'lucide-react'
import type { ReactNode } from 'react'
import { Toast } from './Toast'
import { useAppData } from '../hooks/useAppData'

export type MainPage = 'radar' | 'plantings' | 'add' | 'season' | 'settings'
const destinations = [
  { id: 'radar' as const, label: '首页', icon: Radar },
  { id: 'plantings' as const, label: '种植', icon: ListTree },
  { id: 'add' as const, label: '添加', icon: Plus, special: true },
  { id: 'season' as const, label: '当季', icon: Leaf },
  { id: 'settings' as const, label: '设置', icon: Settings },
]

export function Layout({ page, onNavigate, children }: { page: MainPage; onNavigate: (page: MainPage) => void; children: ReactNode }) {
  const { toast, dismissToast, undoToast, protection } = useAppData()
  return <div className="app-shell"><div className="app-rail"><aside className="brand" aria-label="Garden Radar"><span className="brand__icon" aria-hidden="true"><Sprout size={24} /></span><span className="brand__name"><span>Garden</span><span>Radar</span></span></aside><nav className="primary-nav" aria-label="主导航">{destinations.map(item => <button type="button" key={item.id} className={`${page === item.id ? 'active' : ''} ${item.special ? 'primary-nav__add' : ''}`} onClick={() => onNavigate(item.id)} aria-current={page === item.id ? 'page' : undefined}><span className="primary-nav__icon"><item.icon size={item.special ? 26 : 22} /></span><span>{item.label}</span></button>)}</nav></div><main className="app-main" id="main-content">
    {protection && <section className="panel settings-danger storage-warning" role="alert">
      <strong>已暂停写入</strong>
      {protection === 'conflict' || protection === 'read' ? <>
        <p>{protection === 'conflict' ? '其他页面已更改存档。本页内容可能过期，请先保留未保存的输入，再重新载入。' : '无法读取存档。请检查浏览器存储权限后重试。'}</p>
        <button className="button button--secondary" onClick={() => window.location.reload()}>重新载入</button>
      </> : <>
        <p>本地存档损坏或版本不兼容。当前显示的空白数据不会自动保存。请先在设置中下载原始存档，再恢复备份或清空数据。</p>
        {page !== 'settings' && <button className="button button--secondary" onClick={() => onNavigate('settings')}>前往设置</button>}
      </>}
    </section>}
    {children}</main>{toast && <Toast key={toast.id} toast={toast} onDismiss={dismissToast} onUndo={undoToast} />}</div>
}

export function PageHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) { return <header className="page-header">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</header> }
