export type GardenEnvironment = 'balcony' | 'yard' | 'greenhouse'
export type GardenExposure = 'fullSun' | 'partialSun' | 'shade'
export type StartType = 'directSow' | 'seedling' | 'transplant' | 'established'
export type GrowingMethod = 'ground' | 'container'
export type PlantingStage = 'planned' | 'sown' | 'germinated' | 'seedling' | 'transplanted' | 'growing' | 'flowering' | 'harvesting' | 'finished'
export type ActivityType = 'sowed' | 'germinated' | 'thinned' | 'transplanted' | 'watered' | 'fertilized' | 'supported' | 'pruned' | 'flowered' | 'harvested' | 'custom'

export interface Garden {
  id: string
  name: string
  latitude: number
  longitude: number
  environment: GardenEnvironment
  exposure: GardenExposure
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
  stage: PlantingStage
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
  schemaVersion: 1
  gardens: Garden[]
  plantings: Planting[]
  activities: Activity[]
  preferences: Preferences
}
