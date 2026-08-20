import { createContext, useContext } from 'react'
import type { Activity, AppData, Garden, Planting, ToastKind, ToastMessage } from '../models/types'

export interface AppDataContextValue {
  data: AppData
  replaceData: (data: AppData) => void
  saveGarden: (garden: Garden) => void
  createPlanting: (planting: Planting, initialActivity?: Activity) => void
  addActivity: (activity: Activity) => void
  updateActivity: (activityId: string, changes: Pick<Activity, 'occurredAt' | 'note'>) => void
  deleteActivity: (activityId: string) => boolean
  updatePlanting: (plantingId: string, changes: Partial<Pick<Planting, 'status' | 'name'>>) => void
  toast?: ToastMessage
  showToast: (message: string, kind?: ToastKind) => void
  dismissToast: () => void
  undoToast: () => void
}

export const AppDataContext = createContext<AppDataContextValue | null>(null)

export function useAppData() { const value = useContext(AppDataContext); if (!value) throw new Error('useAppData must be used inside AppDataProvider'); return value }
