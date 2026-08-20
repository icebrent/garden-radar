import type { CropApplicability, CropCategory, CropProfile, DayRange, SeasonalWindow, SunlightRequirement, Tolerance } from '../../models/cropTypes'

type TaskInput = { germination: DayRange; thinning?: DayRange; transplant?: DayRange & { leaves?: DayRange; night?: number }; establishment?: DayRange; fertilizing?: DayRange; support?: DayRange & { anchor?: 'germinated' | 'transplanted' } }
export interface CropInput { id: string; displayName: string; category: CropCategory; sourceId: string; applicability?: CropApplicability; temperature: DayRange; tasks: TaskInput; watering: CropProfile['wateringTendency']; harvest: DayRange; sunlight: SunlightRequirement; cold: Tolerance; heat: Tolerance; seasons: Array<[string, number, number, SeasonalWindow['startMethod']]>; notes?: string }

const normalizedNote = '天数为来源支持后的保守产品规范化范围，仍需以植株观察为准。'
const heuristicNote = '固定时间窗是 general heuristic；需结合植株状态、介质与肥力现场确认。'

export function defineCrop(input: CropInput): CropProfile {
  const applicability = input.applicability ?? 'general'
  const base = (suffix: string, window: DayRange, evidenceNote = normalizedNote) => ({ id: `${input.id}.${suffix}`, window, sourceIds: [input.sourceId], applicability, evidenceNote })
  return { id: input.id, displayName: input.displayName, category: input.category, applicability, sowingTemperatureC: input.temperature, taskRules: {
    germinationCheck: base('germination-check', input.tasks.germination),
    ...(input.tasks.thinning ? { thinningCheck: base('thinning-check', input.tasks.thinning) } : {}),
    ...(input.tasks.transplant ? { transplantCheck: { ...base('transplant-check', input.tasks.transplant), conditions: { ...(input.tasks.transplant.leaves ? { trueLeafRange: input.tasks.transplant.leaves } : {}), ...(input.tasks.transplant.night ? { minimumNightTemperatureC: input.tasks.transplant.night } : {}) } } } : {}),
    ...(input.tasks.establishment ? { establishmentCheck: base('establishment-check', input.tasks.establishment, heuristicNote) } : {}),
    ...(input.tasks.fertilizing ? { firstFertilizing: base('first-fertilizing', input.tasks.fertilizing, heuristicNote) } : {}),
    ...(input.tasks.support ? { supportCheck: { ...base('support-check', input.tasks.support, '来源支持支撑需要；时间窗为 general heuristic。'), anchor: input.tasks.support.anchor } } : {}),
  }, wateringTendency: input.watering, harvestDays: input.harvest, sunlightRequirement: input.sunlight, coldTolerance: input.cold, heatTolerance: input.heat,
  seasonalWindows: input.seasons.map(([suffix, startMonth, endMonth, startMethod]) => ({ id: `${input.id}.season-${suffix}`, startMonth, endMonth, startMethod, sourceIds: [input.sourceId], applicability, evidenceNote: '月级窗口是家庭园艺的保守参考；地区、品种与当年天气会改变实际时机。' })), notes: input.notes }
}
