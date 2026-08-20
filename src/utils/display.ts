import type { ActivityType, GardenEnvironment, GardenExposure, GrowingMethod, PlantingStage, StartType } from '../models/types'

export const stageLabels: Record<PlantingStage, string> = { sowing: '播种', germination: '发芽期', seedling: '育苗期', establishment: '缓苗期', vegetative: '营养生长', flowering: '开花期', fruiting: '结果期', harvesting: '采收期', completed: '已结束' }
export const activityLabels: Record<ActivityType, string> = { sowed: '播种', germinated: '已发芽', thinned: '间苗', transplanted: '移栽', watered: '浇水', fertilized: '施肥', supported: '搭架', pruned: '修剪', flowered: '开花', fruitSet: '开始结果', harvested: '采收', custom: '其他记录' }
export const environmentLabels: Record<GardenEnvironment, string> = { balcony: '阳台', outdoor: '户外', greenhouse: '温室', indoor: '室内' }
export const exposureLabels: Record<GardenExposure, string> = { fullSun: '全日照', partialSun: '半日照', lowSun: '少日照' }
export const growingMethodLabels: Record<GrowingMethod, string> = { container: '花盆', inGround: '地栽' }
export const startTypeLabels: Record<StartType, string> = { directSow: '从播种开始', seedling: '已经育苗', transplant: '今天移栽', established: '已经种植一段时间' }
