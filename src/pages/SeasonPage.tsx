import { PageHeader } from '../components/Layout'
import { cropProfiles } from '../data/crops'

export function SeasonPage() { return <div className="page"><PageHeader eyebrow="SEASON" title="现在适合种什么" description="本 Milestone 暂不扩展季节推荐算法。" /><div className="foundation-card"><strong>{cropProfiles.length} 种作物规则用于验证核心种植闭环</strong><p>当前重点是让事实、阶段和下一步推导稳定；天气与更完整推荐将在后续阶段独立实现。</p></div></div> }
