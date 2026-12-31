import type { Activity, AppData, Garden, Planting, PlantingStage, Preferences } from '../models/types'

export const STORAGE_KEY = 'garden-radar:data:v2'
export const LEGACY_STORAGE_KEY = 'garden-radar:data:v1'
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isString = (value: unknown): value is string => typeof value === 'string'
const isOptionalString = (value: unknown) => value === undefined || isString(value)
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const uniqueIds = (items: { id: string }[]) => new Set(items.map(item => item.id)).size === items.length
const isDateOnly = (value: unknown) => {
  if (!isString(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number); const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}
const isTimestamp = (value: unknown) => isString(value) && !Number.isNaN(Date.parse(value))
const isRange = (value: unknown) => isRecord(value) && isFiniteNumber(value.min) && isFiniteNumber(value.max) && value.min >= 0 && value.max >= value.min

const isGarden = (value: unknown): value is Garden => isRecord(value) && isString(value.id) && isString(value.name) && (value.latitude === undefined || (isFiniteNumber(value.latitude) && value.latitude >= -90 && value.latitude <= 90)) && (value.longitude === undefined || (isFiniteNumber(value.longitude) && value.longitude >= -180 && value.longitude <= 180)) && isOptionalString(value.locationLabel) && ['balcony', 'outdoor', 'greenhouse', 'indoor'].includes(String(value.environment)) && ['fullSun', 'partialSun', 'lowSun'].includes(String(value.exposure)) && (value.defaultGrowingMethod === undefined || ['inGround', 'container'].includes(String(value.defaultGrowingMethod))) && isTimestamp(value.createdAt) && isTimestamp(value.updatedAt)
const isCustomRules = (value: unknown) => value === undefined || (isRecord(value) && (value.seedlingDurationDays === undefined || isRange(value.seedlingDurationDays)) && (value.wateringIntervalDays === undefined || (isFiniteNumber(value.wateringIntervalDays) && value.wateringIntervalDays > 0)) && isOptionalString(value.notes))
const isPlanting = (value: unknown): value is Planting => isRecord(value) && ['id', 'cropId', 'gardenId', 'name'].every(key => isString(value[key])) && isDateOnly(value.startedAt) && ['directSow', 'seedling', 'transplant', 'established'].includes(String(value.startType)) && ['sowing', 'germination', 'seedling', 'establishment', 'vegetative', 'flowering', 'fruiting', 'harvesting', 'completed'].includes(String(value.initialStage)) && ['active', 'completed', 'archived'].includes(String(value.status)) && ['inGround', 'container'].includes(String(value.growingMethod)) && isCustomRules(value.customRules) && isTimestamp(value.createdAt) && isTimestamp(value.updatedAt)
const isMetadata = (value: unknown) => value === undefined || (isRecord(value) && Object.values(value).every(item => ['string', 'number', 'boolean'].includes(typeof item)))
const isActivity = (value: unknown): value is Activity => isRecord(value) && isString(value.id) && isString(value.plantingId) && isDateOnly(value.occurredAt) && ['sowed', 'germinated', 'thinned', 'transplanted', 'fertilized', 'supported', 'pruned', 'flowered', 'fruitSet', 'harvested', 'custom'].includes(String(value.type)) && isOptionalString(value.note) && isMetadata(value.metadata) && isTimestamp(value.createdAt) && isTimestamp(value.updatedAt)
const isPreferences = (value: unknown): value is Preferences => isRecord(value) && (value.primaryGardenId === undefined || isString(value.primaryGardenId)) && value.temperatureUnit === 'celsius' && value.locale === 'zh-CN'

export function isAppData(value: unknown): value is AppData {
  if (!isRecord(value) || value.schemaVersion !== 2 || !Array.isArray(value.gardens) || !Array.isArray(value.plantings) || !Array.isArray(value.activities) || !isPreferences(value.preferences)) return false
  if (!value.gardens.every(isGarden) || !value.plantings.every(isPlanting) || !value.activities.every(isActivity)) return false
  const gardens = value.gardens as Garden[]; const plantings = value.plantings as Planting[]; const activities = value.activities as Activity[]
  const gardenIds = new Set(gardens.map(item => item.id)); const plantingIds = new Set(plantings.map(item => item.id))
  return uniqueIds(gardens) && uniqueIds(plantings) && uniqueIds(activities) && plantings.every(item => gardenIds.has(item.gardenId)) && activities.every(item => plantingIds.has(item.plantingId)) && (value.preferences.primaryGardenId === undefined || gardenIds.has(value.preferences.primaryGardenId))
}

type LegacyRecord = Record<string, unknown>
const isLegacyGarden = (value: unknown) => isRecord(value) && isString(value.id) && isString(value.name) && isFiniteNumber(value.latitude) && isFiniteNumber(value.longitude) && ['balcony', 'yard', 'greenhouse'].includes(String(value.environment)) && ['fullSun', 'partialSun', 'shade'].includes(String(value.exposure)) && isTimestamp(value.createdAt) && isTimestamp(value.updatedAt)
const isLegacyPlanting = (value: unknown) => isRecord(value) && ['id', 'cropId', 'gardenId', 'name'].every(key => isString(value[key])) && isDateOnly(value.startedAt) && ['directSow', 'seedling', 'transplant', 'established'].includes(String(value.startType)) && ['planned', 'sown', 'germinated', 'seedling', 'transplanted', 'growing', 'flowering', 'harvesting', 'finished'].includes(String(value.stage)) && ['ground', 'container'].includes(String(value.growingMethod)) && isTimestamp(value.createdAt) && isTimestamp(value.updatedAt)
const isLegacyData = (value: unknown): value is { schemaVersion: 1; gardens: LegacyRecord[]; plantings: LegacyRecord[]; activities: Activity[]; preferences: Preferences } => isRecord(value) && value.schemaVersion === 1 && Array.isArray(value.gardens) && value.gardens.every(isLegacyGarden) && Array.isArray(value.plantings) && value.plantings.every(isLegacyPlanting) && Array.isArray(value.activities) && value.activities.every(isActivity) && isPreferences(value.preferences)
const legacyStage: Record<string, PlantingStage> = { planned: 'sowing', sown: 'sowing', germinated: 'seedling', seedling: 'seedling', transplanted: 'establishment', growing: 'vegetative', flowering: 'flowering', harvesting: 'harvesting', finished: 'completed' }

export const freshData = (): AppData => ({ schemaVersion: 2, gardens: [], plantings: [], activities: [], preferences: { temperatureUnit: 'celsius', locale: 'zh-CN' } })
export function migrateData(value: unknown): AppData | undefined {
  if (isAppData(value)) return value
  if (!isLegacyData(value)) return undefined
  const data: AppData = {
    schemaVersion: 2,
    gardens: value.gardens.map(item => ({ id: String(item.id), name: String(item.name), latitude: Number(item.latitude), longitude: Number(item.longitude), environment: item.environment === 'yard' ? 'outdoor' : item.environment as Garden['environment'], exposure: item.exposure === 'shade' ? 'lowSun' : item.exposure as Garden['exposure'], createdAt: String(item.createdAt), updatedAt: String(item.updatedAt) })),
    plantings: value.plantings.map(item => ({ id: String(item.id), cropId: String(item.cropId), gardenId: String(item.gardenId), name: String(item.name), startedAt: String(item.startedAt), startType: item.startType as Planting['startType'], initialStage: legacyStage[String(item.stage)] ?? 'sowing', status: item.stage === 'finished' ? 'completed' : 'active', growingMethod: item.growingMethod === 'ground' ? 'inGround' : 'container', ...(isCustomRules(item.customRules) && item.customRules ? { customRules: item.customRules } : {}), createdAt: String(item.createdAt), updatedAt: String(item.updatedAt) })),
    activities: value.activities,
    preferences: value.preferences,
  }
  return isAppData(data) ? data : undefined
}

type Snapshot = { key: string; raw: string | null }
export type LoadDataResult = { data: AppData; snapshot: Snapshot; error?: 'read' | 'parse' | 'schema' }

function snapshot(storage: Pick<Storage, 'getItem'>): Snapshot {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw !== null) return { key: STORAGE_KEY, raw }
  return { key: LEGACY_STORAGE_KEY, raw: storage.getItem(LEGACY_STORAGE_KEY) }
}

