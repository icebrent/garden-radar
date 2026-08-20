import { describe, expect, it, vi } from 'vitest'
import { fetchWeather, normalizeGeocodingResponse, normalizeWeatherResponse } from './weather'

const response = { latitude: 35.7, longitude: 139.7, timezone: 'Asia/Tokyo', current: { temperature_2m: 31.2, relative_humidity_2m: 62, wind_gusts_10m: 18 }, daily: { time: ['2026-08-20', '2026-08-21'], temperature_2m_min: [25, 26], temperature_2m_max: [33, 35], precipitation_probability_max: [10, 70], precipitation_sum: [0, 12], wind_gusts_10m_max: [20, 48], et0_fao_evapotranspiration: [4.1, null] } }

describe('weather service', () => {
  it('normalizes provider fields into WeatherSnapshot', () => expect(normalizeWeatherResponse(response, '2026-08-20T10:00:00Z')).toMatchObject({ timezone: 'Asia/Tokyo', fetchedAt: '2026-08-20T10:00:00Z', current: { temperatureC: 31.2, relativeHumidityPercent: 62 }, daily: [{ date: '2026-08-20', temperatureMinC: 25, temperatureMaxC: 33, precipitationSumMm: 0, et0Mm: 4.1 }, { date: '2026-08-21', temperatureMaxC: 35 }] }))
  it('omits missing and null optional fields', () => { const result = normalizeWeatherResponse({ latitude: 1, longitude: 2, timezone: 'UTC', daily: { time: ['2026-08-20'], temperature_2m_max: [null] } }); expect(result.current).toBeUndefined(); expect(result.daily[0]).toEqual({ date: '2026-08-20' }) })
  it('rejects structurally invalid forecast responses', () => expect(() => normalizeWeatherResponse({ latitude: 1, daily: {} })).toThrow(/无效/))
  it('rejects invalid daily dates', () => expect(() => normalizeWeatherResponse({ latitude: 1, longitude: 2, timezone: 'UTC', daily: { time: ['tomorrow'] } })).toThrow(/日期/))
  it('normalizes valid geocoding candidates and skips malformed rows', () => expect(normalizeGeocodingResponse({ results: [{ id: 1, name: '世田谷区', admin1: '东京都', country: '日本', timezone: 'Asia/Tokyo', latitude: 35.64, longitude: 139.65 }, { bad: true }] })).toEqual([{ id: 1, name: '世田谷区', adminRegion: '东京都', country: '日本', timezone: 'Asia/Tokyo', latitude: 35.64, longitude: 139.65, label: '世田谷区 · 东京都 · 日本' }]))
  it('reports request errors without testing the live provider', async () => { const fetcher = vi.fn().mockResolvedValue({ ok: false, status: 503 }); await expect(fetchWeather(1, 2, undefined, fetcher as never)).rejects.toThrow('503') })
})
