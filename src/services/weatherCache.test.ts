import { describe, expect, it } from 'vitest'
import type { WeatherSnapshot } from '../models/weather'
import { readWeatherCache, WEATHER_CACHE_KEY, WEATHER_CACHE_TTL_MS, writeWeatherCache } from './weatherCache'

const snapshot: WeatherSnapshot = { latitude: 35.7, longitude: 139.7, timezone: 'Asia/Tokyo', fetchedAt: '2026-08-20T00:00:00Z', daily: [] }
const memoryStorage = () => { const data = new Map<string, string>(); return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value) }, data } }

describe('weather cache', () => {
  it('stores weather outside AppData under its own namespace', () => { const storage = memoryStorage(); writeWeatherCache(snapshot, storage); expect(storage.data.has(WEATHER_CACHE_KEY)).toBe(true); expect(storage.data.has('garden-radar:data:v2')).toBe(false) })
  it('reports fresh cache within the centralized TTL', () => { const storage = memoryStorage(); writeWeatherCache(snapshot, storage); expect(readWeatherCache(35.7, 139.7, Date.parse(snapshot.fetchedAt) + WEATHER_CACHE_TTL_MS, storage)?.fresh).toBe(true) })
  it('keeps expired cache available and marks it stale', () => { const storage = memoryStorage(); writeWeatherCache(snapshot, storage); const cached = readWeatherCache(35.7, 139.7, Date.parse(snapshot.fetchedAt) + WEATHER_CACHE_TTL_MS + 1, storage); expect(cached).toMatchObject({ snapshot, fresh: false }) })
  it('can index a gridded provider response by the requested coordinates', () => { const storage = memoryStorage(); writeWeatherCache(snapshot, storage, { latitude: 35.68, longitude: 139.69 }); expect(readWeatherCache(35.68, 139.69, Date.parse(snapshot.fetchedAt), storage)?.snapshot).toEqual(snapshot) })
  it('ignores malformed cache data', () => { const storage = { getItem: () => '{bad json' }; expect(readWeatherCache(1, 2, Date.now(), storage)).toBeUndefined() })
})
