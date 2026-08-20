import type { CropApplicability, DayRange, SeasonalWindow } from './cropTypes'

export type SeasonRecommendationLevel = 'recommended' | 'consider' | 'wait' | 'notRecommended'
export type SeasonEvidenceType = 'season' | 'temperature' | 'sunlight' | 'weather' | 'environment' | 'applicability'
export type SeasonEvidenceState = 'positive' | 'neutral' | 'caution' | 'negative'

export interface SeasonEvidence {
  type: SeasonEvidenceType
  state: SeasonEvidenceState
  label: string
  detail: string
  ruleId: string
  sourceRuleId?: string
}

export interface SeasonRecommendation {
  cropId: string
  cropName: string
  category: string
  level: SeasonRecommendationLevel
  startMethod: SeasonalWindow['startMethod']
  title: string
  summary: string
  baseReasons: SeasonEvidence[]
  weatherReasons: SeasonEvidence[]
  warnings: SeasonEvidence[]
  seasonalWindowMatch: boolean
  selectedWindow: SeasonalWindow
  applicability: CropApplicability
  estimatedHarvest: DayRange
}
