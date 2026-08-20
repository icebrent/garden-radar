import { createContext, useContext } from 'react'
import type { WeatherSnapshot } from '../models/weather'

export type WeatherAvailability = 'idle' | 'loading' | 'fresh' | 'stale' | 'error'
export interface GardenWeatherContextValue {
  status: WeatherAvailability
  snapshot?: WeatherSnapshot
  error?: string
  refresh: () => void
}
export const GardenWeatherContext = createContext<GardenWeatherContextValue | null>(null)
export function useGardenWeather() { const value = useContext(GardenWeatherContext); if (!value) throw new Error('useGardenWeather must be used inside WeatherProvider'); return value }
