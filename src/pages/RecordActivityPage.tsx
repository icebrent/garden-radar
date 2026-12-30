import { useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button, EmptyState } from '../components/ui'
import { cropProfileById } from '../data/crops'
import { useAppData } from '../hooks/useAppData'
import type { ActivityType } from '../models/types'
import { today } from '../utils/date'
import { activityLabels } from '../utils/display'

const activityTypes: ActivityType[] = ['sowed', 'germinated', 'thinned', 'transplanted', 'fertilized', 'supported', 'pruned', 'flowered', 'fruitSet', 'harvested', 'custom']

export function RecordActivityPage({ plantingId, onBack, onDone }: { plantingId: string; onBack: () => void; onDone: () => void }) {
  const { data, addActivity } = useAppData(); const planting = data.plantings.find(item => item.id === plantingId); const [type, setType] = useState<ActivityType>('germinated'); const [date, setDate] = useState(today()); const [note, setNote] = useState('')
  if (!planting) return <div className="page"><EmptyState title="找不到这批种植" description="无法为不存在的种植添加活动。" action={<Button onClick={onBack}>返回</Button>} /></div>
  const submit = async (event: FormEvent) => { event.preventDefault(); const now = new Date().toISOString(); if (await addActivity({ id: crypto.randomUUID(), plantingId, type, occurredAt: date, ...(note.trim() ? { note: note.trim() } : {}), createdAt: now, updatedAt: now })) onDone() }
  return <div className="page page--form"><button className="back-button" onClick={onBack}><ArrowLeft size={18} /> 返回种植详情</button><header className="page-header"><span className="eyebrow">RECORD ACTIVITY</span><h1>记录活动</h1><p>{cropProfileById(planting.cropId)?.displayName} · {planting.name}</p></header><form className="panel form" onSubmit={submit}><label className="field"><span>发生了什么</span><select value={type} onChange={event => setType(event.target.value as ActivityType)}>{activityTypes.map(item => <option key={item} value={item}>{activityLabels[item]}</option>)}</select></label><label className="field"><span>日期</span><input type="date" value={date} min={planting.startedAt} max={today()} onChange={event => setDate(event.target.value)} required /></label><label className="field"><span>备注（可选）</span><textarea value={note} onChange={event => setNote(event.target.value)} rows={3} placeholder="只记录实际观察或操作" /></label><p className="form-hint">保存后，当前阶段、详情下一步和 Radar 会立即从事实重新计算。</p><Button type="submit">保存活动</Button></form></div>
}
