import type { CropKnowledgeSource } from '../../models/cropTypes'

export const cropKnowledgeSources: CropKnowledgeSource[] = [
  { id: 'isu-extension.seed-germination', title: 'Germination Requirements for Annuals and Vegetables', organization: 'Iowa State University Extension and Outreach', url: 'https://yardandgarden.extension.iastate.edu/how-to/germination-requirements-annuals-and-vegetables', region: 'general', notes: '用于规范化适温条件下的发芽天数与育苗周数。' },
  { id: 'uga-extension.seed-saving-organic-growers', title: 'Variety Selection and Seed Saving for Organic Growers', organization: 'University of Georgia Cooperative Extension', url: 'https://extension.uga.edu/publications/detail.html?number=B1486', region: 'general', notes: '用于规范化菠菜在适温条件下的 7–14 日发芽范围。' },
  { id: 'umn-extension.tomatoes-home-gardens', title: 'Growing tomatoes in home gardens', organization: 'University of Minnesota Extension', url: 'https://extension.umn.edu/vegetables/growing-tomatoes', region: 'general', notes: '支持番茄育苗、移栽条件、支撑和肥培判断背景。' },
  { id: 'umn-extension.radishes-home-gardens', title: 'Growing radishes in home gardens', organization: 'University of Minnesota Extension', url: 'https://extension.umn.edu/vegetables/growing-radishes', region: 'general', notes: '支持萝卜直播、出苗、间苗和冷凉作物背景。' },
  { id: 'umn-extension.spinach-home-gardens', title: 'Growing spinach and Swiss chard in home gardens', organization: 'University of Minnesota Extension', url: 'https://extension.umn.edu/vegetables/growing-spinach-and-swiss-chard', region: 'general', notes: '支持菠菜直播、间苗和冷凉条件背景。' },
  { id: 'umn-extension.broccoli-home-gardens', title: 'Growing broccoli in home gardens', organization: 'University of Minnesota Extension', url: 'https://extension.umn.edu/vegetables/growing-broccoli', region: 'general', notes: '支持西兰花发芽、真叶数量、育苗和间苗背景。' },
  { id: 'usu-extension.basil-garden', title: 'How to Grow Basil in Your Garden', organization: 'Utah State University Extension', url: 'https://extension.usu.edu/yardandgarden/research/basil-in-the-garden', region: 'general', notes: '支持罗勒的温暖环境、育苗和移栽背景。' },
  { id: 'takii.komatsuna-manual', title: 'タキイのコマツナ栽培マニュアル', organization: 'タキイ種苗株式会社', url: 'https://www.takii.co.jp/tsk/manual/komatsuna.html', region: 'JP', notes: '支持小松菜 3–5 日发芽、分阶段间苗及日本栽培背景。' },
  { id: 'umn-extension.planting-vegetable-garden', title: 'Planting the vegetable garden', organization: 'University of Minnesota Extension', url: 'https://extension.umn.edu/planting-and-growing-guides/planting-vegetable-garden', region: 'general', notes: '支持移栽冲击、定植后浇水与恢复观察的一般背景。' },
]

export const cropKnowledgeSourceById = (id: string) => cropKnowledgeSources.find(source => source.id === id)
