export const WEATHER_RULES = {
  heat: { id: 'weather.transplant.heat', thresholdsC: { low: 30, medium: 33, high: 35 }, avoidC: 37, horizonDays: 3, evidenceNote: 'general heuristic：按作物耐热性调整保守提醒阈值，不代表统一农业标准。' },
  cold: { id: 'weather.transplant.cold', horizonDays: 3, evidenceNote: '使用 CropProfile 自身的 minimumNightTemperatureC，不维护第二份作物阈值。' },
  rainFertilizing: { id: 'weather.fertilizing.heavy-rain', sumMm: 20, probabilityPercent: 70, probableSumMm: 10, horizonDays: 2, evidenceNote: 'general heuristic：用于提醒追肥流失风险。' },
  rainTransplant: { id: 'weather.transplant.heavy-rain', sumMm: 30, horizonDays: 3, evidenceNote: 'general heuristic：只对明显降雨提醒移栽条件。' },
  dry: { id: 'weather.general.dry-spell', containerDays: 3, inGroundDays: 4, maxTotalRainMm: 1, containerHeatC: 28, inGroundHeatC: 31, evidenceNote: 'general heuristic：仅提示检查介质水分，不推断真实土壤湿度。' },
  wind: { id: 'weather.general.strong-wind', gustKmh: 50, speedKmh: 35, horizonDays: 3, evidenceNote: 'general heuristic：用于户外固定与支撑检查。' },
} as const
