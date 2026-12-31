import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Activity, AppData, Garden, Planting, ToastKind, ToastMessage } from '../models/types'
import { commitData, loadDataWithStatus, matchesSnapshot, type WriteMode } from '../services/storage'
import { clearWeatherCache } from '../services/weatherCache'
import { removeActivityFact, restoreActivityFact, updateActivityFact } from '../utils/activityCorrection'
import { AppDataContext } from './useAppData'

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [base, setBase] = useState(() => loadDataWithStatus())
  const { data } = base
  const [blocked, setBlocked] = useState<'conflict' | 'read'>()
  const [revision, setRevision] = useState(0)
  const [toast, setToast] = useState<ToastMessage>()
  const showToast = useCallback((message: string, kind: ToastKind = 'success') => setToast({ id: crypto.randomUUID(), message, kind }), [])
  const protection = blocked ?? base.error

  useEffect(() => {
    if (base.error === 'read') return
    const check = () => {
      try {
        if (!matchesSnapshot(base.snapshot, localStorage)) setBlocked('conflict')
      } catch { setBlocked('read') }
    }
    window.addEventListener('storage', check)
    window.addEventListener('pageshow', check)
    check()
    return () => {
      window.removeEventListener('storage', check)
      window.removeEventListener('pageshow', check)
    }
  }, [base])

  async function persist(next: AppData, mode: WriteMode = 'edit') {
    if (blocked || base.error === 'read') {
      showToast('本页已暂停写入，请重新载入后再操作。', 'error')
      return false
    }
    const result = await commitData(base, next, mode)
    if (!result.ok) {
      const reason = result.reason
      if (reason === 'conflict' || reason === 'read') setBlocked(reason)
      if (reason === 'damaged') showToast('存档异常，请在设置中下载原始存档并恢复备份。', 'error')
      else if (reason !== 'write') showToast('无法确认存档状态，请重新载入。', 'error')
      else showToast(mode === 'restore' ? '浏览器无法写入恢复数据，当前数据未被替换。' : '无法写入本地存储，当前数据未被替换。', 'error')
      return false
    }
    setBase(result.next)
    if (mode !== 'edit') setRevision(value => value + 1)
    if (mode === 'reset') {
      const remaining = result.legacyCleanupFailed ? ['旧版存档'] : []
      try { clearWeatherCache() } catch { remaining.push('天气缓存') }
      if (remaining.length) showToast(`当前存档已清空，但未能清除${remaining.join('、')}，请重试。`, 'error')
      else showToast('所有菜园、种植与活动数据已清空。', 'info')
    }
    return true
  }

  function saveGarden(garden: Garden) {
    const gardens = data.gardens.some(item => item.id === garden.id)
      ? data.gardens.map(item => item.id === garden.id ? garden : item)
      : [...data.gardens, garden]
    return persist({ ...data, gardens, preferences: { ...data.preferences, primaryGardenId: garden.id } })
  }
  function createPlanting(planting: Planting, initialActivity?: Activity) {
    return persist({ ...data, plantings: [...data.plantings, planting], activities: initialActivity ? [...data.activities, initialActivity] : data.activities })
  }
  function addActivity(activity: Activity) {
    return persist({ ...data, activities: [...data.activities, activity], plantings: data.plantings.map(item => item.id === activity.plantingId ? { ...item, updatedAt: activity.updatedAt } : item) })
  }
  async function updateActivity(id: string, changes: Pick<Activity, 'occurredAt' | 'note'>) {
    const saved = await persist(updateActivityFact(data, id, changes, new Date().toISOString()))
    if (saved) showToast('活动记录已更新')
    return saved
  }
  async function deleteActivity(id: string) {
    const result = removeActivityFact(data, id)
    const removed = result.removed
    if (!removed) {
      showToast(result.reason === 'protected' ? '这是该种植的起始记录，不能直接删除。可以修改日期。' : '找不到这条活动记录。', 'error')
      return false
    }
    if (!await persist(result.data)) return false
    setToast({ id: crypto.randomUUID(), message: '活动记录已删除，阶段、下一步与 Radar 已重新计算。', kind: 'info', undo: latest => restoreActivityFact(latest, removed) })
    return true
  }
  function updatePlanting(id: string, changes: Partial<Pick<Planting, 'status' | 'name'>>) {
    return persist({ ...data, plantings: data.plantings.map(item => item.id === id ? { ...item, ...changes, updatedAt: new Date().toISOString() } : item) })
  }
  const dismissToast = useCallback(() => setToast(undefined), [])
  const undoToast = async () => {
    if (toast?.undo && await persist(toast.undo(data))) showToast('已撤销删除，原活动与推导结果已恢复。')
  }
  const value = {
    data, revision, protection, damagedRaw: base.error && base.error !== 'read' ? base.snapshot.raw : null,
    replaceData: persist, saveGarden, createPlanting, addActivity, updateActivity, deleteActivity,
    updatePlanting, toast, showToast, dismissToast, undoToast,
  }
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}
