import type { CropProfile } from '../../models/cropTypes'

const germinationSource = 'isu-extension.seed-germination'
const establishmentSource = 'umn-extension.planting-vegetable-garden'

export const cropProfiles: CropProfile[] = [
  { id: 'tomato-cherry', displayName: '小番茄', category: 'fruiting', applicability: 'general', sowingTemperatureC: { min: 20, max: 30 }, taskRules: {
    germinationCheck: { id: 'tomato-cherry.germination-check', window: { min: 6, max: 12 }, sourceIds: [germinationSource, 'umn-extension.tomatoes-home-gardens'], applicability: 'general', evidenceNote: '按大学推广资料的适温出苗范围规范化。' },
    thinningCheck: { id: 'tomato-cherry.thinning-check', window: { min: 7, max: 14 }, sourceIds: ['umn-extension.tomatoes-home-gardens'], applicability: 'general', evidenceNote: '来源以真叶出现为观察条件；时间窗是产品层的一般启发式。' },
    transplantCheck: { id: 'tomato-cherry.transplant-check', window: { min: 35, max: 42 }, conditions: { trueLeafRange: { min: 4, max: 6 }, minimumNightTemperatureC: 15 }, sourceIds: [germinationSource, 'umn-extension.tomatoes-home-gardens'], applicability: 'general', evidenceNote: '5–6 周育苗期来自推广资料；真叶和夜温仍要求用户现场确认。' },
    establishmentCheck: { id: 'tomato-cherry.establishment-check', window: { min: 3, max: 7 }, sourceIds: [establishmentSource], applicability: 'general', evidenceNote: '以一周内观察移栽恢复作为一般启发式。' },
    firstFertilizing: { id: 'tomato-cherry.first-fertilizing', window: { min: 10, max: 14 }, sourceIds: ['umn-extension.tomatoes-home-gardens'], applicability: 'general', evidenceNote: '固定天数是产品层启发式；是否追肥必须结合恢复、长势和土壤肥力确认。' },
    supportCheck: { id: 'tomato-cherry.support-check', window: { min: 0, max: 7 }, sourceIds: ['umn-extension.tomatoes-home-gardens'], applicability: 'general', evidenceNote: '来源建议定植时安装支撑，App 扩展为定植后一周内检查。' },
  }, fertilizingIntervalDays: { min: 14, max: 21 }, wateringTendency: 'moderate', harvestDays: { min: 90, max: 120 }, sunlightRequirement: 'fullSun', coldTolerance: 'low', heatTolerance: 'medium', seasonalWindows: [{ id: 'tomato-cherry.season-spring', startMonth: 2, endMonth: 4, startMethod: 'seedling', sourceIds: ['umn-extension.tomatoes-home-gardens'], applicability: 'general', evidenceNote: '月份是适用于家庭园艺的粗粒度开始窗口，短期天气仅作修正。' }], notes: '规则值是对来源信息的产品化规范，不是网页原文复制。' },
  { id: 'radish', displayName: '萝卜', category: 'root', applicability: 'general', sowingTemperatureC: { min: 15, max: 25 }, taskRules: {
    germinationCheck: { id: 'radish.germination-check', window: { min: 3, max: 4 }, sourceIds: [germinationSource, 'umn-extension.radishes-home-gardens'], applicability: 'general' },
    thinningCheck: { id: 'radish.thinning-check', window: { min: 5, max: 10 }, sourceIds: ['umn-extension.radishes-home-gardens'], applicability: 'general', evidenceNote: '来源以幼株可食大小为判断；时间窗是需现场确认的启发式。' },
  }, fertilizingIntervalDays: { min: 20, max: 30 }, wateringTendency: 'moderate', harvestDays: { min: 45, max: 70 }, sunlightRequirement: 'fullSun', coldTolerance: 'high', heatTolerance: 'low', seasonalWindows: [{ id: 'radish.season-spring', startMonth: 3, endMonth: 4, startMethod: 'directSow', sourceIds: ['umn-extension.radishes-home-gardens'], applicability: 'general' }, { id: 'radish.season-autumn', startMonth: 9, endMonth: 10, startMethod: 'directSow', sourceIds: ['umn-extension.radishes-home-gardens'], applicability: 'general' }] },
  { id: 'spinach', displayName: '菠菜', category: 'leafy', applicability: 'general', sowingTemperatureC: { min: 10, max: 20 }, taskRules: {
    germinationCheck: { id: 'spinach.germination-check', window: { min: 7, max: 14 }, sourceIds: ['uga-extension.seed-saving-organic-growers', 'umn-extension.spinach-home-gardens'], applicability: 'general' },
    thinningCheck: { id: 'spinach.thinning-check', window: { min: 7, max: 14 }, sourceIds: ['umn-extension.spinach-home-gardens'], applicability: 'general', evidenceNote: '来源以株距与拥挤程度为判断；时间窗是产品层启发式。' },
  }, wateringTendency: 'moderate', harvestDays: { min: 35, max: 55 }, sunlightRequirement: 'partialSun', coldTolerance: 'high', heatTolerance: 'low', seasonalWindows: [{ id: 'spinach.season-spring', startMonth: 3, endMonth: 4, startMethod: 'directSow', sourceIds: ['umn-extension.spinach-home-gardens'], applicability: 'general' }, { id: 'spinach.season-autumn', startMonth: 9, endMonth: 11, startMethod: 'directSow', sourceIds: ['umn-extension.spinach-home-gardens'], applicability: 'general' }] },
  { id: 'komatsuna', displayName: '小松菜', category: 'leafy', applicability: 'JP', sowingTemperatureC: { min: 15, max: 25 }, taskRules: {
    germinationCheck: { id: 'komatsuna.germination-check', window: { min: 3, max: 5 }, sourceIds: ['takii.komatsuna-manual'], applicability: 'JP' },
    thinningCheck: { id: 'komatsuna.thinning-check', window: { min: 5, max: 15 }, sourceIds: ['takii.komatsuna-manual'], applicability: 'JP', evidenceNote: '覆盖子叶展开到本叶 2–3 枚的分阶段间苗背景。' },
  }, wateringTendency: 'moderate', harvestDays: { min: 25, max: 40 }, sunlightRequirement: 'partialSun', coldTolerance: 'high', heatTolerance: 'medium', seasonalWindows: [{ id: 'komatsuna.season-spring', startMonth: 3, endMonth: 5, startMethod: 'directSow', sourceIds: ['takii.komatsuna-manual'], applicability: 'JP' }, { id: 'komatsuna.season-autumn', startMonth: 8, endMonth: 11, startMethod: 'directSow', sourceIds: ['takii.komatsuna-manual'], applicability: 'JP' }] },
  { id: 'broccoli', displayName: '西兰花', category: 'leafy', applicability: 'general', sowingTemperatureC: { min: 15, max: 25 }, taskRules: {
    germinationCheck: { id: 'broccoli.germination-check', window: { min: 4, max: 7 }, sourceIds: [germinationSource, 'umn-extension.broccoli-home-gardens'], applicability: 'general' },
    thinningCheck: { id: 'broccoli.thinning-check', window: { min: 7, max: 14 }, sourceIds: ['umn-extension.broccoli-home-gardens'], applicability: 'general', evidenceNote: '时间窗为产品层启发式，实际以出苗和拥挤程度确认。' },
    transplantCheck: { id: 'broccoli.transplant-check', window: { min: 28, max: 35 }, conditions: { trueLeafRange: { min: 4, max: 5 }, minimumNightTemperatureC: 8 }, sourceIds: [germinationSource, 'umn-extension.broccoli-home-gardens'], applicability: 'general', evidenceNote: '四周育苗加约一周炼苗，并以 4–5 片真叶确认。' },
    establishmentCheck: { id: 'broccoli.establishment-check', window: { min: 3, max: 7 }, sourceIds: [establishmentSource], applicability: 'general', evidenceNote: '以一周内观察移栽恢复作为一般启发式。' },
    firstFertilizing: { id: 'broccoli.first-fertilizing', window: { min: 10, max: 16 }, sourceIds: ['umn-extension.broccoli-home-gardens'], applicability: 'general', evidenceNote: '固定天数为产品层启发式；实际追肥需结合定植恢复和长势确认。' },
  }, fertilizingIntervalDays: { min: 18, max: 25 }, wateringTendency: 'moderate', harvestDays: { min: 90, max: 120 }, sunlightRequirement: 'fullSun', coldTolerance: 'high', heatTolerance: 'low', seasonalWindows: [{ id: 'broccoli.season-summer', startMonth: 7, endMonth: 8, startMethod: 'seedling', sourceIds: ['umn-extension.broccoli-home-gardens'], applicability: 'general' }] },
  { id: 'basil', displayName: '罗勒', category: 'herb', applicability: 'general', sowingTemperatureC: { min: 20, max: 28 }, taskRules: {
    germinationCheck: { id: 'basil.germination-check', window: { min: 10, max: 14 }, sourceIds: [germinationSource, 'usu-extension.basil-garden'], applicability: 'general' },
    thinningCheck: { id: 'basil.thinning-check', window: { min: 7, max: 14 }, sourceIds: ['usu-extension.basil-garden'], applicability: 'general', evidenceNote: '时间窗为产品层启发式，实际以幼苗拥挤程度确认。' },
    transplantCheck: { id: 'basil.transplant-check', window: { min: 35, max: 42 }, conditions: { minimumNightTemperatureC: 15 }, sourceIds: [germinationSource, 'usu-extension.basil-garden'], applicability: 'general', evidenceNote: '5–6 周育苗期来自推广资料，夜温阈值是保守的温暖作物判断。' },
    establishmentCheck: { id: 'basil.establishment-check', window: { min: 3, max: 7 }, sourceIds: [establishmentSource], applicability: 'general', evidenceNote: '以一周内观察移栽恢复作为一般启发式。' },
  }, wateringTendency: 'moderate', harvestDays: { min: 45, max: 70 }, sunlightRequirement: 'fullSun', coldTolerance: 'low', heatTolerance: 'high', seasonalWindows: [{ id: 'basil.season-spring', startMonth: 4, endMonth: 6, startMethod: 'either', sourceIds: ['usu-extension.basil-garden'], applicability: 'general' }] },
]

export const cropProfileById = (id: string) => cropProfiles.find(crop => crop.id === id)
