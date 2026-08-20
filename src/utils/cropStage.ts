import type { Activity, Planting, PlantingStage } from '../models/types'

const stageForActivity: Partial<Record<Activity['type'], PlantingStage>> = {
  sowed: 'sown', germinated: 'germinated', transplanted: 'transplanted', flowered: 'flowering', harvested: 'harvesting',
}
const stageRank: Record<PlantingStage, number> = { planned: 0, sown: 1, germinated: 2, seedling: 3, transplanted: 4, growing: 5, flowering: 6, harvesting: 7, finished: 8 }

export function currentStage(planting: Planting, activities: Activity[]): PlantingStage {
  return activities.filter(activity => activity.plantingId === planting.id).reduce((stage, activity) => {
    const candidate = stageForActivity[activity.type]
    return candidate && stageRank[candidate] > stageRank[stage] ? candidate : stage
  }, planting.stage)
}
