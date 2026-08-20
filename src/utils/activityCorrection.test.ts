import { describe, expect, it } from 'vitest'
import { cropProfileById } from '../data/crops'
import type { Activity, AppData, Planting } from '../models/types'
import { actionableTasks } from './tasks'
import { currentStage } from './cropStage'
import { isProtectedInitialActivity, removeActivityFact, restoreActivityFact, updateActivityFact } from './activityCorrection'

const planting: Planting = { id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '小番茄 #1', startedAt: '2026-08-20', startType: 'directSow', initialStage: 'sowing', status: 'active', growingMethod: 'container', createdAt: '2026-08-20T00:00:00Z', updatedAt: '2026-08-20T00:00:00Z' }
const make = (id: string, type: Activity['type'], occurredAt: string, extra: Partial<Activity> = {}): Activity => ({ id, plantingId: 'p1', type, occurredAt, createdAt: `${occurredAt}T00:00:00Z`, updatedAt: `${occurredAt}T00:00:00Z`, ...extra })
const appData = (activities: Activity[], item: Planting = planting): AppData => ({ schemaVersion: 2, gardens: [{ id: 'g1', name: 'Garden', environment: 'outdoor', exposure: 'fullSun', createdAt: '2026-08-01T00:00:00Z', updatedAt: '2026-08-01T00:00:00Z' }], plantings: [item], activities, preferences: { temperatureUnit: 'celsius', locale: 'zh-CN' } })
const crop = cropProfileById('tomato-cherry')!

describe('activity correction', () => {
  it('reanchors fertilizing tasks when a transplant date is corrected', () => {
    const transplanted = make('a2', 'transplanted', '2026-09-20', { note: '定植', metadata: { bed: 'south', count: 2 } })
    const before = actionableTasks({ planting, activities: [transplanted], crop, today: '2026-09-30' }).find(task => task.ruleId === 'tomato-cherry.first-fertilizing')
    const corrected = updateActivityFact(appData([transplanted]), transplanted.id, { occurredAt: '2026-09-28', note: '日期已核对' }, '2026-10-01T00:00:00Z')
    const after = actionableTasks({ planting, activities: corrected.activities, crop, today: '2026-09-30' }).find(task => task.ruleId === 'tomato-cherry.first-fertilizing')
    expect(before?.suggestedWindow).toEqual({ start: '2026-09-30', end: '2026-10-04' })
    expect(after?.suggestedWindow).toEqual({ start: '2026-10-08', end: '2026-10-12' })
    expect(corrected.activities[0]).toMatchObject({ id: 'a2', type: 'transplanted', occurredAt: '2026-09-28', note: '日期已核对', metadata: { bed: 'south', count: 2 } })
  })

  it('reintroduces germination guidance after the germinated fact is deleted', () => {
    const sowed = make('a0', 'sowed', '2026-08-20'); const germinated = make('a1', 'germinated', '2026-08-27')
    const result = removeActivityFact(appData([sowed, germinated]), germinated.id)
    expect(currentStage(planting, result.data.activities)).toBe('germination')
    expect(actionableTasks({ planting, activities: result.data.activities, crop, today: '2026-08-28' }).some(task => task.ruleId === 'tomato-cherry.germination-check')).toBe(true)
  })

  it('removes transplant follow-ups and restores transplant guidance after deletion', () => {
    const facts = [make('a0', 'sowed', '2026-08-20'), make('a1', 'germinated', '2026-08-27'), make('a2', 'transplanted', '2026-09-25')]
    const result = removeActivityFact(appData(facts), 'a2')
    const tasks = actionableTasks({ planting, activities: result.data.activities, crop, today: '2026-09-30' })
    expect(tasks.some(task => ['tomato-cherry.establishment-check', 'tomato-cherry.first-fertilizing', 'tomato-cherry.support-check'].includes(task.ruleId))).toBe(false)
    expect(tasks.some(task => task.ruleId === 'tomato-cherry.transplant-check')).toBe(true)
    expect(currentStage(planting, result.data.activities)).toBe('seedling')
  })

  it('undo restores the complete original activity and derivation', () => {
    const transplanted = make('a2', 'transplanted', '2026-09-25', { note: '原备注', metadata: { method: 'container', count: 3 } }); const original = appData([make('a1', 'germinated', '2026-08-27'), transplanted])
    const beforeTasks = actionableTasks({ planting, activities: original.activities, crop, today: '2026-09-28' })
    const removed = removeActivityFact(original, transplanted.id); const restored = restoreActivityFact(removed.data, removed.removed!)
    expect(restored.activities[1]).toEqual(transplanted)
    expect(actionableTasks({ planting, activities: restored.activities, crop, today: '2026-09-28' })).toEqual(beforeTasks)
  })

  it('protects the creation-time initial fact while allowing its date to be corrected', () => {
    const initial = make('a0', 'sowed', '2026-08-20', { createdAt: planting.createdAt, metadata: { origin: 'planting-start' } }); const data = appData([initial])
    expect(isProtectedInitialActivity(planting, initial)).toBe(true)
    expect(removeActivityFact(data, initial.id)).toMatchObject({ reason: 'protected' })
    const corrected = updateActivityFact(data, initial.id, { occurredAt: '2026-08-18', note: '实际播种日' }, '2026-08-21T00:00:00Z')
    expect(corrected.plantings[0].startedAt).toBe('2026-08-18')
    expect(corrected.activities[0]).toMatchObject({ id: 'a0', occurredAt: '2026-08-18', metadata: { origin: 'planting-start' } })
  })
})
