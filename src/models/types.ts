export type GardenEnvironment = 'balcony' | 'outdoor' | 'greenhouse' | 'indoor'
export type GardenExposure = 'fullSun' | 'partialSun' | 'lowSun'
export type StartType = 'directSow' | 'seedling' | 'transplant' | 'established'
export type GrowingMethod = 'inGround' | 'container'
export type PlantingStage = 'sowing' | 'germination' | 'seedling' | 'establishment' | 'vegetative' | 'flowering' | 'fruiting' | 'harvesting' | 'completed'
export type PlantingStatus = 'active' | 'completed' | 'archived'
export type ActivityType = 'sowed' | 'germinated' | 'thinned' | 'transplanted' | 'fertilized' | 'supported' | 'pruned' | 'flowered' | 'fruitSet' | 'harvested' | 'custom'

export interface Garden {
  id: string
  name: string
  latitude?: number
  longitude?: number
  locationLabel?: string
  environment: GardenEnvironment
  exposure: GardenExposure
  defaultGrowingMethod?: GrowingMethod
  createdAt: string
  updatedAt: string
}

export interface PlantingCustomRules {
  seedlingDurationDays?: { min: number; max: number }
  wateringIntervalDays?: number
  notes?: string
}

export interface Planting {
  id: string
  cropId: string
  gardenId: string
  name: string
  startedAt: string
  startType: StartType
  initialStage: PlantingStage
  status: PlantingStatus
  growingMethod: GrowingMethod
  customRules?: PlantingCustomRules
  createdAt: string
  updatedAt: string
}

export interface Activity {
  id: string
  plantingId: string
  type: ActivityType
  occurredAt: string
  note?: string
  metadata?: Record<string, string | number | boolean>
  createdAt: string
  updatedAt: string
}

export interface Preferences {
  primaryGardenId?: string
  temperatureUnit: 'celsius'
  locale: 'zh-CN'
}

export interface AppData {
  schemaVersion: 2
  gardens: Garden[]
  plantings: Planting[]
  activities: Activity[]
  preferences: Preferences
}

export type ToastKind = 'success' | 'error' | 'info'
export interface ToastMessage { id: string; message: string; kind: ToastKind; undo?: (latest: AppData) => AppData }
