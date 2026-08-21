export type CropCategory = 'leafy' | 'root' | 'fruiting' | 'herb' | 'legume'
export type SunlightRequirement = 'fullSun' | 'partialSun'
export type Tolerance = 'low' | 'medium' | 'high'

export interface DayRange { min: number; max: number }
export interface TemperatureRange { min: number; max: number }
export type CropApplicability = 'general' | 'JP' | 'CN'
export interface CropKnowledgeSource { id: string; title: string; organization?: string; url?: string; region?: CropApplicability; notes?: string }
export interface CropRuleBase { id: string; sourceIds?: string[]; applicability: CropApplicability; evidenceNote?: string }
export interface SeasonalWindow extends CropRuleBase { startMonth: number; endMonth: number; startMethod: 'directSow' | 'seedling' | 'either' }
export type TaskRuleAnchor = 'germinated' | 'transplanted'
export interface TimedCropRule extends CropRuleBase { window: DayRange; anchor?: TaskRuleAnchor }
export interface CropTaskRules {
  germinationCheck: TimedCropRule
  thinningCheck?: TimedCropRule
  transplantCheck?: TimedCropRule & { conditions?: { trueLeafRange?: DayRange; minimumNightTemperatureC?: number } }
  establishmentCheck?: TimedCropRule
  firstFertilizing?: TimedCropRule
  supportCheck?: TimedCropRule
}

export interface CropProfile {
  id: string
  displayName: string
  category: CropCategory
  sowingTemperatureC: TemperatureRange
  applicability: CropApplicability
  taskRules: CropTaskRules
  fertilizingIntervalDays?: DayRange
  wateringTendency: 'low' | 'moderate' | 'high'
  harvestDays: DayRange
  sunlightRequirement: SunlightRequirement
  coldTolerance: Tolerance
  heatTolerance: Tolerance
  seasonalWindows: SeasonalWindow[]
  notes?: string
}

export type TaskReason = 'today' | 'upcoming'
export type TaskSeverity = 'attention' | 'warning' | 'info'
export type TaskStatus = 'upcoming' | 'actionable' | 'overdue'
export interface TaskCondition { type: 'time' | 'userCheck'; label: string; state: 'met' | 'needsConfirmation' }
export interface DerivedTask {
  id: string
  plantingId: string
  reason: TaskReason
  severity: TaskSeverity
  status: TaskStatus
  title: string
  summary: string
  explanation: string[]
  conditions: TaskCondition[]
  suggestedWindow?: { start: string; end: string }
  actionType?: string
  ruleId: string
}
