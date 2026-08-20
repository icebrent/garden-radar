import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Activity, AppData, Garden, Planting, ToastKind, ToastMessage } from '../models/types'
import { loadData, saveData } from '../services/storage'
import { removeActivityFact, restoreActivityFact, updateActivityFact } from '../utils/activityCorrection'
import { AppDataContext } from './useAppData'

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const [toast, setToast] = useState<ToastMessage>()
  const firstRender = useRef(true)
  useEffect(() => { if (firstRender.current) { firstRender.current = false; return }; saveData(data) }, [data])
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(undefined), toast.undo ? 7000 : 5000); return () => window.clearTimeout(timer) }, [toast])
  const showToast = useCallback((message: string, kind: ToastKind = 'success') => setToast({ id: crypto.randomUUID(), message, kind }), [])
  const saveGarden = useCallback((garden: Garden) => setData(current => ({ ...current, gardens: current.gardens.some(item => item.id === garden.id) ? current.gardens.map(item => item.id === garden.id ? garden : item) : [...current.gardens, garden], preferences: { ...current.preferences, primaryGardenId: garden.id } })), [])
  const createPlanting = useCallback((planting: Planting, initialActivity?: Activity) => setData(current => ({ ...current, plantings: [...current.plantings, planting], activities: initialActivity ? [...current.activities, initialActivity] : current.activities })), [])
  const addActivity = useCallback((activity: Activity) => setData(current => ({ ...current, activities: [...current.activities, activity], plantings: current.plantings.map(item => item.id === activity.plantingId ? { ...item, updatedAt: activity.updatedAt } : item) })), [])
  const updateActivity = useCallback((activityId: string, changes: Pick<Activity, 'occurredAt' | 'note'>) => { setData(current => updateActivityFact(current, activityId, changes, new Date().toISOString())); showToast('活动记录已更新') }, [showToast])
  const deleteActivity = useCallback((activityId: string) => {
    const result = removeActivityFact(data, activityId)
    if (!result.removed) { showToast(result.reason === 'protected' ? '这是该种植的起始记录，不能直接删除。可以修改日期。' : '找不到这条活动记录。', 'error'); return false }
    setData(result.data); setToast({ id: crypto.randomUUID(), message: '活动记录已删除，阶段、下一步与 Radar 已重新计算。', kind: 'info', undo: () => setData(latest => restoreActivityFact(latest, result.removed!)) }); return true
  }, [data, showToast])
  const updatePlanting = useCallback((plantingId: string, changes: Partial<Pick<Planting, 'status' | 'name'>>) => setData(current => ({ ...current, plantings: current.plantings.map(item => item.id === plantingId ? { ...item, ...changes, updatedAt: new Date().toISOString() } : item) })), [])
  const dismissToast = useCallback(() => setToast(undefined), [])
  const undoToast = useCallback(() => { const undo = toast?.undo; if (!undo) return; undo(); showToast('已撤销删除，原活动与推导结果已恢复。') }, [toast, showToast])
  const value = useMemo(() => ({ data, replaceData: setData, saveGarden, createPlanting, addActivity, updateActivity, deleteActivity, updatePlanting, toast, showToast, dismissToast, undoToast }), [data, saveGarden, createPlanting, addActivity, updateActivity, deleteActivity, updatePlanting, toast, showToast, dismissToast, undoToast])
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}
