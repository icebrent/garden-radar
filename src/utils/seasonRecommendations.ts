import type { CropProfile, SeasonalWindow, Tolerance } from '../models/cropTypes'
import type { SeasonEvidence, SeasonRecommendation, SeasonRecommendationLevel } from '../models/seasonTypes'
import type { Garden } from '../models/types'
import type { WeatherSnapshot } from '../models/weather'

export const SEASON_RULE_IDS = {
  active: 'season.window.active', approaching: 'season.window.approaching', outside: 'season.window.outside',
  suitable: 'season.temperature.suitable', boundary: 'season.temperature.boundary', hot: 'season.temperature.too-hot', cold: 'season.temperature.too-cold',
  sunlightSuitable: 'season.sunlight.suitable', sunlightLimited: 'season.sunlight.insufficient', stale: 'season.weather.stale', unavailable: 'season.weather.unavailable',
  sheltered: 'season.environment.sheltered', indoor: 'season.environment.indoor', applicability: 'season.applicability.context',
} as const

const levelRank: Record<SeasonRecommendationLevel, number> = { recommended: 0, consider: 1, wait: 2, notRecommended: 3 }
const levelTitles: Record<SeasonRecommendationLevel, string> = { recommended: '推荐', consider: '可以考虑', wait: '再等等', notRecommended: '当前不推荐' }
const exposureRank = { lowSun: 0, partialSun: 1, fullSun: 2 } as const

export interface SeasonRecommendationInput { crops: CropProfile[]; garden: Garden; weather?: WeatherSnapshot; weatherStatus?: 'idle' | 'loading' | 'fresh' | 'stale' | 'error'; today: string }
export interface WindowMatch { window: SeasonalWindow; active: boolean; approaching: boolean; daysUntilStart?: number }

export function monthInSeasonalWindow(month: number, window: Pick<SeasonalWindow, 'startMonth' | 'endMonth'>) {
  return window.startMonth <= window.endMonth ? month >= window.startMonth && month <= window.endMonth : month >= window.startMonth || month <= window.endMonth
}

function daysUntilWindowStart(today: string, startMonth: number) {
  const current = new Date(`${today}T12:00:00`); let year = current.getFullYear()
  if (startMonth < current.getMonth() + 1) year += 1
  const start = new Date(year, startMonth - 1, 1, 12)
  return Math.ceil((start.getTime() - current.getTime()) / 86_400_000)
}

export function selectSeasonalWindow(windows: SeasonalWindow[], today: string): WindowMatch {
  if (!windows.length) throw new Error('CropProfile must declare at least one seasonal window')
  const month = Number(today.slice(5, 7)); const active = windows.find(window => monthInSeasonalWindow(month, window))
  if (active) return { window: active, active: true, approaching: false }
  const upcoming = windows.map(window => ({ window, days: daysUntilWindowStart(today, window.startMonth) })).sort((a, b) => a.days - b.days || a.window.id.localeCompare(b.window.id))[0]
  return { window: upcoming.window, active: false, approaching: upcoming.days >= 0 && upcoming.days <= 45, daysUntilStart: upcoming.days }
}

function evidence(type: SeasonEvidence['type'], state: SeasonEvidence['state'], label: string, detail: string, ruleId: string, sourceRuleId?: string): SeasonEvidence {
  return { type, state, label, detail, ruleId, ...(sourceRuleId ? { sourceRuleId } : {}) }
}

function downgrade(level: SeasonRecommendationLevel, steps = 1) { return (Object.keys(levelRank) as SeasonRecommendationLevel[]).find(item => levelRank[item] === Math.min(3, levelRank[level] + steps))! }
function toleranceMargin(tolerance: Tolerance) { return tolerance === 'high' ? 3 : tolerance === 'medium' ? 1 : 0 }
function extremeMargin(tolerance: Tolerance) { return tolerance === 'high' ? 9 : tolerance === 'medium' ? 7 : 5 }

