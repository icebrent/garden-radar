import { useMemo } from 'react'
import { EmptyState } from '../components/ui'
import { cropProfileById } from '../data/crops'
import { useAppData } from '../hooks/useAppData'
import { today } from '../utils/date'
import { actionableTasks } from '../utils/tasks'

export function RadarPage({ onAdd }: { onAdd: () => void }) {
  const { data } = useAppData()
  const tasks = useMemo(() => data.plantings.flatMap(planting => { const crop = cropProfileById(planting.cropId); return crop ? actionableTasks({ planting, activities: data.activities, crop, today: today() }) : [] }), [data])
  return <div className="page radar-page"><header className="radar-summary"><span className="eyebrow">GARDEN RADAR</span><div><h1>现在值得关注</h1><span className="attention-count"><strong>{tasks.length}</strong> 项</span></div><p>根据你的真实种植记录和作物规则持续判断；天气建议将在下一阶段接入。</p></header>{tasks.length === 0 ? <EmptyState title="先建立你的第一批种植" description="记录实际播种或移栽后，Radar 才会开始推导下一步。" action={<button className="button button--primary" onClick={onAdd}>新增种植</button>} /> : <section><div className="section-heading"><h2>今天该做</h2><span>{tasks.length}</span></div><div className="task-grid">{tasks.map(task => <article className={`task-card task-card--${task.severity}`} key={task.id}><strong>{task.title}</strong><p>{task.summary}</p></article>)}</div></section>}</div>
}
