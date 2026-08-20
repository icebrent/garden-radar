export interface WeatherCurrent {
  temperatureC: number
  relativeHumidityPercent?: number
  precipitationMm?: number
  windSpeedKmh?: number
  windGustKmh?: number
  weatherCode?: number
}

export interface WeatherDay {
  date: string
  temperatureMinC?: number
  temperatureMaxC?: number
  precipitationProbabilityMaxPercent?: number
  precipitationSumMm?: number
  windSpeedMaxKmh?: number
  windGustMaxKmh?: number
  et0Mm?: number
  weatherCode?: number
}

export interface WeatherSnapshot {
  latitude: number
  longitude: number
  timezone: string
  fetchedAt: string
  current?: WeatherCurrent
  daily: WeatherDay[]
}

export interface WeatherLocationCandidate {
  id: number
  name: string
  adminRegion?: string
  country: string
  timezone?: string
  latitude: number
  longitude: number
  label: string
}

export type WeatherAdviceKind = 'heat' | 'cold' | 'rain' | 'dry' | 'wind'
export type WeatherAdviceSeverity = 'info' | 'caution' | 'avoid'
export interface WeatherEvidence { date: string; metric: string; value: number; unit: string; description: string }
export interface WeatherAdvice {
  id: string
  plantingId: string
  weatherRuleId: string
  targetTaskId?: string
  targetBaseRuleId?: string
  kind: WeatherAdviceKind
  severity: WeatherAdviceSeverity
  title: string
  summary: string
  evidence: WeatherEvidence[]
}
