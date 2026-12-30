import { useMemo, useState, type FormEvent } from 'react'
import { PageHeader } from '../components/Layout'
import { Button, EmptyState } from '../components/ui'
import { cropProfiles } from '../data/crops'
import { useAppData } from '../hooks/useAppData'
import type { Activity, GrowingMethod, Planting, PlantingStage, StartType } from '../models/types'
import type { CropCategory } from '../models/cropTypes'
import { today } from '../utils/date'

const initialStage: Record<StartType, PlantingStage> = { directSow: 'sowing', seedling: 'seedling', transplant: 'establishment', established: 'vegetative' }
const initialActivity: Partial<Record<StartType, Activity['type']>> = { directSow: 'sowed', transplant: 'transplanted' }
const cropCategoryLabels: Record<CropCategory, string> = { leafy: '叶菜', root: '根菜', fruiting: '果菜', legume: '豆类', herb: '香草' }
export interface AddPlantingPrefill { cropId: string; startType: Extract<StartType, 'directSow' | 'seedling'>; gardenId: string }

export function AddPlantingPage({ onCreated, onSettings, onCancel, prefill }: { onCreated: (plantingId: string) => void; onSettings: () => void; onCancel: () => void; prefill?: AddPlantingPrefill }) {
  const { data, createPlanting } = useAppData()
  const primary = data.gardens.find(item => item.id === data.preferences.primaryGardenId) ?? data.gardens[0]
  const [cropId, setCropId] = useState(prefill?.cropId ?? cropProfiles[0].id); const [startType, setStartType] = useState<StartType>(prefill?.startType ?? 'directSow'); const [startedAt, setStartedAt] = useState(today())
  const [gardenId, setGardenId] = useState(prefill?.gardenId ?? primary?.id ?? ''); const [method, setMethod] = useState<GrowingMethod>((data.gardens.find(item => item.id === prefill?.gardenId) ?? primary)?.defaultGrowingMethod ?? 'container')
  const suggestedName = useMemo(() => { const crop = cropProfiles.find(item => item.id === cropId)!; const count = data.plantings.filter(item => item.cropId === cropId).length + 1; return `${crop.displayName} #${count}` }, [cropId, data.plantings])
  const [name, setName] = useState(suggestedName); const [nameEdited, setNameEdited] = useState(false)
  if (!primary) return <div className="page page--form"><PageHeader eyebrow="ADD" title="新增种植" /><EmptyState title="先设置你的菜园" description="每批种植需要归属一个 Garden。设置名称、环境与默认种植方式后即可开始。" action={<Button onClick={onSettings}>前往设置</Button>} /></div>
  const submit = async (event: FormEvent) => {
    event.preventDefault(); const now = new Date().toISOString(); const id = crypto.randomUUID()
    const planting: Planting = { id, cropId, gardenId, name: name.trim(), startedAt, startType, initialStage: initialStage[startType], status: 'active', growingMethod: method, createdAt: now, updatedAt: now }
    const type = initialActivity[startType]
    if (await createPlanting(planting, type ? { id: crypto.randomUUID(), plantingId: id, type, occurredAt: startedAt, note: startType === 'directSow' ? '创建种植时记录的播种事实' : '创建种植时记录的移栽事实', metadata: { origin: 'planting-start' }, createdAt: now, updatedAt: now } : undefined)) onCreated(id)
  }
  return <div className="page page--form"><PageHeader eyebrow="ADD PLANTING" title="新增种植" description="记录一批真实种植；所有预填内容都可以修改，确认前不会创建事实。" /><form className="panel form" onSubmit={submit}><label className="field"><span>作物</span><select value={cropId} onChange={event => { const next = event.target.value; setCropId(next); if (!nameEdited) { const crop = cropProfiles.find(item => item.id === next)!; const count = data.plantings.filter(item => item.cropId === next).length + 1; setName(`${crop.displayName} #${count}`) } }}>{(Object.keys(cropCategoryLabels) as CropCategory[]).map(category => <optgroup key={category} label={cropCategoryLabels[category]}>{cropProfiles.filter(crop => crop.category === category).map(crop => <option key={crop.id} value={crop.id}>{crop.displayName}</option>)}</optgroup>)}</select><small>按作物类别分组，共 {cropProfiles.length} 种。</small></label><label className="field"><span>开始方式</span><select value={startType} onChange={event => setStartType(event.target.value as StartType)}><option value="directSow">今天播种 / 从播种开始</option><option value="seedling">已经育苗</option><option value="transplant">今天移栽</option><option value="established">已经种植一段时间</option></select><small>{startType === 'seedling' || startType === 'established' ? '只保存你确认的起始状态，不会伪造更早的活动。' : '创建时会同时记录对应的事实活动。'}</small></label><label className="field"><span>开始日期</span><input type="date" value={startedAt} max={today()} onChange={event => setStartedAt(event.target.value)} required /></label><label className="field"><span>Garden</span><select value={gardenId} onChange={event => { const id = event.target.value; setGardenId(id); const garden = data.gardens.find(item => item.id === id); if (garden?.defaultGrowingMethod) setMethod(garden.defaultGrowingMethod) }}>{data.gardens.map(garden => <option value={garden.id} key={garden.id}>{garden.name}</option>)}</select></label><label className="field"><span>种植方式</span><select value={method} onChange={event => setMethod(event.target.value as GrowingMethod)}><option value="container">花盆</option><option value="inGround">地栽</option></select></label><label className="field"><span>这批种植的名称</span><input value={name} onChange={event => { setName(event.target.value); setNameEdited(true) }} required /></label><div className="form-actions"><Button type="submit" disabled={!name.trim() || !gardenId}>创建并查看下一步</Button><Button type="button" variant="secondary" onClick={onCancel}>取消</Button></div></form></div>
}
