export type CropCategory = 'leafy' | 'root' | 'fruiting' | 'herb' | 'legume'
export type SunlightRequirement = 'fullSun' | 'partialSun'
export type Tolerance = 'low' | 'medium' | 'high'

export interface DayRange { min: number; max: number }
export interface TemperatureRange { min: number; max: number }
export interface SeasonalWindow { startMonth: number; endMonth: number; startMethod: 'directSow' | 'seedling' | 'either' }
export interface CropKnowledgeSource { title: string; url?: string; region?: string }

export interface CropProfile {
  id: string
  displayName: string
  category: CropCategory
  sowingTemperatureC: TemperatureRange
  germinationDays: DayRange
  seedlingDurationDays?: DayRange
  thinningDaysAfterGermination?: DayRange
  transplantConditions?: { trueLeafRange?: DayRange; minimumNightTemperatureC?: number }
  establishmentDays?: DayRange
  firstFertilizingDaysAfterTransplant?: DayRange
  supportDaysAfterTransplant?: DayRange
  fertilizingIntervalDays?: DayRange
  wateringTendency: 'low' | 'moderate' | 'high'
  harvestDays: DayRange
  sunlightRequirement: SunlightRequirement
  coldTolerance: Tolerance
  heatTolerance: Tolerance
  seasonalWindows: SeasonalWindow[]
  sources?: CropKnowledgeSource[]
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
}
