import type { WeatherDay, WeatherLocationCandidate, WeatherSnapshot } from '../models/weather'

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const optionalNumber = (value: unknown) => value === null || value === undefined || finite(value)
const numberAt = (value: unknown, index: number) => Array.isArray(value) && optionalNumber(value[index]) && finite(value[index]) ? value[index] : undefined

export function isWeatherSnapshot(value: unknown): value is WeatherSnapshot {
  const validCurrent = (current: unknown) => current === undefined || (isRecord(current) && finite(current.temperatureC) && ['relativeHumidityPercent', 'precipitationMm', 'windSpeedKmh', 'windGustKmh', 'weatherCode'].every(key => optionalNumber(current[key])))
  const validDay = (day: unknown) => isRecord(day) && typeof day.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day.date) && ['temperatureMinC', 'temperatureMaxC', 'precipitationProbabilityMaxPercent', 'precipitationSumMm', 'windSpeedMaxKmh', 'windGustMaxKmh', 'et0Mm', 'weatherCode'].every(key => optionalNumber(day[key]))
  return isRecord(value) && finite(value.latitude) && value.latitude >= -90 && value.latitude <= 90 && finite(value.longitude) && value.longitude >= -180 && value.longitude <= 180 && typeof value.timezone === 'string' && typeof value.fetchedAt === 'string' && !Number.isNaN(Date.parse(value.fetchedAt)) && validCurrent(value.current) && Array.isArray(value.daily) && value.daily.every(validDay)
}

export function normalizeWeatherResponse(value: unknown, fetchedAt = new Date().toISOString()): WeatherSnapshot {
  if (!isRecord(value) || !finite(value.latitude) || !finite(value.longitude) || typeof value.timezone !== 'string' || !isRecord(value.daily) || !Array.isArray(value.daily.time)) throw new Error('天气服务返回了无效数据')
  const dailySource = value.daily
  const dailyTimes = dailySource.time as unknown[]
  const daily: WeatherDay[] = dailyTimes.map((date, index) => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('天气预报日期无效')
    return { date,
      ...(numberAt(dailySource.temperature_2m_min, index) !== undefined ? { temperatureMinC: numberAt(dailySource.temperature_2m_min, index) } : {}),
      ...(numberAt(dailySource.temperature_2m_max, index) !== undefined ? { temperatureMaxC: numberAt(dailySource.temperature_2m_max, index) } : {}),
      ...(numberAt(dailySource.precipitation_probability_max, index) !== undefined ? { precipitationProbabilityMaxPercent: numberAt(dailySource.precipitation_probability_max, index) } : {}),
      ...(numberAt(dailySource.precipitation_sum, index) !== undefined ? { precipitationSumMm: numberAt(dailySource.precipitation_sum, index) } : {}),
      ...(numberAt(dailySource.wind_speed_10m_max, index) !== undefined ? { windSpeedMaxKmh: numberAt(dailySource.wind_speed_10m_max, index) } : {}),
      ...(numberAt(dailySource.wind_gusts_10m_max, index) !== undefined ? { windGustMaxKmh: numberAt(dailySource.wind_gusts_10m_max, index) } : {}),
      ...(numberAt(dailySource.et0_fao_evapotranspiration, index) !== undefined ? { et0Mm: numberAt(dailySource.et0_fao_evapotranspiration, index) } : {}),
      ...(numberAt(dailySource.weather_code, index) !== undefined ? { weatherCode: numberAt(dailySource.weather_code, index) } : {}),
    }
  })
  const current = isRecord(value.current) && finite(value.current.temperature_2m) ? { temperatureC: value.current.temperature_2m,
    ...(finite(value.current.relative_humidity_2m) ? { relativeHumidityPercent: value.current.relative_humidity_2m } : {}),
    ...(finite(value.current.precipitation) ? { precipitationMm: value.current.precipitation } : {}),
    ...(finite(value.current.wind_speed_10m) ? { windSpeedKmh: value.current.wind_speed_10m } : {}),
    ...(finite(value.current.wind_gusts_10m) ? { windGustKmh: value.current.wind_gusts_10m } : {}),
    ...(finite(value.current.weather_code) ? { weatherCode: value.current.weather_code } : {}),
  } : undefined
  return { latitude: value.latitude, longitude: value.longitude, timezone: value.timezone, fetchedAt, ...(current ? { current } : {}), daily }
}

export async function fetchWeather(latitude: number, longitude: number, signal?: AbortSignal, fetcher: typeof fetch = fetch) {
  const params = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude), timezone: 'auto', forecast_days: '7', current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m', daily: 'temperature_2m_min,temperature_2m_max,precipitation_probability_max,precipitation_sum,weather_code,wind_speed_10m_max,wind_gusts_10m_max,et0_fao_evapotranspiration' })
  const response = await fetcher(`${FORECAST_URL}?${params}`, { signal }); if (!response.ok) throw new Error(`天气请求失败（${response.status}）`)
  return normalizeWeatherResponse(await response.json())
}

export function normalizeGeocodingResponse(value: unknown): WeatherLocationCandidate[] {
  if (!isRecord(value) || value.results === undefined) return []
  if (!Array.isArray(value.results)) throw new Error('地点服务返回了无效数据')
  return value.results.flatMap(item => {
    if (!isRecord(item) || !finite(item.id) || typeof item.name !== 'string' || typeof item.country !== 'string' || !finite(item.latitude) || !finite(item.longitude)) return []
    const adminRegion = typeof item.admin1 === 'string' ? item.admin1 : undefined; const timezone = typeof item.timezone === 'string' ? item.timezone : undefined
    const label = [item.name, adminRegion, item.country].filter(Boolean).join(' · ')
    return [{ id: item.id, name: item.name, ...(adminRegion ? { adminRegion } : {}), country: item.country, ...(timezone ? { timezone } : {}), latitude: item.latitude, longitude: item.longitude, label }]
  })
}

export async function searchWeatherLocations(query: string, signal?: AbortSignal, fetcher: typeof fetch = fetch) {
  const params = new URLSearchParams({ name: query.trim(), count: '8', language: 'zh', format: 'json' })
  const response = await fetcher(`${GEOCODING_URL}?${params}`, { signal }); if (!response.ok) throw new Error(`地点搜索失败（${response.status}）`)
  return normalizeGeocodingResponse(await response.json())
}
