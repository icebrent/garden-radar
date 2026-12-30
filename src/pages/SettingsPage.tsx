import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Check, Clipboard, Download, FileUp, MapPin, Search, Trash2 } from 'lucide-react'
import { PageHeader } from '../components/Layout'
import { Button, ConfirmDialog } from '../components/ui'
import { useAppData } from '../hooks/useAppData'
import type { AppData, GardenEnvironment, GardenExposure, GrowingMethod } from '../models/types'
import type { WeatherLocationCandidate } from '../models/weather'
import { encodeBackupFile, toBackupCode, parseUserBackup, readBackupFile, type BackupError, type BackupResult } from '../services/backup'
import { freshData } from '../services/storage'
import { searchWeatherLocations } from '../services/weather'
import { clearWeatherCache } from '../services/weatherCache'

const importErrors: Record<BackupError, string> = {
  prefix: '这不是受支持的 Garden Radar 备份码。请使用 B1G 备份。',
  version: '这个备份版本暂不受支持，请使用 B1G。',
  app: '这是其他应用的备份，无法恢复到 Garden Radar。',
  size: '备份超过容量限制：迁移码最多 700 万字符，解压数据最多 5 MiB。',
  checksum: '备份校验失败，内容可能被截断或修改。请重新导出后再试。',
  payload: '备份内容无法解析。请确认文本或文件完整且未损坏。',
  schema: '备份中的数据结构不兼容，或未通过 Garden Radar 运行时校验。',
}

function downloadBackup(bytes: Uint8Array) {
  const date = new Date().toISOString().slice(0, 10)
  const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: 'application/gzip' }))
  const link = document.createElement('a'); link.href = url; link.download = `garden-radar-backup-${date}.json.gz`; link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export function SettingsPage() {
  const { revision } = useAppData()
  // Recreate every draft (including searches and backup previews) on replacement.
  return <SettingsForm key={revision} />
}

