import type { Activity, Planting, PlantingStage } from '../models/types'
import type { CropProfile } from '../models/cropTypes'
import { addDays } from './date'

const stageForActivity: Partial<Record<Activity['type'], PlantingStage>> = {
  sowed: 'germination', germinated: 'seedling', transplanted: 'establishment', flowered: 'flowering', fruitSet: 'fruiting', harvested: 'harvesting',
}
const stageRank: Record<PlantingStage, number> = { sowing: 0, germination: 1, seedling: 2, establishment: 3, vegetative: 4, flowering: 5, fruiting: 6, harvesting: 7, completed: 8 }

export function currentStage(planting: Planting, activities: Activity[], crop?: CropProfile, today?: string): PlantingStage {
  if (planting.status !== 'active') return 'completed'
  const relevant = activities.filter(activity => activity.plantingId === planting.id)
  const stage = relevant.reduce((current, activity) => {
    const candidate = stageForActivity[activity.type]
    return candidate && stageRank[candidate] > stageRank[current] ? candidate : current
  }, planting.initialStage)
  if (stage === 'establishment' && crop && today) {
    const transplanted = relevant.filter(activity => activity.type === 'transplanted').sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0]
    const establishmentDays = crop.taskRules.establishmentCheck?.window ?? { min: 3, max: 7 }
    if (transplanted && today > addDays(transplanted.occurredAt, establishmentDays.max)) return 'vegetative'
  }
  return stage
}
