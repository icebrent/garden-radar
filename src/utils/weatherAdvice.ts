import { WEATHER_RULES } from '../data/weatherRules'
import type { CropProfile, DerivedTask } from '../models/cropTypes'
import type { Garden, Planting } from '../models/types'
import type { WeatherAdvice, WeatherDay, WeatherEvidence, WeatherSnapshot } from '../models/weather'

export interface WeatherAdviceInput { planting: Planting; crop: CropProfile; garden: Garden; tasks: DerivedTask[]; weather: WeatherSnapshot; today: string }
const horizon = (weather: WeatherSnapshot, today: string, days: number) => weather.daily.filter(day => day.date >= today).slice(0, days)
const taskFor = (tasks: DerivedTask[], actionType: string) => tasks.find(task => task.actionType === actionType)
const evidence = (day: WeatherDay, metric: string, value: number, unit: string, description: string): WeatherEvidence => ({ date: day.date, metric, value, unit, description })
const advice = (planting: Planting, ruleId: string, kind: WeatherAdvice['kind'], severity: WeatherAdvice['severity'], title: string, summary: string, items: WeatherEvidence[], task?: DerivedTask): WeatherAdvice => ({ id: `${planting.id}-${ruleId}-${task?.id ?? 'general'}`, plantingId: planting.id, weatherRuleId: ruleId, ...(task ? { targetTaskId: task.id, targetBaseRuleId: task.ruleId } : {}), kind, severity, title, summary, evidence: items })

