import type { CropProfile, DayRange, DerivedTask, TaskCondition } from '../models/cropTypes'
import type { Activity, ActivityType, Planting } from '../models/types'
import { addDays, daysBetween } from './date'
import { currentStage } from './cropStage'

export interface TaskDerivationInput { planting: Planting; activities: Activity[]; crop: CropProfile; today: string }
const lastActivity = (activities: Activity[], plantingId: string, type: ActivityType) => activities.filter(activity => activity.plantingId === plantingId && activity.type === type).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0]

function windowTask(planting: Planting, id: string, title: string, summary: string, anchor: string, range: DayRange, today: string, actionType: ActivityType, userChecks: string[] = []): DerivedTask {
  const start = addDays(anchor, range.min); const end = addDays(anchor, range.max); const until = daysBetween(today, start)
  const overdue = today > end; const upcoming = today < start
  const conditions: TaskCondition[] = [
    { type: 'time', label: upcoming ? `${until} 天后进入建议窗口` : '已进入建议时间范围', state: upcoming ? 'needsConfirmation' : 'met' },
    ...userChecks.map(label => ({ type: 'userCheck' as const, label, state: 'needsConfirmation' as const })),
  ]
  return { id: `${planting.id}-${id}`, plantingId: planting.id, reason: upcoming ? 'upcoming' : 'today', severity: overdue ? 'warning' : upcoming ? 'info' : 'attention', status: overdue ? 'overdue' : upcoming ? 'upcoming' : 'actionable', title, summary: overdue ? `${summary} 建议窗口已过，请结合植株实际状态判断。` : upcoming ? `${until} 天后进入建议窗口。` : summary, explanation: [`依据实际记录日期 ${anchor}`, `建议在其后第 ${range.min}–${range.max} 天检查`], conditions, suggestedWindow: { start, end }, actionType }
}

export function actionableTasks({ planting, activities, crop, today }: TaskDerivationInput): DerivedTask[] {
  if (planting.status !== 'active') return []
  const relevant = activities.filter(activity => activity.plantingId === planting.id); const has = (type: ActivityType) => relevant.some(activity => activity.type === type)
  const stage = currentStage(planting, relevant, crop, today); const tasks: DerivedTask[] = []
  const sowed = lastActivity(relevant, planting.id, 'sowed')
  if ((stage === 'sowing' || stage === 'germination') && !has('germinated')) tasks.push(windowTask(planting, 'germination-check', '检查是否已经发芽', '请观察是否已有幼芽出土。', sowed?.occurredAt ?? planting.startedAt, crop.germinationDays, today, 'germinated', ['确认是否已经出苗']))
  const germinated = lastActivity(relevant, planting.id, 'germinated')
  if (stage === 'seedling' && !has('thinned') && crop.thinningDaysAfterGermination) tasks.push(windowTask(planting, 'thinning-check', '检查是否需要间苗', '幼苗拥挤时保留健壮植株。', germinated?.occurredAt ?? planting.startedAt, crop.thinningDaysAfterGermination, today, 'thinned', ['观察幼苗是否过密']))
  const seedlingRange = planting.customRules?.seedlingDurationDays ?? crop.seedlingDurationDays
  if (stage === 'seedling' && !has('transplanted') && seedlingRange) {
    const checks = [crop.transplantConditions?.trueLeafRange ? `真叶达到 ${crop.transplantConditions.trueLeafRange.min}–${crop.transplantConditions.trueLeafRange.max} 片` : '植株生长健壮']
    if (crop.transplantConditions?.minimumNightTemperatureC) checks.push(`确认夜间温度适合移栽（参考 ${crop.transplantConditions.minimumNightTemperatureC}°C 以上）`)
    tasks.push(windowTask(planting, 'transplant-check', '检查是否可以移栽', '时间只是线索，还需要确认植株条件。', germinated?.occurredAt ?? planting.startedAt, seedlingRange, today, 'transplanted', checks))
  }
  const transplanted = lastActivity(relevant, planting.id, 'transplanted')
  if (transplanted) {
    const hasAfterTransplant = (type: ActivityType) => relevant.some(activity => activity.type === type && activity.occurredAt >= transplanted.occurredAt)
    const establishment = crop.establishmentDays ?? { min: 3, max: 7 }
    if (today <= addDays(transplanted.occurredAt, establishment.max)) tasks.push(windowTask(planting, 'establishment-check', '检查缓苗情况', '观察叶片状态与新生长，确认植株正在恢复。', transplanted.occurredAt, establishment, today, 'custom', ['叶片没有持续萎蔫', '观察到新的生长迹象']))
    if (!hasAfterTransplant('fertilized') && crop.firstFertilizingDaysAfterTransplant) tasks.push(windowTask(planting, 'first-fertilizing', '第一次追肥', '移栽稳定后可根据长势进行第一次追肥。', transplanted.occurredAt, crop.firstFertilizingDaysAfterTransplant, today, 'fertilized', ['确认植株已经恢复生长']))
    if (!hasAfterTransplant('supported') && crop.supportDaysAfterTransplant) tasks.push(windowTask(planting, 'support-check', '检查是否需要搭架', '在植株倒伏前准备支撑。', transplanted.occurredAt, crop.supportDaysAfterTransplant, today, 'supported', ['观察植株高度与倒伏风险']))
  }
  const severity = { warning: 0, attention: 1, info: 2 }
  return tasks.sort((a, b) => severity[a.severity] - severity[b.severity] || (a.suggestedWindow?.start ?? '').localeCompare(b.suggestedWindow?.start ?? ''))
}
