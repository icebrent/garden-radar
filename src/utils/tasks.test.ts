import { describe, expect, it } from 'vitest'
import { cropProfileById } from '../data/crops'
import type { Planting } from '../models/types'
import { actionableTasks } from './tasks'

const planting: Planting = { id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '2026 春 · 小番茄', startedAt: '2026-03-01', startType: 'directSow', stage: 'sown', growingMethod: 'container', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }

describe('actionableTasks', () => {
  it('derives a germination check from planting facts and crop rules', () => {
    const tasks = actionableTasks({ planting, activities: [], crop: cropProfileById('tomato-cherry')!, today: '2026-03-07' })
    expect(tasks[0]).toMatchObject({ title: '检查出苗情况', severity: 'attention', actionType: 'germinated' })
  })

  it('marks the germination check as warning after the suggested window', () => {
    const tasks = actionableTasks({ planting, activities: [], crop: cropProfileById('tomato-cherry')!, today: '2026-03-12' })
    expect(tasks[0]?.severity).toBe('warning')
  })

  it('recalculates after germination activity and exposes an upcoming transplant window', () => {
    const tasks = actionableTasks({ planting, activities: [{ id: 'a1', plantingId: 'p1', type: 'germinated', occurredAt: '2026-03-07', createdAt: '2026-03-07T00:00:00Z', updatedAt: '2026-03-07T00:00:00Z' }], crop: cropProfileById('tomato-cherry')!, today: '2026-03-29' })
    expect(tasks[0]).toMatchObject({ reason: 'upcoming', title: '即将进入移栽检查窗口' })
  })
})