function temperatureEvidence(crop: CropProfile, weather: WeatherSnapshot) {
  const means = weather.daily.slice(0, 7).flatMap(day => day.temperatureMinC === undefined || day.temperatureMaxC === undefined ? [] : [(day.temperatureMinC + day.temperatureMaxC) / 2])
  if (!means.length) return undefined
  const { min, max } = crop.sowingTemperatureC; const suitable = means.filter(value => value >= min && value <= max).length
  const hotLimit = max + toleranceMargin(crop.heatTolerance); const coldLimit = min - toleranceMargin(crop.coldTolerance)
  const completeDays = weather.daily.slice(0, 7).filter(day => day.temperatureMinC !== undefined && day.temperatureMaxC !== undefined)
  const tooHot = means.filter(value => value > hotLimit).length > means.length / 2 || completeDays.filter(day => day.temperatureMaxC! > max + extremeMargin(crop.heatTolerance)).length > completeDays.length / 2
  const tooCold = means.filter(value => value < coldLimit).length > means.length / 2 || completeDays.filter(day => day.temperatureMinC! < min - extremeMargin(crop.coldTolerance)).length > completeDays.length / 2
  const range = `${Math.round(Math.min(...means))}–${Math.round(Math.max(...means))}°C`
  if (tooHot) return { kind: 'hot' as const, item: evidence('temperature', 'negative', '近期温度偏高', `未来 ${means.length} 天的日均温近似值约 ${range}，多数高于播种参考范围 ${min}–${max}°C。`, SEASON_RULE_IDS.hot) }
  if (tooCold) return { kind: 'cold' as const, item: evidence('temperature', 'negative', '近期温度偏低', `未来 ${means.length} 天的日均温近似值约 ${range}，多数低于播种参考范围 ${min}–${max}°C。`, SEASON_RULE_IDS.cold) }
  if (suitable === means.length) return { kind: 'suitable' as const, item: evidence('temperature', 'positive', '近期温度适合', `未来 ${means.length} 天的日均温近似值约 ${range}，在播种参考范围 ${min}–${max}°C 内。`, SEASON_RULE_IDS.suitable) }
  return { kind: 'boundary' as const, item: evidence('temperature', 'caution', '近期温度接近边界', `未来 ${means.length} 天的日均温近似值约 ${range}，部分日期接近或超出播种参考范围 ${min}–${max}°C。`, SEASON_RULE_IDS.boundary) }
}

