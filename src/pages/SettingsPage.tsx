import { useState, type FormEvent } from 'react'
import { Check } from 'lucide-react'
import { PageHeader } from '../components/Layout'
import { Button } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { GardenEnvironment, GardenExposure, GrowingMethod } from '../models/types'

export function SettingsPage() {
  const { data, saveGarden } = useAppData()
  const current = data.gardens.find(item => item.id === data.preferences.primaryGardenId) ?? data.gardens[0]
  const [name, setName] = useState(current?.name ?? '')
  const [environment, setEnvironment] = useState<GardenEnvironment>(current?.environment ?? 'balcony')
  const [exposure, setExposure] = useState<GardenExposure>(current?.exposure ?? 'fullSun')
  const [method, setMethod] = useState<GrowingMethod>(current?.defaultGrowingMethod ?? 'container')
  const [saved, setSaved] = useState(false)
  const submit = (event: FormEvent) => {
    event.preventDefault(); const now = new Date().toISOString()
    saveGarden({ id: current?.id ?? crypto.randomUUID(), name: name.trim(), environment, exposure, defaultGrowingMethod: method, ...(current?.latitude !== undefined ? { latitude: current.latitude } : {}), ...(current?.longitude !== undefined ? { longitude: current.longitude } : {}), createdAt: current?.createdAt ?? now, updatedAt: now })
    setSaved(true)
  }
  return <div className="page page--form"><PageHeader eyebrow="SETTINGS" title="设置" description="基础信息只保存在当前浏览器中，不会请求定位权限。" /><section className="panel"><div className="section-heading section-heading--stack"><div><span className="eyebrow">MY GARDEN</span><h2>我的菜园</h2></div>{saved && <span className="saved-indicator"><Check size={14} /> 已保存</span>}</div><form className="form" onSubmit={submit}><label className="field"><span>Garden 名称</span><input value={name} onChange={event => { setName(event.target.value); setSaved(false) }} placeholder="例如：阳台菜园" required /></label><label className="field"><span>环境</span><select value={environment} onChange={event => { setEnvironment(event.target.value as GardenEnvironment); setSaved(false) }}><option value="balcony">阳台</option><option value="outdoor">户外</option><option value="greenhouse">温室</option><option value="indoor">室内</option></select></label><label className="field"><span>日照</span><select value={exposure} onChange={event => { setExposure(event.target.value as GardenExposure); setSaved(false) }}><option value="fullSun">全日照</option><option value="partialSun">半日照</option><option value="lowSun">少日照</option></select></label><label className="field"><span>默认种植方式</span><select value={method} onChange={event => { setMethod(event.target.value as GrowingMethod); setSaved(false) }}><option value="container">花盆</option><option value="inGround">地栽</option></select></label><Button type="submit" disabled={!name.trim()}>保存我的菜园</Button></form></section></div>
}
