import type { WeatherSnapshot } from '../models/weather'
import { isWeatherSnapshot } from './weather'

export const WEATHER_CACHE_KEY = 'garden-radar:weather-cache:v1'
export const WEATHER_CACHE_TTL_MS = 45 * 60 * 1000

type CacheRecord = Record<string, WeatherSnapshot>
export const weatherCoordinateKey = (latitude: number, longitude: number) => `${latitude.toFixed(4)},${longitude.toFixed(4)}`

function readAll(storage: Pick<Storage, 'getItem'>): CacheRecord {
  try {
    const value: unknown = JSON.parse(storage.getItem(WEATHER_CACHE_KEY) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, WeatherSnapshot] => isWeatherSnapshot(entry[1])))
  } catch { return {} }
}

export function readWeatherCache(latitude: number, longitude: number, nowMs = Date.now(), storage: Pick<Storage, 'getItem'> = localStorage) {
  const snapshot = readAll(storage)[weatherCoordinateKey(latitude, longitude)]
  if (!snapshot) return undefined
  return { snapshot, fresh: nowMs - Date.parse(snapshot.fetchedAt) <= WEATHER_CACHE_TTL_MS }
}

export function writeWeatherCache(snapshot: WeatherSnapshot, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage, cacheCoordinates = { latitude: snapshot.latitude, longitude: snapshot.longitude }) {
  const records = readAll(storage); records[weatherCoordinateKey(cacheCoordinates.latitude, cacheCoordinates.longitude)] = snapshot
  storage.setItem(WEATHER_CACHE_KEY, JSON.stringify(records))
}

export function clearWeatherCache(storage: Pick<Storage, 'removeItem'> = localStorage) { storage.removeItem(WEATHER_CACHE_KEY) }
