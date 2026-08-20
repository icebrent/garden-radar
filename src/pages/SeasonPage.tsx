import { useMemo } from 'react'
import { ChevronDown, CloudSun, Leaf, MapPin, Sprout } from 'lucide-react'
import { PageHeader } from '../components/Layout'
import { Button, EmptyState } from '../components/ui'
import { cropProfiles } from '../data/crops'
import { useAppData } from '../hooks/useAppData'
import { useGardenWeather } from '../hooks/useGardenWeather'
import type { CropCategory } from '../models/cropTypes'
import type { SeasonRecommendation, SeasonRecommendationLevel } from '../models/seasonTypes'
import type { AddPlantingPrefill } from './AddPlantingPage'
import { seasonRecommendations } from '../utils/seasonRecommendations'
import { today } from '../utils/date'

const categoryLabels: Record<CropCategory | 'all', string> = { all: '全部', leafy: '叶菜', root: '根菜', fruiting: '果菜', herb: '香草', legume: '豆类' }
const levelLabels: Record<SeasonRecommendationLevel, string> = { recommended: '现在适合开始', consider: '可以考虑', wait: '再等等', notRecommended: '当前不推荐' }
const methodLabels = { directSow: '直播', seedling: '育苗', either: '直播或育苗均可' } as const
const environments = { balcony: '阳台', outdoor: '户外', greenhouse: '温室', indoor: '室内' } as const

export interface SeasonUiState { category: CropCategory | 'all'; expandedCropIds: string[] }

function RecommendationCard({ recommendation, gardenId, expanded, onExpanded, onStart, onDetail }: { recommendation: SeasonRecommendation; gardenId: string; expanded: boolean; onExpanded: (expanded: boolean) => void; onStart: (prefill: AddPlantingPrefill) => void; onDetail: (recommendation: SeasonRecommendation, gardenId: string) => void }) {
  const panelId = `season-evidence-${recommendation.cropId}`
  const evidence = [...recommendation.baseReasons, ...recommendation.weatherReasons, ...recommendation.warnings]
  const startType = recommendation.startMethod === 'seedling' ? 'seedling' : 'directSow'
  return <article className={`season-card season-card--${recommendation.level}`}><button type="button" className="season-card__detail" onClick={() => onDetail(recommendation, gardenId)} aria-label={`查看${recommendation.cropName}种植详情`}><span className="season-card__icon"><Leaf size={18} /></span><span><h3>{recommendation.cropName}</h3><strong>{recommendation.title}</strong></span></button><p>{recommendation.summary}</p><div className="season-card__facts"><span>{methodLabels[recommendation.startMethod]}</span><span>参考收获约 {recommendation.estimatedHarvest.min}–{recommendation.estimatedHarvest.max} 天</span></div><button className="season-card__expand" type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => onExpanded(!expanded)}>为什么这样判断 <ChevronDown size={16} aria-hidden="true" /></button>{expanded && <div id={panelId} className="season-evidence"><h4>判断依据</h4>{evidence.map((item, index) => <div className={`season-evidence__item season-evidence__item--${item.state}`} key={`${item.ruleId}-${index}`}><span aria-hidden="true">{item.state === 'positive' ? '✓' : item.state === 'negative' ? '!' : '•'}</span><div><strong>{item.label}</strong><p>{item.detail}</p></div></div>)}</div>}<Button onClick={() => onStart({ cropId: recommendation.cropId, startType, gardenId })} aria-label={`开始种植${recommendation.cropName}`}><Sprout size={16} />开始种植</Button></article>
}

export function SeasonPage({ onSettings, onStart, onDetail, uiState, onUiState }: { onSettings: () => void; onStart: (prefill: AddPlantingPrefill) => void; onDetail: (recommendation: SeasonRecommendation, gardenId: string) => void; uiState: SeasonUiState; onUiState: (state: SeasonUiState) => void }) {
  const { data } = useAppData(); const weather = useGardenWeather(); const category = uiState.category
  const garden = data.gardens.find(item => item.id === data.preferences.primaryGardenId) ?? data.gardens[0]; const currentDate = today()
  const recommendations = useMemo(() => garden ? seasonRecommendations({ crops: cropProfiles, garden, weather: weather.snapshot, weatherStatus: weather.status, today: currentDate }) : [], [garden, weather.snapshot, weather.status, currentDate])
  if (!garden) return <div className="page"><PageHeader eyebrow="SEASON RADAR" title="现在适合种什么" description="根据季节、Garden 与近期天气，判断现在是否是合理的开始时机。" /><EmptyState title="先设置你的菜园" description="Season Radar 需要 Garden 的环境与日照条件才能给出基础推荐。" action={<Button onClick={onSettings}>前往设置</Button>} /></div>
  const filtered = recommendations.filter(item => category === 'all' || item.category === category); const grouped = (['recommended', 'consider', 'wait', 'notRecommended'] as SeasonRecommendationLevel[]).map(level => ({ level, items: filtered.filter(item => item.level === level) })).filter(group => group.items.length)
  const dateLabel = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' }).format(new Date(`${currentDate}T12:00:00`))
  return <div className="page"><PageHeader eyebrow="SEASON RADAR" title="现在适合种什么" description="判断现在是否是合理的开始时机；不是成功率、产量或整个生长期预测。" /><section className="season-context" aria-label="Garden context"><div><strong>{garden.name}</strong><span>{environments[garden.environment]} · 今天 {dateLabel}</span></div>{garden.locationLabel ? <div><MapPin size={15} /><span>{garden.locationLabel}</span></div> : <div><MapPin size={15} /><span>尚未设置天气地点</span><Button variant="ghost" onClick={onSettings}>设置地点</Button></div>}<div className={`season-context__weather season-context__weather--${weather.status}`}><CloudSun size={15} /><span>{weather.status === 'fresh' ? '近期天气已更新' : weather.status === 'stale' ? '天气数据可能已过期，已降低判断强度' : weather.status === 'loading' ? '天气加载中，基础推荐已可用' : weather.status === 'error' ? '天气暂时不可用，仅依据季节与 Garden 条件' : '当前仅依据季节与 Garden 条件'}</span></div></section><div className="season-filters" role="group" aria-label="作物类别筛选">{(Object.keys(categoryLabels) as (CropCategory | 'all')[]).map(item => <button type="button" key={item} aria-pressed={category === item} className={category === item ? 'active' : ''} onClick={() => onUiState({ ...uiState, category: item })}>{categoryLabels[item]}</button>)}</div>{filtered.length ? <div className="season-groups">{grouped.map(group => <section key={group.level} className={`season-group season-group--${group.level}`}><div className="section-heading"><h2>{levelLabels[group.level]}</h2><span>{group.items.length}</span></div><div className="season-grid">{group.items.map(item => <RecommendationCard key={item.cropId} recommendation={item} gardenId={garden.id} expanded={uiState.expandedCropIds.includes(item.cropId)} onExpanded={expanded => onUiState({ ...uiState, expandedCropIds: expanded ? [...uiState.expandedCropIds, item.cropId] : uiState.expandedCropIds.filter(id => id !== item.cropId) })} onStart={onStart} onDetail={onDetail} />)}</div></section>)}</div> : <EmptyState title="该类别暂无作物" description="当前作物库中没有符合这个类别的作物；这不是季节判断结果。" action={<Button variant="secondary" onClick={() => onUiState({ ...uiState, category: 'all' })}>清除筛选</Button>} />}</div>
}