export function loadDataWithStatus(storage?: Pick<Storage, 'getItem'>): LoadDataResult {
  let source: Snapshot
  try { source = snapshot(storage ?? localStorage) }
  catch { return { data: freshData(), snapshot: { key: STORAGE_KEY, raw: null }, error: 'read' } }
  if (source.raw === null) return { data: freshData(), snapshot: source }
  let value: unknown
  try { value = JSON.parse(source.raw) }
  catch { return { data: freshData(), snapshot: source, error: 'parse' } }
  const data = migrateData(value)
  return data ? { data, snapshot: source } : { data: freshData(), snapshot: source, error: 'schema' }
}

export function matchesSnapshot(expected: Snapshot, storage: Pick<Storage, 'getItem'>) {
  const current = snapshot(storage)
  return current.key === expected.key && current.raw === expected.raw
}

export type WriteMode = 'edit' | 'restore' | 'reset'
type WriteResult = { ok: true; next: LoadDataResult; legacyCleanupFailed?: true } | { ok: false; reason: 'read' | 'damaged' | 'conflict' | 'write' }

export async function commitData(
  base: LoadDataResult, data: AppData, mode: WriteMode,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
): Promise<WriteResult> {
  if (base.error === 'read') return { ok: false, reason: 'read' }
  if (base.error && mode === 'edit') return { ok: false, reason: 'damaged' }

  // Compare inside the lock: another tab may have saved while this one waited.
  const commit = (): WriteResult => {
    try {
      if (!matchesSnapshot(base.snapshot, storage ?? localStorage)) return { ok: false, reason: 'conflict' }
    } catch { return { ok: false, reason: 'read' } }
    try {
      const target = storage ?? localStorage
      const raw = saveData(data, target)
      const next = { data, snapshot: { key: STORAGE_KEY, raw } }
      if (mode === 'reset') {
        // The current save is already committed even if the legacy key is protected.
        try {
          target.removeItem(LEGACY_STORAGE_KEY)
          if (target.getItem(LEGACY_STORAGE_KEY) !== null) return { ok: true, next, legacyCleanupFailed: true }
        } catch { return { ok: true, next, legacyCleanupFailed: true } }
      }
      return { ok: true, next }
    } catch { return { ok: false, reason: 'write' } }
  }
  try {
    if (typeof window !== 'undefined' && navigator.locks) {
      return await navigator.locks.request(STORAGE_KEY, commit)
    }
    return commit()
  } catch { return { ok: false, reason: 'write' } }
}

export function loadData(storage?: Pick<Storage, 'getItem'>): AppData { return loadDataWithStatus(storage).data }
export function saveData(data: AppData, storage: Pick<Storage, 'setItem'> = localStorage) { if (!isAppData(data)) throw new Error('Refusing to persist invalid Garden Radar data'); const raw = JSON.stringify(data); storage.setItem(STORAGE_KEY, raw); return raw }
export function parseImport(text: string): { ok: true; data: AppData } | { ok: false; reason: 'json' | 'schema' } { let value: unknown; try { value = JSON.parse(text) } catch { return { ok: false, reason: 'json' } }; const data = migrateData(value); return data ? { ok: true, data } : { ok: false, reason: 'schema' } }
