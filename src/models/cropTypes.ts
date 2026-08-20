export type CropCategory = 'leafy' | 'root' | 'fruiting' | 'herb' | 'legume'
export type SunlightRequirement = 'fullSun' | 'partialSun'
export type Tolerance = 'low' | 'medium' | 'high'

export interface DayRange { min: number; max: number }
export interface TemperatureRange { min: number; max: number }
export interface SeasonalWindow { startMonth: number; endMonth: number; startMethod: 'directSow' | 'seedling' | 'either' }

export interface CropProfile {
  id: string
  displayName: string
  category: CropCategory
  sowingTemperatureC: TemperatureRange
  germinationDays: DayRange
  seedlingDurationDays?: DayRange
  transplantConditions?: {
    trueLeafRange?: DayRange
    minimumNightTemperatureC?: number
  }
  fertilizingIntervalDays?: DayRange
  wateringTendency: 'low' | 'moderate' | 'high'
  harvestDays: DayRange
  sunlightRequirement: SunlightRequirement
  coldTolerance: Tolerance
  heatTolerance: Tolerance
  seasonalWindows: SeasonalWindow[]
}

export type TaskReason = 'today' | 'weather' | 'upcoming'
export type TaskSeverity = 'attention' | 'warning' | 'info'
export interface DerivedTask {
  id: string
  plantingId: string
  reason: TaskReason
  severity: TaskSeverity
  title: string
  summary: string
  explanation: string[]
  suggestedWindow?: { start: string; end: string }
  actionType?: string
}
