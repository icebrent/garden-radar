import type { CropProfile, DerivedTask } from '../models/cropTypes'
import type { Activity, Planting } from '../models/types'
import { addDays, daysBetween } from './date'
import { currentStage } from './cropStage'

export interface TaskDerivationInput { planting: Planting; activities: Activity[]; crop: CropProfile; today: string }

export function actionableTasks({ planting, activities, crop, today }: TaskDerivationInput): DerivedTask[] {
  const stage = currentStage(planting, activities)
  const days = daysBetween(planting.startedAt, today)
  const tasks: DerivedTask[] = []

  if (stage === 'sown' && days >= crop.germinationDays.min) {
    const overdue = days > crop.germinationDays.max
    tasks.push({ id: `${planting.id}-germination-check`, plantingId: planting.id, reason: 'today', severity: overdue ? 'warning' : 'attention', title: '检查出苗情况', summary: overdue ? '已超过常见发芽区间，检查温度与水分。' : '已进入常见发芽检查窗口。', explanation: [`播种后第 ${days} 天`, `常见发芽区间为 ${crop.germinationDays.min}–${crop.germinationDays.max} 天`], suggestedWindow: { start: addDays(planting.startedAt, crop.germinationDays.min), end: addDays(planting.startedAt, crop.germinationDays.max) }, actionType: 'germinated' })
  }

  const seedlingRange = planting.customRules?.seedlingDurationDays ?? crop.seedlingDurationDays
  if ((stage === 'germinated' || stage === 'seedling') && seedlingRange) {
    const start = addDays(planting.startedAt, seedlingRange.min)
    const end = addDays(planting.startedAt, seedlingRange.max)
    if (today >= start) tasks.push({ id: `${planting.id}-transplant-check`, plantingId: planting.id, reason: 'today', severity: today > end ? 'warning' : 'attention', title: '检查是否可以移栽', summary: '时间窗口只是线索，还需确认真叶与夜间温度。', explanation: [`建议育苗期 ${seedlingRange.min}–${seedlingRange.max} 天`, crop.transplantConditions?.trueLeafRange ? `观察真叶是否达到 ${crop.transplantConditions.trueLeafRange.min}–${crop.transplantConditions.trueLeafRange.max} 片` : '观察植株是否健壮', crop.transplantConditions?.minimumNightTemperatureC ? `移栽前确认夜间最低温不低于约 ${crop.transplantConditions.minimumNightTemperatureC}°C` : '移栽前确认近期天气稳定'], suggestedWindow: { start, end }, actionType: 'transplanted' })
    else if (daysBetween(today, start) <= 3) tasks.push({ id: `${planting.id}-transplant-upcoming`, plantingId: planting.id, reason: 'upcoming', severity: 'info', title: '即将进入移栽检查窗口', summary: `${daysBetween(today, start)} 天后开始检查生长条件。`, explanation: ['未来节点是建议窗口，不是强制日期。'], suggestedWindow: { start, end }, actionType: 'transplanted' })
  }
  return tasks
}
