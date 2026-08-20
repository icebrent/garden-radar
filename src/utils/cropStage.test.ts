import { describe, expect, it } from 'vitest'
import type { Activity, Planting } from '../models/types'
import { cropProfileById } from '../data/crops'
import { currentStage } from './cropStage'

const planting: Planting = { id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '小番茄 #1', startedAt: '2026-03-01', startType: 'directSow', initialStage: 'sowing', status: 'active', growingMethod: 'container', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }
const make = (id: string, type: Activity['type'], occurredAt: string): Activity => ({ id, plantingId: 'p1', type, occurredAt, createdAt: `${occurredAt}T00:00:00Z`, updatedAt: `${occurredAt}T00:00:00Z` })

describe('currentStage', () => {
  it('derives stage from facts', () => expect(currentStage(planting, [make('a1', 'germinated', '2026-03-08')])).toBe('seedling'))
  it('is stable when historical activities are out of order', () => expect(currentStage(planting, [make('a2', 'transplanted', '2026-04-10'), make('a1', 'germinated', '2026-03-08'), make('a0', 'sowed', '2026-03-01')])).toBe('establishment'))
  it('uses the explicit planting status for completion', () => expect(currentStage({ ...planting, status: 'completed' }, [])).toBe('completed'))
  it('moves from establishment to vegetative growth after the crop window', () => expect(currentStage(planting, [make('a2', 'transplanted', '2026-04-10')], cropProfileById('tomato-cherry'), '2026-04-18')).toBe('vegetative'))
  it('supports flowering, fruiting and harvesting facts', () => expect(currentStage(planting, [make('a1', 'flowered', '2026-05-01'), make('a2', 'fruitSet', '2026-05-10'), make('a3', 'harvested', '2026-06-01')])).toBe('harvesting'))
})
