import { describe, expect, it } from 'vitest'
import { cropProfiles } from '.'
import { cropKnowledgeSources } from './sources'
import { actionableTasks } from '../../utils/tasks'
import type { Activity, Planting } from '../../models/types'

const rules = cropProfiles.flatMap(crop => Object.values(crop.taskRules).filter(rule => rule !== undefined))
const seasonRules = cropProfiles.flatMap(crop => crop.seasonalWindows)

describe('crop rule identity and provenance', () => {
  it('gives every task-producing rule a unique stable id', () => {
    const ids = [...rules, ...seasonRules].map(rule => rule.id)
    expect(ids.every(id => /^[a-z0-9-]+\.[a-z0-9-]+$/.test(id))).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('uses unique sources without dangling source references', () => {
    const sourceIds = cropKnowledgeSources.map(source => source.id); const known = new Set(sourceIds)
    expect(new Set(sourceIds).size).toBe(sourceIds.length)
    expect([...rules, ...seasonRules].every(rule => (rule.sourceIds?.length ?? 0) > 0)).toBe(true)
    expect([...rules, ...seasonRules].flatMap(rule => rule.sourceIds ?? []).every(id => known.has(id))).toBe(true)
  })

  it('limits applicability to the supported coarse values', () => {
    expect(cropProfiles.every(crop => ['general', 'JP'].includes(crop.applicability))).toBe(true)
    expect([...rules, ...seasonRules].every(rule => ['general', 'JP'].includes(rule.applicability))).toBe(true)
  })

  it('traces every derived task back to a declared crop rule', () => {
    const crop = cropProfiles[0]; const planting: Planting = { id: 'p1', cropId: crop.id, gardenId: 'g1', name: 'test', startedAt: '2026-03-01', startType: 'directSow', initialStage: 'sowing', status: 'active', growingMethod: 'container', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }; const activities: Activity[] = [{ id: 'a1', plantingId: 'p1', type: 'sowed', occurredAt: '2026-03-01', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }]
    const known = new Set(rules.map(rule => rule.id))
    expect(actionableTasks({ planting, activities, crop, today: '2026-03-02' }).every(task => known.has(task.ruleId))).toBe(true)
  })
})
