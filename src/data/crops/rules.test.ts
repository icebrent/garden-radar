import { describe, expect, it } from 'vitest'
import { cropProfileById, cropProfiles } from '.'
import { cropKnowledgeSources } from './sources'
import { actionableTasks } from '../../utils/tasks'
import type { Activity, Planting } from '../../models/types'
import { recommendCropStart } from '../../utils/seasonRecommendations'
import { weatherAdvice } from '../../utils/weatherAdvice'
import { cropGrowthRules, cropSources } from '../../utils/cropDetail'
import type { Garden } from '../../models/types'
import type { WeatherSnapshot } from '../../models/weather'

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
    expect(cropKnowledgeSources).toHaveLength(41)
    expect(new Set(sourceIds).size).toBe(sourceIds.length)
    expect([...rules, ...seasonRules].every(rule => (rule.sourceIds?.length ?? 0) > 0)).toBe(true)
    expect([...rules, ...seasonRules].flatMap(rule => rule.sourceIds ?? []).every(id => known.has(id))).toBe(true)
  })

  it('limits applicability to the supported coarse values', () => {
    expect(cropProfiles.every(crop => ['general', 'JP', 'CN'].includes(crop.applicability))).toBe(true)
    expect([...rules, ...seasonRules].every(rule => ['general', 'JP', 'CN'].includes(rule.applicability))).toBe(true)
    expect(['chinese-celery', 'napa-cabbage', 'stem-lettuce', 'red-tsai-tai', 'green-tsai-tai', 'white-tsai-tai', 'yellow-heart-tatsoi', 'choy-sum'].every(id => cropProfileById(id)?.applicability === 'CN')).toBe(true)
  })

  it('traces every derived task back to a declared crop rule', () => {
    const crop = cropProfiles[0]; const planting: Planting = { id: 'p1', cropId: crop.id, gardenId: 'g1', name: 'test', startedAt: '2026-03-01', startType: 'directSow', initialStage: 'sowing', status: 'active', growingMethod: 'container', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }; const activities: Activity[] = [{ id: 'a1', plantingId: 'p1', type: 'sowed', occurredAt: '2026-03-01', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }]
    const known = new Set(rules.map(rule => rule.id))
    expect(actionableTasks({ planting, activities, crop, today: '2026-03-02' }).every(task => known.has(task.ruleId))).toBe(true)
  })

  it('validates every profile, range, month and optional rule across the registry', () => {
    expect(cropProfiles).toHaveLength(37)
    expect(new Set(cropProfiles.map(crop => crop.id)).size).toBe(cropProfiles.length)
    for (const crop of cropProfiles) {
      expect(crop.displayName.trim()).not.toBe(''); expect(['leafy', 'root', 'fruiting', 'herb', 'legume']).toContain(crop.category)
      expect(crop.sowingTemperatureC.min).toBeLessThanOrEqual(crop.sowingTemperatureC.max)
      expect(crop.harvestDays.min).toBeGreaterThan(0); expect(crop.harvestDays.min).toBeLessThanOrEqual(crop.harvestDays.max)
      expect(crop.seasonalWindows.length).toBeGreaterThan(0)
      crop.seasonalWindows.forEach(window => { expect(window.startMonth).toBeGreaterThanOrEqual(1); expect(window.startMonth).toBeLessThanOrEqual(12); expect(window.endMonth).toBeGreaterThanOrEqual(1); expect(window.endMonth).toBeLessThanOrEqual(12) })
      Object.values(crop.taskRules).filter(Boolean).forEach(rule => { expect(rule!.window.min).toBeGreaterThanOrEqual(0); expect(rule!.window.min).toBeLessThanOrEqual(rule!.window.max); expect(rule!.anchor === undefined || ['germinated', 'transplanted'].includes(rule!.anchor)).toBe(true) })
    }
  })

  it('covers balanced household crop categories', () => {
    expect(Object.fromEntries(['leafy', 'root', 'fruiting', 'legume', 'herb'].map(category => [category, cropProfiles.filter(crop => crop.category === category).length]))).toEqual({ leafy: 18, root: 4, fruiting: 6, legume: 4, herb: 5 })
  })

  it('includes every requested crop under a stable distinct id', () => {
    expect(['chinese-celery', 'napa-cabbage', 'cauliflower', 'sugar-snap-pea', 'stem-lettuce', 'red-tsai-tai', 'green-tsai-tai', 'white-tsai-tai', 'yellow-heart-tatsoi', 'choy-sum'].map(id => cropProfileById(id)?.displayName)).toEqual(['中国芹菜', '大白菜', '花椰菜', '甜脆豌豆', '莴笋', '红菜薹', '青菜薹', '白菜薹', '黄心乌', '菜心'])
  })
})

const garden: Garden = { id: 'g1', name: '阳台', environment: 'balcony', exposure: 'fullSun', createdAt: '2026-01-01', updatedAt: '2026-01-01' }
const weather: WeatherSnapshot = { latitude: 35, longitude: 139, timezone: 'Asia/Tokyo', fetchedAt: '2026-04-01T00:00:00Z', daily: Array.from({ length: 7 }, (_, index) => ({ date: `2026-04-0${index + 1}`, temperatureMinC: 12, temperatureMaxC: 22, precipitationSumMm: 2, windGustMaxKmh: 15 })) }

describe('whole registry runtime coverage', () => {
  it('runs Season recommendations for every crop across four representative months', () => {
    for (const month of [1, 4, 8, 11]) for (const crop of cropProfiles) {
      const result = recommendCropStart({ crop, garden, today: `2026-${String(month).padStart(2, '0')}-15` })
      expect(['recommended', 'consider', 'wait', 'notRecommended']).toContain(result.level); expect(result.baseReasons.length).toBeGreaterThan(0); expect(['directSow', 'seedling', 'either']).toContain(result.startMethod)
    }
  })

  it('runs task and Weather Advice derivation for every crop with missing optional rules', () => {
    for (const crop of cropProfiles) {
      const planting: Planting = { id: `p-${crop.id}`, cropId: crop.id, gardenId: garden.id, name: crop.displayName, startedAt: '2026-03-01', startType: 'directSow', initialStage: 'sowing', status: 'active', growingMethod: 'container', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }
      const activities: Activity[] = [{ id: `a-${crop.id}`, plantingId: planting.id, type: 'sowed', occurredAt: '2026-03-01', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }]
      const tasks = actionableTasks({ planting, activities, crop, today: '2026-03-05' })
      expect(() => weatherAdvice({ planting, crop, garden, tasks, weather, today: '2026-04-01' })).not.toThrow()
    }
  })

  it('resolves Crop Detail rules and sources without exposing missing references', () => {
    for (const crop of cropProfiles) { expect(cropGrowthRules(crop).length).toBeGreaterThan(0); expect(cropSources(crop).length).toBeGreaterThan(0) }
    expect(cropProfileById('missing')).toBeUndefined()
  })
})
