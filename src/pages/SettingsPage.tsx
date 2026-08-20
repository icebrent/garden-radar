import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, MapPin, Search } from 'lucide-react'
import { PageHeader } from '../components/Layout'
import { Button } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { GardenEnvironment, GardenExposure, GrowingMethod } from '../models/types'
import type { WeatherLocationCandidate } from '../models/weather'
import { searchWeatherLocations } from '../services/weather'

export function SettingsPage() {
  const { data, saveGarden } = useAppData()
  const current = data.gardens.find(item => item.id === data.preferences.primaryGardenId) ?? data.gardens[0]
  const [name, setName] = useState(current?.name ?? '')
  const [environment, setEnvironment] = useState<GardenEnvironment>(current?.environment ?? 'balcony')
  const [exposure, setExposure] = useState<GardenExposure>(current?.exposure ?? 'fullSun')
  const [method, setMethod] = useState<GrowingMethod>(current?.defaultGrowingMethod ?? 'container')
  const [saved, setSaved] = useState(false)
  const [location, setLocation] = useState<WeatherLocationCandidate | undefined>(current?.latitude !== undefined && current.longitude !== undefined ? { id: 0, name: current.locationLabel ?? '已保存地点', country: '', latitude: current.latitude, longitude: current.longitude, label: current.locationLabel ?? `${current.latitude.toFixed(4)}, ${current.longitude.toFixed(4)}` } : undefined)
  const [query, setQuery] = useState(''); const [candidates, setCandidates] = useState<WeatherLocationCandidate[]>([]); const [locationState, setLocationState] = useState<'idle' | 'loading' | 'error'>('idle'); const searchRequest = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => searchRequest.current?.abort(), [])
  const search = async () => { if (query.trim().length < 2) return; searchRequest.current?.abort(); const controller = new AbortController(); searchRequest.current = controller; setLocationState('loading'); setCandidates([]); try { const result = await searchWeatherLocations(query, controller.signal); if (!controller.signal.aborted) { setCandidates(result); setLocationState(result.length ? 'idle' : 'error') } } catch { if (!controller.signal.aborted) setLocationState('error') } }
  const submit = (event: FormEvent) => {
    event.preventDefault(); const now = new Date().toISOString()
    saveGarden({ id: current?.id ?? crypto.randomUUID(), name: name.trim(), environment, exposure, defaultGrowingMethod: method, ...(location ? { latitude: location.latitude, longitude: location.longitude, locationLabel: location.label } : {}), createdAt: current?.createdAt ?? now, updatedAt: now })
    setSaved(true)
  }
  return <div className="page page--form"><PageHeader eyebrow="SETTINGS" title="设置" description="基础信息只保存在当前浏览器中，不会请求定位权限。" /><section className="panel"><div className="section-heading section-heading--stack"><div><span className="eyebrow">MY GARDEN</span><h2>我的菜园</h2></div>{saved && <span className="saved-indicator"><Check size={14} /> 已保存</span>}</div><form className="form" onSubmit={submit}><label className="field"><span>Garden 名称</span><input value={name} onChange={event => { setName(event.target.value); setSaved(false) }} placeholder="例如：阳台菜园" required /></label><fieldset className="location-fieldset"><legend>天气地点</legend><p>搜索城市、地区或邮编，选择候选地点；不会覆盖 Garden 名称。</p><div className="location-search"><input value={query} onChange={event => setQuery(event.target.value)} placeholder="例如：世田谷 / 154-0001" aria-label="天气地点" onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void search() } }} /><Button type="button" variant="secondary" onClick={() => void search()} disabled={query.trim().length < 2 || locationState === 'loading'} aria-label="搜索天气地点"><Search size={16} />{locationState === 'loading' ? '搜索中' : '搜索'}</Button></div>{location && <div className="selected-location"><MapPin size={16} /><span><strong>{location.label}</strong><small>{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</small></span></div>}<div className="location-results" role="listbox" aria-label="地点候选">{candidates.map(item => <button type="button" role="option" aria-selected={location?.id === item.id} key={item.id} onClick={() => { setLocation(item); setCandidates([]); setSaved(false) }}><strong>{item.name}</strong><span>{[item.adminRegion, item.country, item.timezone].filter(Boolean).join(' · ')}</span></button>)}</div>{locationState === 'error' && <small role="status">未找到地点或地点服务暂时不可用，请修改关键词后重试。</small>}</fieldset><label className="field"><span>环境</span><select value={environment} onChange={event => { setEnvironment(event.target.value as GardenEnvironment); setSaved(false) }}><option value="balcony">阳台</option><option value="outdoor">户外</option><option value="greenhouse">温室</option><option value="indoor">室内</option></select></label><label className="field"><span>日照</span><select value={exposure} onChange={event => { setExposure(event.target.value as GardenExposure); setSaved(false) }}><option value="fullSun">全日照</option><option value="partialSun">半日照</option><option value="lowSun">少日照</option></select></label><label className="field"><span>默认种植方式</span><select value={method} onChange={event => { setMethod(event.target.value as GrowingMethod); setSaved(false) }}><option value="container">花盆</option><option value="inGround">地栽</option></select></label><Button type="submit" disabled={!name.trim()}>保存我的菜园</Button></form></section></div>
}
