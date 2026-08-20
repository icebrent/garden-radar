import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Activity, AppData, Garden, Planting } from '../models/types'
import { loadData, saveData } from '../services/storage'
import { AppDataContext } from './useAppData'

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const firstRender = useRef(true)
  useEffect(() => { if (firstRender.current) { firstRender.current = false; return }; saveData(data) }, [data])
  const saveGarden = useCallback((garden: Garden) => setData(current => ({ ...current, gardens: current.gardens.some(item => item.id === garden.id) ? current.gardens.map(item => item.id === garden.id ? garden : item) : [...current.gardens, garden], preferences: { ...current.preferences, primaryGardenId: garden.id } })), [])
  const createPlanting = useCallback((planting: Planting, initialActivity?: Activity) => setData(current => ({ ...current, plantings: [...current.plantings, planting], activities: initialActivity ? [...current.activities, initialActivity] : current.activities })), [])
  const addActivity = useCallback((activity: Activity) => setData(current => ({ ...current, activities: [...current.activities, activity], plantings: current.plantings.map(item => item.id === activity.plantingId ? { ...item, updatedAt: activity.updatedAt } : item) })), [])
  const updatePlanting = useCallback((plantingId: string, changes: Partial<Pick<Planting, 'status' | 'name'>>) => setData(current => ({ ...current, plantings: current.plantings.map(item => item.id === plantingId ? { ...item, ...changes, updatedAt: new Date().toISOString() } : item) })), [])
  const value = useMemo(() => ({ data, replaceData: setData, saveGarden, createPlanting, addActivity, updatePlanting }), [data, saveGarden, createPlanting, addActivity, updatePlanting])
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}
