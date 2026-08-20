import { cropKnowledgeSourceById } from '../data/crops'
import type { CropProfile, CropTaskRules } from '../models/cropTypes'

const ruleLabels: Record<keyof CropTaskRules, string> = { germinationCheck: '发芽检查', thinningCheck: '间苗检查', transplantCheck: '移栽检查', establishmentCheck: '缓苗检查', firstFertilizing: '第一次追肥', supportCheck: '搭架检查' }

export function cropGrowthRules(crop: CropProfile) {
  return (Object.entries(crop.taskRules) as [keyof CropTaskRules, CropTaskRules[keyof CropTaskRules]][]).flatMap(([key, rule]) => rule ? [{ key, label: ruleLabels[key], rule }] : [])
}

export function cropSources(crop: CropProfile) {
  const ids = new Set([...crop.seasonalWindows.flatMap(window => window.sourceIds ?? []), ...cropGrowthRules(crop).flatMap(item => item.rule.sourceIds ?? [])])
  return [...ids].flatMap(id => { const source = cropKnowledgeSourceById(id); return source ? [source] : [] })
}
