import type { CropProfile } from '../../models/cropTypes'
import { fruitingCrops } from './profiles-fruiting'
import { herbCrops } from './profiles-herbs'
import { leafyCrops } from './profiles-leafy'
import { legumeCrops } from './profiles-legumes'
import { rootCrops } from './profiles-roots'

export const cropProfiles: CropProfile[] = [...leafyCrops, ...rootCrops, ...fruitingCrops, ...legumeCrops, ...herbCrops]
export const allCrops = cropProfiles
export const cropProfileById = (id: string) => cropProfiles.find(crop => crop.id === id)
export const cropById = cropProfileById
export { cropKnowledgeSourceById, cropKnowledgeSources } from './sources'
