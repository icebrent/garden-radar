import { describe, expect, it } from 'vitest'
import { cropProfileById } from '../data/crops'
import type { Activity, Planting } from '../models/types'
import { actionableTasks } from './tasks'

const planting: Planting = { id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '小番茄 #1', startedAt: '2026-03-01', startType: 'directSow', initialStage: 'sowing', status: 'active', growingMethod: 'container', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }
const activity = (type: Activity['type'], occurredAt: string): Activity => ({ id: `${type}-${occurredAt}`, plantingId: 'p1', type, occurredAt, createdAt: `${occurredAt}T00:00:00Z`, updatedAt: `${occurredAt}T00:00:00Z` })
const crop = cropProfileById('tomato-cherry')!

describe('actionableTasks', () => {
  it('derives a germination task immediately after sowing', () => {
    const tasks = actionableTasks({ planting, activities: [activity('sowed', '2026-03-01')], crop, today: '2026-03-02' })
    expect(tasks[0]).toMatchObject({ title: '检查是否已经发芽', status: 'upcoming', actionType: 'germinated', ruleId: 'tomato-cherry.germination-check', suggestedWindow: { start: '2026-03-07', end: '2026-03-13' } })
  })

  it('removes germination and derives transplant guidance from the actual germination date', () => {
    const tasks = actionableTasks({ planting, activities: [activity('sowed', '2026-03-01'), activity('germinated', '2026-03-08')], crop, today: '2026-04-07' })
    expect(tasks.some(task => task.id.endsWith('germination-check'))).toBe(false)
    expect(tasks.find(task => task.id.endsWith('transplant-check'))).toMatchObject({ title: '检查是否可以移栽', ruleId: 'tomato-cherry.transplant-check', suggestedWindow: { start: '2026-04-12', end: '2026-04-19' } })
  })

  it('removes transplant guidance and anchors establishment and fertilizing to the actual transplant date', () => {
    const tasks = actionableTasks({ planting, activities: [activity('sowed', '2026-03-01'), activity('germinated', '2026-03-08'), activity('transplanted', '2026-04-10')], crop, today: '2026-04-13' })
    expect(tasks.some(task => task.id.endsWith('transplant-check'))).toBe(false)
    expect(tasks.find(task => task.id.endsWith('establishment-check'))?.suggestedWindow).toEqual({ start: '2026-04-13', end: '2026-04-17' })
    expect(tasks.find(task => task.id.endsWith('first-fertilizing'))?.suggestedWindow).toEqual({ start: '2026-04-20', end: '2026-04-24' })
  })

  it('only treats fertilizing after the latest transplant as the first transplant follow-up', () => {
    const before = actionableTasks({ planting, activities: [activity('fertilized', '2026-04-01'), activity('transplanted', '2026-04-10')], crop, today: '2026-04-13' })
    expect(before.some(task => task.id.endsWith('first-fertilizing'))).toBe(true)
    const after = actionableTasks({ planting, activities: [activity('transplanted', '2026-04-10'), activity('fertilized', '2026-04-20')], crop, today: '2026-04-21' })
    expect(after.some(task => task.id.endsWith('first-fertilizing'))).toBe(false)
  })

  it('does not derive tasks for completed or archived plantings', () => {
    expect(actionableTasks({ planting: { ...planting, status: 'completed' }, activities: [], crop, today: '2026-03-07' })).toEqual([])
  })

  it('keeps a direct-sown carrot on germination and thinning without transplant or support', () => {
    const carrot = cropProfileById('carrot')!; const afterGermination = [activity('sowed', '2026-03-01'), activity('germinated', '2026-03-10')]
    const tasks = actionableTasks({ planting: { ...planting, cropId: carrot.id }, activities: afterGermination, crop: carrot, today: '2026-03-15' })
    expect(tasks.some(task => task.actionType === 'thinned')).toBe(true); expect(tasks.some(task => task.actionType === 'transplanted' || task.actionType === 'supported')).toBe(false)
  })

  it('anchors support for direct-sown climbing beans to actual germination', () => {
    const bean = cropProfileById('green-bean')!; const tasks = actionableTasks({ planting: { ...planting, cropId: bean.id }, activities: [activity('sowed', '2026-04-01'), activity('germinated', '2026-04-08')], crop: bean, today: '2026-04-22' })
    expect(tasks.find(task => task.actionType === 'supported')).toMatchObject({ ruleId: 'green-bean.support-check', suggestedWindow: { start: '2026-04-22', end: '2026-05-02' } })
    expect(tasks.some(task => task.actionType === 'transplanted')).toBe(false)
  })

  it.each([['komatsuna', false], ['tomato-cherry', true], ['basil', true]])('keeps representative lifecycle rules for %s', (id, transplant) => {
    const profile = cropProfileById(id)!; expect(Boolean(profile.taskRules.transplantCheck)).toBe(transplant)
  })
})
