import { Archive, ChevronRight, Plus } from 'lucide-react'
import { PageHeader } from '../components/Layout'
import { Button, EmptyState } from '../components/ui'
import { cropProfileById } from '../data/crops'
import { useAppData } from '../hooks/useAppData'
import type { Planting } from '../models/types'
import { daysBetween, today } from '../utils/date'
import { currentStage } from '../utils/cropStage'
import { growingMethodLabels, stageLabels } from '../utils/display'
import { actionableTasks } from '../utils/tasks'

export function PlantingsPage({ onAdd, onOpen }: { onAdd: () => void; onOpen: (plantingId: string) => void }) {
  const { data } = useAppData(); const active = data.plantings.filter(item => item.status === 'active'); const inactive = data.plantings.filter(item => item.status !== 'active')
  const card = (planting: Planting) => { const crop = cropProfileById(planting.cropId); const garden = data.gardens.find(item => item.id === planting.gardenId); const stage = currentStage(planting, data.activities, crop, today()); const next = crop ? actionableTasks({ planting, activities: data.activities, crop, today: today() })[0] : undefined
    return <button className="planting-card" key={planting.id} onClick={() => onOpen(planting.id)}><div className="planting-card__top"><div><span className="crop-name">{crop?.displayName ?? '未知作物'}</span><strong>{planting.name}</strong></div><ChevronRight size={18} aria-hidden="true" /></div><div className="planting-card__facts"><span className="stage-badge">{stageLabels[stage]}</span><span>第 {Math.max(0, daysBetween(planting.startedAt, today())) + 1} 天</span><span>{garden?.name ?? '未知 Garden'} · {growingMethodLabels[planting.growingMethod]}</span></div><p className="next-line"><span>下一步</span>{next?.title ?? (planting.status === 'active' ? '目前没有特别事项' : '已结束')}</p></button> }
  return <div className="page"><PageHeader eyebrow="PLANTINGS" title="正在种什么" description="一批种植对应一组真实活动与实时推导的下一步。" />{active.length === 0 ? <EmptyState title="还没有正在进行的种植" description={inactive.length ? '可以开始新一批种植；历史记录仍保留在下方。' : '选择作物与开始方式，记录你的第一批种植。'} action={<Button onClick={onAdd}><Plus size={17} /> 开始第一次种植</Button>} /> : <section><div className="section-heading"><h2>进行中</h2><span>{active.length}</span></div><div className="planting-list">{active.map(card)}</div></section>}{inactive.length > 0 && <section className="inactive-section"><div className="section-heading"><h2><Archive size={16} /> 已完成 / 归档</h2><span>{inactive.length}</span></div><div className="planting-list">{inactive.map(card)}</div></section>}</div>
}