function SettingsForm() {
  const { data, replaceData, saveGarden, showToast, protection, damagedRaw } = useAppData()
  const blocked = protection === 'read' || protection === 'conflict'
  const current = data.gardens.find(item => item.id === data.preferences.primaryGardenId) ?? data.gardens[0]
  const [name, setName] = useState(current?.name ?? '')
  const [environment, setEnvironment] = useState<GardenEnvironment>(current?.environment ?? 'balcony')
  const [exposure, setExposure] = useState<GardenExposure>(current?.exposure ?? 'fullSun')
  const [method, setMethod] = useState<GrowingMethod>(current?.defaultGrowingMethod ?? 'container')
  const [saved, setSaved] = useState(false)
  const [location, setLocation] = useState<WeatherLocationCandidate | undefined>(current?.latitude !== undefined && current.longitude !== undefined ? { id: 0, name: current.locationLabel ?? '已保存地点', country: '', latitude: current.latitude, longitude: current.longitude, label: current.locationLabel ?? `${current.latitude.toFixed(4)}, ${current.longitude.toFixed(4)}` } : undefined)
  const [query, setQuery] = useState(''); const [candidates, setCandidates] = useState<WeatherLocationCandidate[]>([]); const [locationState, setLocationState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle'); const searchRequest = useRef<AbortController | undefined>(undefined)
  const [backupCode, setBackupCode] = useState(''); const backupArea = useRef<HTMLTextAreaElement>(null)
  const [importText, setImportText] = useState(''); const [importError, setImportError] = useState(''); const [pendingImport, setPendingImport] = useState<AppData>(); const [clearOpen, setClearOpen] = useState(false)
  const importArea = useRef<HTMLTextAreaElement>(null)
  const [backupBusy, setBackupBusy] = useState(false)
  const importRequest = useRef(0)
  useEffect(() => () => searchRequest.current?.abort(), [])
  const reportImportError = (message: string) => {
    setImportError(message)
    requestAnimationFrame(() => { importArea.current?.focus(); importArea.current?.scrollIntoView({ block: 'center', behavior: 'auto' }) })
  }

  const search = async () => { if (query.trim().length < 2) return; searchRequest.current?.abort(); const controller = new AbortController(); searchRequest.current = controller; setLocationState('loading'); setCandidates([]); try { const result = await searchWeatherLocations(query, controller.signal); if (!controller.signal.aborted) { setCandidates(result); setLocationState(result.length ? 'idle' : 'empty') } } catch { if (!controller.signal.aborted) setLocationState('error') } }
  const submit = async (event: FormEvent) => {
    event.preventDefault(); const now = new Date().toISOString()
    setSaved(false)
    if (await saveGarden({ id: current?.id ?? crypto.randomUUID(), name: name.trim(), environment, exposure, defaultGrowingMethod: method, ...(location ? { latitude: location.latitude, longitude: location.longitude, locationLabel: location.label } : {}), createdAt: current?.createdAt ?? now, updatedAt: now })) setSaved(true)
  }
  const exportData = async () => {
    setBackupBusy(true)
    try { const bytes = await encodeBackupFile(data); setBackupCode(toBackupCode(bytes)); downloadBackup(bytes); showToast('备份文件和迁移码已生成') } catch { showToast('无法导出备份，请确认数据有效且未超过 5 MiB。', 'error') } finally { setBackupBusy(false) }
  }
  const copyBackup = async () => {
    if (!backupCode) return
    try { await navigator.clipboard.writeText(backupCode); showToast('备份码已复制') } catch { backupArea.current?.focus(); backupArea.current?.select(); showToast('无法访问剪贴板，已选中备份码，请手动复制。', 'info') }
  }
  const acceptImport = (result: BackupResult) => {
    if (!result.ok) { reportImportError(importErrors[result.reason]); return }
    setImportError(''); setPendingImport(result.data)
  }
  const prepareImport = async (text = importText) => {
    const request = ++importRequest.current
    setPendingImport(undefined); setBackupBusy(true)
    try { const result = await parseUserBackup(text); if (request === importRequest.current) acceptImport(result) }
    finally { if (request === importRequest.current) setBackupBusy(false) }
  }
  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget; const file = input.files?.[0]
    if (!file) return
    const request = ++importRequest.current
    setPendingImport(undefined); setBackupBusy(true)
    try { const result = await readBackupFile(file); if (request === importRequest.current) acceptImport(result) } catch { if (request === importRequest.current) reportImportError('无法读取这个文件，请重新选择或粘贴备份码。') } finally { input.value = ''; if (request === importRequest.current) setBackupBusy(false) }
  }
  const restore = async () => {
    if (!pendingImport) return
    setPendingImport(undefined)
    if (await replaceData(pendingImport, 'restore')) showToast('备份已恢复，任务与推荐已重新推导。')
  }
  const clearAll = async () => {
    setClearOpen(false)
    if (!await replaceData(freshData(), 'reset')) return
    try {
      clearWeatherCache()
      showToast('所有菜园、种植与活动数据已清空。', 'info')
    } catch {
      showToast('业务数据已清空，但无法清除天气缓存。', 'error')
    }
  }
  const downloadRaw = () => {
    if (damagedRaw === null) return
    const url = URL.createObjectURL(new Blob([damagedRaw], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'garden-radar-recovery-' + Date.now() + '.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <div className="page page--form"><PageHeader eyebrow="SETTINGS" title="设置" description="管理菜园、天气地点与本地数据。Garden Radar 不需要账号。" />
    {damagedRaw !== null && <section className="panel settings-section settings-danger">
      <h2>保留异常存档</h2>
      <p className="settings-copy">原始文本可能含私人地点和笔记，请妥善保管。此文件仅供排查，不能直接当作 B1G 备份导入。确认恢复或清空会替换当前存档。</p>
      <Button variant="secondary" onClick={downloadRaw}><Download size={17} />下载原始存档</Button>
    </section>}
    <section className="panel settings-section"><div className="section-heading section-heading--stack"><div><span className="eyebrow">MY GARDEN</span><h2>我的菜园</h2></div>{saved && !protection && <span className="saved-indicator"><Check size={14} /> 已保存</span>}</div><form className="form" onSubmit={submit}><label className="field"><span>Garden 名称</span><input value={name} onChange={event => { setName(event.target.value); setSaved(false) }} placeholder="例如：阳台菜园" required /></label><fieldset className="location-fieldset"><legend>天气地点</legend><p>搜索城市、地区或邮编，选择候选地点；不会覆盖 Garden 名称。</p><div className="location-search"><input value={query} onChange={event => setQuery(event.target.value)} placeholder="例如：世田谷 / 154-0001" aria-label="天气地点" onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void search() } }} /><Button type="button" variant="secondary" onClick={() => void search()} disabled={query.trim().length < 2 || locationState === 'loading'} aria-label="搜索天气地点"><Search size={16} />{locationState === 'loading' ? '搜索中' : '搜索'}</Button></div>{location && <div className="selected-location"><MapPin size={16} /><span><strong>{location.label}</strong><small>{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</small></span></div>}<div className="location-results" role="listbox" aria-label="地点候选">{candidates.map(item => <button type="button" role="option" aria-selected={location?.id === item.id} key={item.id} onClick={() => { setLocation(item); setCandidates([]); setSaved(false) }}><strong>{item.name}</strong><span>{[item.adminRegion, item.country, item.timezone].filter(Boolean).join(' · ')}</span></button>)}</div>{locationState === 'empty' && <small role="status">未找到匹配地点，请修改关键词后重试。</small>}{locationState === 'error' && <small role="alert">地点服务暂时不可用，请检查网络后重试。</small>}</fieldset><label className="field"><span>环境</span><select value={environment} onChange={event => { setEnvironment(event.target.value as GardenEnvironment); setSaved(false) }}><option value="balcony">阳台</option><option value="outdoor">户外</option><option value="greenhouse">温室</option><option value="indoor">室内</option></select></label><label className="field"><span>日照</span><select value={exposure} onChange={event => { setExposure(event.target.value as GardenExposure); setSaved(false) }}><option value="fullSun">全日照</option><option value="partialSun">半日照</option><option value="lowSun">少日照</option></select></label><label className="field"><span>默认种植方式</span><select value={method} onChange={event => { setMethod(event.target.value as GrowingMethod); setSaved(false) }}><option value="container">花盆</option><option value="inGround">地栽</option></select></label><Button type="submit" disabled={!!protection || !name.trim()}>保存我的菜园</Button></form></section>
    <section className="panel settings-section" aria-labelledby="backup-title"><div className="section-heading section-heading--stack"><div><span className="eyebrow">LOCAL DATA</span><h2 id="backup-title">数据备份</h2></div></div><p className="settings-copy">备份只包含菜园、种植、活动与偏好，不包含天气缓存、静态作物知识或派生任务。迁移码包含个人数据，请勿公开分享。</p><div className="backup-actions"><Button onClick={() => void exportData()} disabled={backupBusy || damagedRaw !== null || protection === 'read'}><Download size={17} />导出备份</Button>{backupCode && <Button variant="secondary" onClick={() => void copyBackup()}><Clipboard size={17} />复制备份码</Button>}</div>{backupCode && <label className="field"><span>最近导出的 B1G 迁移码</span><textarea ref={backupArea} className="backup-code" value={backupCode} readOnly /><small>已同时下载为 .json.gz 备份文件。剪贴板不可用时可在这里手动复制。</small></label>}<div className="backup-divider" /><label className="field"><span>恢复备份</span><textarea ref={importArea} aria-invalid={Boolean(importError) || undefined} className="backup-code" value={importText} onChange={event => { importRequest.current += 1; setBackupBusy(false); setPendingImport(undefined); setImportText(event.target.value); setImportError('') }} placeholder="粘贴 B1G 迁移码" aria-describedby={importError ? 'import-error' : undefined} /><small>读取与校验不会修改当前数据；确认恢复后才会覆盖。</small></label>{importError && <p id="import-error" className="field-error" role="alert">{importError}</p>}<div className="backup-actions"><Button variant="secondary" onClick={() => void prepareImport()} disabled={blocked || backupBusy || !importText.trim()}><FileUp size={17} />检查并恢复</Button><label className="button button--secondary file-button"><FileUp size={17} />选择备份文件<input type="file" disabled={blocked || backupBusy} accept=".gz,.txt,application/gzip,text/plain" onChange={event => void readFile(event)} /></label></div></section>
    <section className="panel settings-section settings-danger"><span className="eyebrow">DANGER ZONE</span><h2>危险操作</h2><p className="settings-copy">清空菜园、种植、活动、偏好与天气缓存；静态作物知识仍随应用保留。</p><Button variant="danger" disabled={blocked} onClick={() => setClearOpen(true)}><Trash2 size={17} />清空所有数据</Button></section>
    {pendingImport && <ConfirmDialog title="恢复备份？" description={`恢复后，当前菜园、种植和记录将被备份内容替换。备份包含 ${pendingImport.gardens.length} 个菜园、${pendingImport.plantings.length} 个种植和 ${pendingImport.activities.length} 条活动。此操作会覆盖当前数据。`} confirmText="恢复备份" onConfirm={restore} onClose={() => setPendingImport(undefined)} />}
    {clearOpen && <ConfirmDialog title="清空所有数据？" description="这会删除当前浏览器中的菜园、种植、活动、偏好与天气缓存。静态作物知识不受影响，且此操作无法撤销。" confirmText="清空所有数据" onConfirm={clearAll} onClose={() => setClearOpen(false)} />}
  </div>
}
