import { PageHeader } from '../components/Layout'
import { EmptyState } from '../components/ui'
import { cropProfiles } from '../data/crops'
import { useAppData } from '../hooks/useAppData'

export function PlantingsPage() { const { data } = useAppData(); return <div className="page"><PageHeader eyebrow="PLANTINGS" title="种植" description="每条记录代表一批具体种植，而不是抽象的作物。" /><EmptyState title={data.plantings.length ? `已有 ${data.plantings.length} 批种植` : '还没有种植记录'} description="新增流程将在下一阶段接入完整表单。" /></div> }
export function AddPlantingPage() { return <div className="page page--form"><PageHeader eyebrow="ADD PLANTING" title="新增种植" description="这里将使用独立页面承载 Crop、开始方式、日期、Garden 与种植方式。" /><div className="foundation-card"><h2>表单边界已经预留</h2><p>第一阶段先确保领域模型、存储和推导引擎稳定；不会用临时 Dialog 代替复杂创建流程。</p></div></div> }
export function SeasonPage() { return <div className="page"><PageHeader eyebrow="SEASON" title="现在适合种什么" description="推荐将结合地点、日期、天气和 CropProfile，而不是成为植物百科首页。" /><div className="foundation-card"><strong>{cropProfiles.length} 种首批作物规则已进入独立数据层</strong><p>下一阶段会先完善规则和推荐纯函数，再接入页面。</p></div></div> }
export function SettingsPage() { const { data } = useAppData(); return <div className="page"><PageHeader eyebrow="SETTINGS" title="设置" description="Garden、地理位置、天气与本地数据备份。" /><div className="foundation-card"><strong>{data.gardens.length ? `${data.gardens.length} 个 Garden` : '尚未设置主要 Garden'}</strong><p>位置信息只用于本地规则和天气请求，不需要账号或后端。</p></div></div> }
