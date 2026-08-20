import type { Activity, AppData, Planting } from '../models/types'

export interface RemovedActivity { activity: Activity; index: number }

const initialTypeByStart = { directSow: 'sowed', transplant: 'transplanted' } as const

export function isProtectedInitialActivity(planting: Planting, activity: Activity): boolean {
  if (activity.plantingId !== planting.id) return false
  const expectedType = initialTypeByStart[planting.startType as keyof typeof initialTypeByStart]
  if (!expectedType || activity.type !== expectedType) return false
  if (activity.metadata?.origin === 'planting-start') return true
  return activity.occurredAt === planting.startedAt && activity.createdAt === planting.createdAt
}

export function updateActivityFact(data: AppData, activityId: string, changes: Pick<Activity, 'occurredAt' | 'note'>, updatedAt: string): AppData {
  const activity = data.activities.find(item => item.id === activityId)
  if (!activity) return data
  const planting = data.plantings.find(item => item.id === activity.plantingId)
  if (!planting) return data
  const initial = isProtectedInitialActivity(planting, activity)
  const nextActivity: Activity = { ...activity, occurredAt: changes.occurredAt, updatedAt, ...(changes.note ? { note: changes.note } : {}) }
  if (!changes.note) delete nextActivity.note
  return {
    ...data,
    activities: data.activities.map(item => item.id === activityId ? nextActivity : item),
    plantings: data.plantings.map(item => item.id === planting.id ? { ...item, ...(initial ? { startedAt: changes.occurredAt } : {}), updatedAt } : item),
  }
}

export function removeActivityFact(data: AppData, activityId: string): { data: AppData; removed?: RemovedActivity; reason?: 'protected' | 'missing' } {
  const index = data.activities.findIndex(item => item.id === activityId)
  if (index < 0) return { data, reason: 'missing' }
  const activity = data.activities[index]
  const planting = data.plantings.find(item => item.id === activity.plantingId)
  if (!planting) return { data, reason: 'missing' }
  if (isProtectedInitialActivity(planting, activity)) return { data, reason: 'protected' }
  return {
    data: {
      ...data,
      activities: data.activities.filter(item => item.id !== activityId),
      plantings: data.plantings.map(item => item.id === planting.id ? { ...item, updatedAt: new Date().toISOString() } : item),
    },
    removed: { activity, index },
  }
}

export function restoreActivityFact(data: AppData, removed: RemovedActivity): AppData {
  if (data.activities.some(item => item.id === removed.activity.id)) return data
  const activities = [...data.activities]
  activities.splice(Math.min(removed.index, activities.length), 0, removed.activity)
  return { ...data, activities, plantings: data.plantings.map(item => item.id === removed.activity.plantingId ? { ...item, updatedAt: new Date().toISOString() } : item) }
}