export function recommendCropStart({ crop, garden, weather, weatherStatus = weather ? 'fresh' : 'idle', today }: Omit<SeasonRecommendationInput, 'crops'> & { crop: CropProfile }): SeasonRecommendation {
  const match = selectSeasonalWindow(crop.seasonalWindows, today); let level: SeasonRecommendationLevel = match.active ? 'recommended' : match.approaching ? 'wait' : 'notRecommended'
  const windowLabel = `${match.window.startMonth}–${match.window.endMonth} 月`
  const baseReasons: SeasonEvidence[] = [match.active
    ? evidence('season', 'positive', '已进入主要开始窗口', `${windowLabel}属于主要开始窗口。`, SEASON_RULE_IDS.active, match.window.id)
    : match.approaching
      ? evidence('season', 'caution', '即将进入开始窗口', `${windowLabel}是下一段主要窗口；月份规则只能提供粗粒度参考。`, SEASON_RULE_IDS.approaching, match.window.id)
      : evidence('season', 'negative', '当前不在主要开始窗口', `下一段主要窗口为 ${windowLabel}。`, SEASON_RULE_IDS.outside, match.window.id)]
  const warnings: SeasonEvidence[] = []; const weatherReasons: SeasonEvidence[] = []
  const cropExposure = crop.sunlightRequirement === 'fullSun' ? 2 : 1; const difference = cropExposure - exposureRank[garden.exposure]
  if (difference <= 0) baseReasons.push(evidence('sunlight', 'positive', 'Garden 日照适合', '当前 Garden 日照满足该作物的基础要求。', SEASON_RULE_IDS.sunlightSuitable))
  else {
    const item = evidence('sunlight', difference >= 2 ? 'negative' : 'caution', 'Garden 光照可能不足', '当前 Garden 光照低于该作物的基础要求，实际结果还会受朝向、遮挡和补光影响。', SEASON_RULE_IDS.sunlightLimited)
    warnings.push(item); level = difference >= 2 ? 'notRecommended' : downgrade(level)
  }
  if (crop.applicability !== 'general') {
    const region = crop.applicability === 'JP' ? '日本' : '中国'
    baseReasons.push(evidence('applicability', 'neutral', '规则适用背景', `该季节窗口主要参考${region}家庭园艺与栽培条件；Garden 与天气仍是本地判断依据。`, SEASON_RULE_IDS.applicability, match.window.id))
  }
  const sheltered = garden.environment === 'indoor' || garden.environment === 'greenhouse'
  if (garden.environment === 'indoor') weatherReasons.push(evidence('environment', 'neutral', '室内天气仅作弱参考', '室内环境与室外预报可能明显不同，不使用室外温度强行降级。', SEASON_RULE_IDS.indoor))
  else if (garden.environment === 'greenhouse') weatherReasons.push(evidence('environment', 'neutral', '温室天气仅作弱参考', '温室内部温度可能与室外预报不同，请以现场测量为准。', SEASON_RULE_IDS.sheltered))
  if (weather && weatherStatus !== 'loading' && weatherStatus !== 'error') {
    const temperature = temperatureEvidence(crop, weather)
    if (temperature) {
      weatherReasons.push(sheltered && (temperature.kind === 'hot' || temperature.kind === 'cold') ? { ...temperature.item, state: garden.environment === 'indoor' ? 'neutral' : 'caution', label: `室外预报${temperature.kind === 'hot' ? '偏热' : '偏冷'}（弱参考）` } : temperature.item)
      if (!sheltered) {
        if (temperature.kind === 'hot' || temperature.kind === 'cold') level = match.active || match.approaching ? 'wait' : level
        else if (temperature.kind === 'boundary' && level === 'recommended') level = 'consider'
        else if (temperature.kind === 'suitable' && match.approaching && level === 'wait' && difference <= 0 && weatherStatus === 'fresh') level = 'consider'
      } else if (garden.environment === 'greenhouse' && (temperature.kind === 'hot' || temperature.kind === 'cold') && level === 'recommended') level = 'consider'
    }
    if (weatherStatus === 'stale') { warnings.push(evidence('weather', 'caution', '天气数据可能已过期', '旧预报只作为弱证据，不会增强推荐强度。', SEASON_RULE_IDS.stale)); if (level === 'recommended') level = 'consider' }
  } else if (weatherStatus === 'error') warnings.push(evidence('weather', 'neutral', '天气暂时不可用', '当前建议仅依据季节与 Garden 条件。', SEASON_RULE_IDS.unavailable))
  const summary = level === 'recommended' ? '主要开始窗口与 Garden 条件没有明显冲突。' : level === 'consider' ? '基础时机可行，但仍有需要现场确认的条件。' : level === 'wait' ? (match.approaching ? '主要开始窗口即将到来，短期内再判断会更稳妥。' : '虽在主要窗口内，但近期条件不够理想。') : '当前不是主要开始时机，或 Garden 条件存在明显冲突。'
  return { cropId: crop.id, cropName: crop.displayName, category: crop.category, level, startMethod: match.window.startMethod, title: levelTitles[level], summary, baseReasons, weatherReasons, warnings, seasonalWindowMatch: match.active, selectedWindow: match.window, applicability: crop.applicability, estimatedHarvest: crop.harvestDays }
}

export function seasonRecommendations(input: SeasonRecommendationInput) {
  return input.crops.map(crop => recommendCropStart({ ...input, crop })).sort((a, b) => levelRank[a.level] - levelRank[b.level] || a.cropName.localeCompare(b.cropName, 'zh-CN'))
}
