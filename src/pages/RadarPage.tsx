import { useMemo } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { EmptyState } from '../components/ui'
import { cropProfileById } from '../data/crops'
import { useAppData } from '../hooks/useAppData'
import { today } from '../utils/date'
import { actionableTasks } from '../utils/tasks'

export function RadarPage({ onAdd, onOpen }: { onAdd: () => void; onOpen: (plantingId: string) => void }) {
  const { data } = useAppData(); const active = data.plantings.filter(planting => planting.status === 'active')
  const tasks = useMemo(() => active
    .flatMap(planting => { const crop = cropProfileById(planting.cropId); return crop ? actionableTasks({ planting, activities: data.activities, crop, today: today() }) : [] })
    .sort((a, b) => ({ warning: 0, attention: 1, info: 2 }[a.severity] - ({ warning: 0, attention: 1, info: 2 }[b.severity]))), [active, data.activities])
  return <div className="page radar-page"><header className="radar-summary"><span className="eyebrow">GARDEN RADAR</span><div><h1>现在值得关注</h1><span className="attention-count"><strong>{tasks.length}</strong> 项</span></div><p>根据已记录的种植事实和作物规则持续判断。</p></header>{active.length === 0 ? <EmptyState title="还没有正在进行的种植" description="记录实际播种、育苗或移栽后，Radar 才会开始推导下一步。" action={<button className="button button--primary" onClick={onAdd}><Plus size={17} /> 开始第一次种植</button>} /> : tasks.length === 0 ? <EmptyState title="目前没有需要特别处理的事项" description="已有种植正在进行；新增活动后，Radar 会继续从事实重新计算。" /> : <section><div className="section-heading"><h2>关注事项</h2><span>{tasks.length}</span></div><div className="task-grid">{tasks.map(task => { const planting = data.plantings.find(item => item.id === task.plantingId); const crop = planting ? cropProfileById(planting.cropId) : undefined; const label = planting && crop && planting.name.startsWith(crop.displayName) ? planting.name : `${crop?.displayName ?? '未知作物'} · ${planting?.name ?? '未知种植'}`; return <button className={`task-card task-card--${task.severity}`} key={task.id} onClick={() => onOpen(task.plantingId)}><div className="task-card__meta"><span>{label}</span><ChevronRight size={17} /></div><strong>{task.title}</strong><p>{task.summary}</p></button> })}</div></section>}</div>
}
