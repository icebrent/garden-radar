import { createContext, useContext } from 'react'
import type { Activity, AppData, Garden, Planting, ToastKind, ToastMessage } from '../models/types'

export interface AppDataContextValue {
  data: AppData
  revision: number
  protection?: 'conflict' | 'read' | 'parse' | 'schema'
  damagedRaw: string | null
  replaceData: (data: AppData, mode: 'restore' | 'reset') => Promise<boolean>
  saveGarden: (garden: Garden) => Promise<boolean>
  createPlanting: (planting: Planting, initialActivity?: Activity) => Promise<boolean>
  addActivity: (activity: Activity) => Promise<boolean>
  updateActivity: (activityId: string, changes: Pick<Activity, 'occurredAt' | 'note'>) => Promise<boolean>
  deleteActivity: (activityId: string) => Promise<boolean>
  updatePlanting: (plantingId: string, changes: Partial<Pick<Planting, 'status' | 'name'>>) => Promise<boolean>
  toast?: ToastMessage
  showToast: (message: string, kind?: ToastKind) => void
  dismissToast: () => void
  undoToast: () => void
}

export const AppDataContext = createContext<AppDataContextValue | null>(null)

export function useAppData() { const value = useContext(AppDataContext); if (!value) throw new Error('useAppData must be used inside AppDataProvider'); return value }
