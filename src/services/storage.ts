import type { Activity, AppData, Garden, Planting, Preferences } from '../models/types'

export const STORAGE_KEY = 'garden-radar:data:v1'
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isString = (value: unknown): value is string => typeof value === 'string'
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const uniqueIds = (items: { id: string }[]) => new Set(items.map(item => item.id)).size === items.length

const isGarden = (value: unknown): value is Garden => isRecord(value) && isString(value.id) && isString(value.name) && isFiniteNumber(value.latitude) && value.latitude >= -90 && value.latitude <= 90 && isFiniteNumber(value.longitude) && value.longitude >= -180 && value.longitude <= 180 && ['balcony', 'yard', 'greenhouse'].includes(String(value.environment)) && ['fullSun', 'partialSun', 'shade'].includes(String(value.exposure)) && isString(value.createdAt) && isString(value.updatedAt)
const isPlanting = (value: unknown): value is Planting => isRecord(value) && ['id', 'cropId', 'gardenId', 'name', 'startedAt', 'createdAt', 'updatedAt'].every(key => isString(value[key])) && ['directSow', 'seedling', 'transplant', 'established'].includes(String(value.startType)) && ['planned', 'sown', 'germinated', 'seedling', 'transplanted', 'growing', 'flowering', 'harvesting', 'finished'].includes(String(value.stage)) && ['ground', 'container'].includes(String(value.growingMethod))
const isActivity = (value: unknown): value is Activity => isRecord(value) && ['id', 'plantingId', 'occurredAt', 'createdAt', 'updatedAt'].every(key => isString(value[key])) && ['sowed', 'germinated', 'thinned', 'transplanted', 'watered', 'fertilized', 'supported', 'pruned', 'flowered', 'harvested', 'custom'].includes(String(value.type))
const isPreferences = (value: unknown): value is Preferences => isRecord(value) && (value.primaryGardenId === undefined || isString(value.primaryGardenId)) && value.temperatureUnit === 'celsius' && value.locale === 'zh-CN'

export function isAppData(value: unknown): value is AppData {
  if (!isRecord(value) || value.schemaVersion !== 1 || !Array.isArray(value.gardens) || !Array.isArray(value.plantings) || !Array.isArray(value.activities) || !isPreferences(value.preferences)) return false
  if (!value.gardens.every(isGarden) || !value.plantings.every(isPlanting) || !value.activities.every(isActivity)) return false
  const gardens = value.gardens as Garden[]; const plantings = value.plantings as Planting[]; const activities = value.activities as Activity[]
  const gardenIds = new Set(gardens.map(item => item.id)); const plantingIds = new Set(plantings.map(item => item.id))
  return uniqueIds(gardens) && uniqueIds(plantings) && uniqueIds(activities) && plantings.every(item => gardenIds.has(item.gardenId)) && activities.every(item => plantingIds.has(item.plantingId)) && (value.preferences.primaryGardenId === undefined || gardenIds.has(value.preferences.primaryGardenId))
}

export const freshData = (): AppData => ({ schemaVersion: 1, gardens: [], plantings: [], activities: [], preferences: { temperatureUnit: 'celsius', locale: 'zh-CN' } })
export function migrateData(value: unknown): AppData | undefined { return isAppData(value) ? value : undefined }
export function loadData(storage: Pick<Storage, 'getItem'> = localStorage): AppData { const raw = storage.getItem(STORAGE_KEY); if (!raw) return freshData(); try { return migrateData(JSON.parse(raw)) ?? freshData() } catch { return freshData() } }
export function saveData(data: AppData, storage: Pick<Storage, 'setItem'> = localStorage) { if (!isAppData(data)) throw new Error('Refusing to persist invalid Garden Radar data'); storage.setItem(STORAGE_KEY, JSON.stringify(data)) }
export function parseImport(text: string): { ok: true; data: AppData } | { ok: false; reason: 'json' | 'schema' } { let value: unknown; try { value = JSON.parse(text) } catch { return { ok: false, reason: 'json' } }; const data = migrateData(value); return data ? { ok: true, data } : { ok: false, reason: 'schema' } }
