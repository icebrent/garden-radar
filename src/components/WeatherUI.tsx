import { AlertTriangle, CloudOff, CloudSun, RefreshCw } from 'lucide-react'
import type { WeatherAdvice } from '../models/weather'
import { formatDate } from '../utils/date'
import { Button } from './ui'

const kindLabels: Record<WeatherAdvice['kind'], string> = { heat: '高温', cold: '低温', rain: '降雨', dry: '持续少雨', wind: '强风' }
const severityLabels: Record<WeatherAdvice['severity'], string> = { info: '提示', caution: '注意', avoid: '建议暂缓' }

export function WeatherAdviceCard({ item, compact = false }: { item: WeatherAdvice; compact?: boolean }) {
  return <article className={`weather-advice weather-advice--${item.severity} ${compact ? 'weather-advice--compact' : ''}`}><div className="weather-advice__heading"><AlertTriangle size={18} aria-hidden="true" /><div><span>{kindLabels[item.kind]} · {severityLabels[item.severity]}</span><h3>{item.title}</h3></div></div><p>{item.summary}</p>{!compact && <div className="weather-evidence" aria-label="天气证据">{item.evidence.map((entry, index) => <div key={`${entry.metric}-${entry.date}-${index}`}><span>{formatDate(entry.date)}</span><strong>{entry.value}{entry.unit}</strong><small>{entry.description}</small></div>)}</div>}</article>
}

export function WeatherStatus({ status, locationLabel, temperatureC, fetchedAt, timezone, onRefresh }: { status: 'idle' | 'loading' | 'fresh' | 'stale' | 'error'; locationLabel?: string; temperatureC?: number; fetchedAt?: string; timezone?: string; onRefresh: () => void }) {
  if (status === 'idle') return <div className="weather-status weather-status--muted"><CloudOff size={18} /><span>设置天气地点后可获得环境提醒</span></div>
  const time = fetchedAt ? new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: timezone }).format(new Date(fetchedAt)) : undefined
  return <div className={`weather-status weather-status--${status}`} role="status" aria-live="polite"><CloudSun size={18} aria-hidden="true" /><div><strong>{locationLabel ?? '当前 Garden'}{temperatureC === undefined ? '' : ` · ${Math.round(temperatureC)}°`}</strong><span>{status === 'loading' ? '正在获取天气，基础建议已可用' : status === 'error' ? '天气信息暂时不可用' : status === 'stale' ? `天气数据可能已过期${time ? ` · 更新于 ${time}` : ''}` : `更新于 ${time ?? '刚刚'}`}</span></div><Button variant="ghost" onClick={onRefresh} aria-label="刷新天气" disabled={status === 'loading'}><RefreshCw size={16} />刷新</Button></div>
}