export function weatherAdvice({ planting, crop, garden, tasks, weather, today }: WeatherAdviceInput): WeatherAdvice[] {
  const result: WeatherAdvice[] = []; const outdoors = garden.environment === 'balcony' || garden.environment === 'outdoor'; const indoor = garden.environment === 'indoor'; const transplant = taskFor(tasks, 'transplanted'); const establishment = taskFor(tasks, 'custom'); const fertilizing = taskFor(tasks, 'fertilized'); const support = taskFor(tasks, 'supported')
  if (!indoor && (transplant || establishment)) {
    const days = horizon(weather, today, WEATHER_RULES.heat.horizonDays); const threshold = WEATHER_RULES.heat.thresholdsC[crop.heatTolerance]; const hot = days.find(day => day.temperatureMaxC !== undefined && day.temperatureMaxC >= threshold)
    if (hot?.temperatureMaxC !== undefined) { const greenhouse = garden.environment === 'greenhouse'; result.push(advice(planting, WEATHER_RULES.heat.id, 'heat', greenhouse ? 'info' : hot.temperatureMaxC >= WEATHER_RULES.heat.avoidC ? 'avoid' : 'caution', greenhouse ? '留意温室内实际温度' : hot.temperatureMaxC >= WEATHER_RULES.heat.avoidC ? '建议暂缓移栽' : '留意高温条件', `${hot.date} 室外最高温预计 ${hot.temperatureMaxC}°C。${greenhouse ? '温室内温度可能不同，请以现场情况为准。' : '高温下移栽或缓苗的失水风险更高。'}`, [evidence(hot, 'temperatureMax', hot.temperatureMaxC, '°C', '室外预报最高温')], transplant ?? establishment)) }
  }
  if (!indoor && transplant) {
    const minimum = crop.taskRules.transplantCheck?.conditions?.minimumNightTemperatureC; const cold = minimum === undefined ? undefined : horizon(weather, today, WEATHER_RULES.cold.horizonDays).filter(day => day.temperatureMinC !== undefined && day.temperatureMinC < minimum)
    if (minimum !== undefined && cold?.length) { const greenhouse = garden.environment === 'greenhouse'; result.push(advice(planting, WEATHER_RULES.cold.id, 'cold', greenhouse ? 'info' : 'caution', greenhouse ? '核对温室夜间温度' : '夜间温度仍偏低', `未来 ${cold.length} 晚室外最低温低于该作物移栽参考条件 ${minimum}°C。${greenhouse ? '温室内温度可能不同，请以现场测量为准。' : ''}`, [...cold.map(day => evidence(day, 'temperatureMin', day.temperatureMinC!, '°C', '室外预报最低温')), { date: today, metric: 'cropMinimumNightTemperature', value: minimum, unit: '°C', description: 'CropProfile 移栽参考下限' }], transplant)) }
  }
  if (outdoors && fertilizing) {
    const wet = horizon(weather, today, WEATHER_RULES.rainFertilizing.horizonDays).find(day => (day.precipitationSumMm ?? 0) >= WEATHER_RULES.rainFertilizing.sumMm || ((day.precipitationProbabilityMaxPercent ?? 0) >= WEATHER_RULES.rainFertilizing.probabilityPercent && (day.precipitationSumMm ?? 0) >= WEATHER_RULES.rainFertilizing.probableSumMm))
    if (wet) { const amount = wet.precipitationSumMm ?? 0; const items = [evidence(wet, 'precipitationSum', amount, 'mm', '预报降雨量')]; if (wet.precipitationProbabilityMaxPercent !== undefined) items.push(evidence(wet, 'precipitationProbabilityMax', wet.precipitationProbabilityMaxPercent, '%', '最高降雨概率')); result.push(advice(planting, WEATHER_RULES.rainFertilizing.id, 'rain', 'avoid', '建议推迟追肥', `未来 24–48 小时有明显降雨信号（${amount}mm${wet.precipitationProbabilityMaxPercent === undefined ? '' : `，概率最高 ${wet.precipitationProbabilityMaxPercent}%`}），施肥后可能增加流失风险。`, items, fertilizing)) }
  }
  if (outdoors && transplant) {
    const wet = horizon(weather, today, WEATHER_RULES.rainTransplant.horizonDays).find(day => (day.precipitationSumMm ?? 0) >= WEATHER_RULES.rainTransplant.sumMm)
    if (wet?.precipitationSumMm !== undefined) result.push(advice(planting, WEATHER_RULES.rainTransplant.id, 'rain', 'caution', '注意移栽条件', `${wet.date} 预计降雨 ${wet.precipitationSumMm}mm，移栽前请检查排水和现场条件。`, [evidence(wet, 'precipitationSum', wet.precipitationSumMm, 'mm', '预报降雨量')], transplant))
  }
  if (outdoors) {
    const daysNeeded = planting.growingMethod === 'container' ? WEATHER_RULES.dry.containerDays : WEATHER_RULES.dry.inGroundDays; const days = horizon(weather, today, daysNeeded); const rain = days.reduce((sum, day) => sum + (day.precipitationSumMm ?? 0), 0); const heat = Math.max(...days.map(day => day.temperatureMaxC ?? -Infinity)); const heatThreshold = planting.growingMethod === 'container' ? WEATHER_RULES.dry.containerHeatC : WEATHER_RULES.dry.inGroundHeatC
    if (days.length === daysNeeded && rain <= WEATHER_RULES.dry.maxTotalRainMm && heat >= heatThreshold) { const hottest = days.find(day => day.temperatureMaxC === heat)!; result.push(advice(planting, WEATHER_RULES.dry.id, 'dry', 'caution', planting.growingMethod === 'container' ? '建议检查盆土水分' : '建议检查土壤水分', `未来 ${daysNeeded} 天预报总降雨约 ${Number(rain.toFixed(1))}mm，最高温 ${heat}°C。天气只能提示检查，不能判断实际含水量。`, [evidence(days[days.length - 1], 'forecastPrecipitationSum', Number(rain.toFixed(1)), 'mm', `未来 ${daysNeeded} 天预报总降雨`), evidence(hottest, 'temperatureMax', heat, '°C', '期间最高温')])) }
  }
  if (outdoors && (support || establishment)) {
    const windy = horizon(weather, today, WEATHER_RULES.wind.horizonDays).find(day => (day.windGustMaxKmh ?? 0) >= WEATHER_RULES.wind.gustKmh || (day.windSpeedMaxKmh ?? 0) >= WEATHER_RULES.wind.speedKmh)
    if (windy) { const gust = windy.windGustMaxKmh ?? windy.windSpeedMaxKmh!; result.push(advice(planting, WEATHER_RULES.wind.id, 'wind', 'caution', '注意强风', `${windy.date} 预计${windy.windGustMaxKmh !== undefined ? '阵风' : '最大风速'}达到 ${gust}km/h。请检查刚移栽植株或高株作物的固定和支撑。`, [evidence(windy, windy.windGustMaxKmh !== undefined ? 'windGustMax' : 'windSpeedMax', gust, 'km/h', windy.windGustMaxKmh !== undefined ? '预报最大阵风' : '预报最大风速')], support ?? establishment)) }
  }
  return result.sort((a, b) => ({ avoid: 0, caution: 1, info: 2 }[a.severity] - ({ avoid: 0, caution: 1, info: 2 }[b.severity])))
}
