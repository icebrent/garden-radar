import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { WeatherSnapshot } from '../models/weather'
import { readWeatherCache, writeWeatherCache } from '../services/weatherCache'
import { fetchWeather } from '../services/weather'
import { useAppData } from './useAppData'
import { GardenWeatherContext, type WeatherAvailability } from './useGardenWeather'

export function WeatherProvider({ children }: { children: ReactNode }) {
  const { data } = useAppData(); const garden = data.gardens.find(item => item.id === data.preferences.primaryGardenId) ?? data.gardens[0]
  const latitude = garden?.latitude; const longitude = garden?.longitude
  const [state, setState] = useState<{ status: WeatherAvailability; snapshot?: WeatherSnapshot; error?: string }>({ status: 'idle' })
  const [refreshToken, setRefreshToken] = useState(0); const requestId = useRef(0)
  const refresh = useCallback(() => setRefreshToken(token => token + 1), [])
  useEffect(() => {
    if (latitude === undefined || longitude === undefined) { requestId.current += 1; setState({ status: 'idle' }); return }
    const id = ++requestId.current; const controller = new AbortController(); const cached = readWeatherCache(latitude, longitude); const forced = refreshToken > 0
    if (cached?.fresh && !forced) { setState({ status: 'fresh', snapshot: cached.snapshot }); return () => controller.abort() }
    setState(cached ? { status: 'stale', snapshot: cached.snapshot } : { status: 'loading' })
    fetchWeather(latitude, longitude, controller.signal).then(snapshot => {
      if (requestId.current !== id) return; writeWeatherCache(snapshot, localStorage, { latitude, longitude }); setState({ status: 'fresh', snapshot })
    }).catch(error => {
      if (controller.signal.aborted || requestId.current !== id) return
      const message = error instanceof Error ? error.message : '天气信息暂时不可用'
      setState(cached ? { status: 'stale', snapshot: cached.snapshot, error: message } : { status: 'error', error: message })
    })
    return () => controller.abort()
  }, [latitude, longitude, refreshToken])
  const value = useMemo(() => ({ ...state, refresh }), [state, refresh])
  return <GardenWeatherContext.Provider value={value}>{children}</GardenWeatherContext.Provider>
}
