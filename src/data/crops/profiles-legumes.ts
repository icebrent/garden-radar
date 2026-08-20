import { defineCrop } from './helpers'

export const legumeCrops = [
  defineCrop({ id: 'green-bean', displayName: '四季豆', category: 'legume', sourceId: 'takii.bean', applicability: 'JP', temperature: { min: 23, max: 25 }, tasks: { germination: { min: 5, max: 10 }, thinning: { min: 7, max: 14 }, support: { min: 14, max: 24, anchor: 'germinated' } }, watering: 'moderate', harvest: { min: 50, max: 70 }, sunlight: 'fullSun', cold: 'low', heat: 'medium', seasons: [['spring', 4, 5, 'directSow'], ['summer', 8, 9, 'directSow']], notes: '搭架规则按常见蔓生型规范化；矮生品种可忽略并记录已处理。' }),
  defineCrop({ id: 'pea', displayName: '豌豆', category: 'legume', sourceId: 'takii.pea', applicability: 'JP', temperature: { min: 18, max: 20 }, tasks: { germination: { min: 5, max: 10 }, thinning: { min: 7, max: 14 }, support: { min: 18, max: 30, anchor: 'germinated' } }, watering: 'moderate', harvest: { min: 110, max: 160 }, sunlight: 'fullSun', cold: 'high', heat: 'low', seasons: [['autumn', 10, 11, 'directSow']] }),
  defineCrop({ id: 'edamame', displayName: '毛豆', category: 'legume', sourceId: 'takii.edamame', applicability: 'JP', temperature: { min: 25, max: 30 }, tasks: { germination: { min: 5, max: 10 }, thinning: { min: 7, max: 14 } }, watering: 'moderate', harvest: { min: 75, max: 110 }, sunlight: 'fullSun', cold: 'low', heat: 'medium', seasons: [['spring', 4, 6, 'directSow']] }),
]
