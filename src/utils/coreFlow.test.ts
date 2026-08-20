import { describe, expect, it } from 'vitest'
import { cropProfileById } from '../data/crops'
import type { Activity, Planting } from '../models/types'
import { currentStage } from './cropStage'
import { actionableTasks } from './tasks'

describe('core growing flow', () => {
  it('recomputes stage and next task as facts are appended', () => {
    const planting: Planting = { id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '小番茄 #1', startedAt: '2026-03-01', startType: 'directSow', initialStage: 'sowing', status: 'active', growingMethod: 'container', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }
    const activities: Activity[] = [{ id: 'a1', plantingId: 'p1', type: 'sowed', occurredAt: '2026-03-01', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }]
    const crop = cropProfileById(planting.cropId)!
    expect(actionableTasks({ planting, activities, crop, today: '2026-03-03' })[0]?.actionType).toBe('germinated')
    activities.push({ id: 'a2', plantingId: 'p1', type: 'germinated', occurredAt: '2026-03-08', createdAt: '2026-03-08T00:00:00Z', updatedAt: '2026-03-08T00:00:00Z' })
    expect(currentStage(planting, activities)).toBe('seedling')
    expect(actionableTasks({ planting, activities, crop, today: '2026-04-07' }).some(task => task.actionType === 'transplanted')).toBe(true)
    activities.push({ id: 'a3', plantingId: 'p1', type: 'transplanted', occurredAt: '2026-04-10', createdAt: '2026-04-10T00:00:00Z', updatedAt: '2026-04-10T00:00:00Z' })
    expect(currentStage(planting, activities)).toBe('establishment')
    const next = actionableTasks({ planting, activities, crop, today: '2026-04-13' })
    expect(next.some(task => task.actionType === 'transplanted')).toBe(false)
    expect(next.some(task => task.title === '检查缓苗情况')).toBe(true)
  })
})
