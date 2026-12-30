import { useMemo, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { Button, ConfirmDialog, EmptyState } from '../components/ui'
import { cropProfileById } from '../data/crops'
import { useAppData } from '../hooks/useAppData'
import { isProtectedInitialActivity } from '../utils/activityCorrection'
import { today } from '../utils/date'
import { activityLabels } from '../utils/display'

export function ActivityDetailPage({ plantingId, activityId, onBack, onDeleted }: { plantingId: string; activityId: string; onBack: () => void; onDeleted: () => void }) {
  const { data, updateActivity, deleteActivity } = useAppData(); const planting = data.plantings.find(item => item.id === plantingId); const activity = data.activities.find(item => item.id === activityId && item.plantingId === plantingId)
  const [date, setDate] = useState(activity?.occurredAt ?? ''); const [note, setNote] = useState(activity?.note ?? ''); const [error, setError] = useState(''); const [confirmDelete, setConfirmDelete] = useState(false); const dateRef = useRef<HTMLInputElement>(null)
  const protectedInitial = Boolean(planting && activity && isProtectedInitialActivity(planting, activity))
  const latestAllowed = useMemo(() => {
    if (!protectedInitial) return today()
    const nextFact = data.activities.filter(item => item.plantingId === plantingId && item.id !== activityId).sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))[0]
    return nextFact && nextFact.occurredAt < today() ? nextFact.occurredAt : today()
  }, [activityId, data.activities, plantingId, protectedInitial])
  if (!planting || !activity) return <div className="page page--form"><EmptyState title="找不到这条活动" description="它可能已被删除；返回种植详情可查看最新事实与建议。" action={<Button onClick={onDeleted}>返回种植详情</Button>} /></div>
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (!date) { setError('请选择活动日期。'); dateRef.current?.focus(); return }
    if (await updateActivity(activity.id, { occurredAt: date, note: note.trim() || undefined })) onBack()
  }
  return <div className="page page--form"><button className="back-button" onClick={onBack}><ArrowLeft size={18} /> 返回种植详情</button><header className="page-header"><span className="eyebrow">ACTIVITY DETAIL</span><h1>纠正活动记录</h1><p>{cropProfileById(planting.cropId)?.displayName} · {planting.name}</p></header><form className="panel form" onSubmit={submit}><label className="field"><span>活动类型</span><input value={activityLabels[activity.type]} readOnly aria-readonly="true" /><small>类型会改变事实语义和推导结果。如类型记错，请删除后重新记录。</small></label><label className="field"><span>日期</span><input ref={dateRef} type="date" value={date} min={protectedInitial ? undefined : planting.startedAt} max={latestAllowed} onInput={event => { setDate(event.currentTarget.value); setError('') }} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? 'activity-date-error' : undefined} required />{error && <small className="field-error" id="activity-date-error">{error}</small>}</label><label className="field"><span>备注（可选）</span><textarea value={note} onChange={event => setNote(event.target.value)} rows={4} maxLength={500} placeholder="只记录实际观察或操作" /></label><p className="form-hint">保存后，当前阶段、下一步任务和 Radar 会立即从完整事实重新计算，不会修改或缓存推导结果。</p>{protectedInitial && <div className="protected-note"><strong>起始记录受保护</strong><span>这是该种植的起始记录，不能直接删除。可以修改日期；起始日期会同步纠正。</span></div>}<div className="form-actions"><Button type="submit">保存修改</Button>{!protectedInitial && <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={16} />删除活动</Button>}</div></form>{confirmDelete && <ConfirmDialog title={`删除“${activityLabels[activity.type]}”记录？`} description="删除真实 Activity 后，当前阶段、下一步任务和 Radar 提醒都可能改变。系统只会移除这条事实，并根据剩余事实与规则重新计算。" confirmText="删除记录" onClose={() => setConfirmDelete(false)} onConfirm={async () => { setConfirmDelete(false); if (await deleteActivity(activity.id)) onDeleted() }} />}</div>
}
