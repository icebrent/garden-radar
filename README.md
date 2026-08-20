# Garden Radar

Garden Radar 是一个面向家庭种植的本地优先 Radar Series Web App。它以 `Garden → Planting → Activity → derived Task` 为核心模型，根据用户已经记录的种植事实、独立 CropProfile 规则和后续接入的天气信息，回答“现在有什么值得关注、下一步应该做什么”。

## 当前阶段

Milestone 1.5 Reliability & Rule Foundation 已实现：

- React、TypeScript strict、Vite、Lucide React 和 Vitest 工程骨架。
- 移动端 5 入口 Bottom Navigation 与桌面 rail；Garden Radar 使用独立的克制绿色 accent roles。
- Settings 中可设置一个主要 Garden，包括名称、环境、日照和默认种植方式；数据模型仍允许多个 Garden。
- Add 可从 6 种 CropProfile 选择作物，记录开始方式、日期、Garden、种植方式和名称。
- 创建播种或移栽记录时会原子写入对应事实 Activity；育苗中和已有种植不会伪造历史事件。
- Plantings、Planting Detail、Activity History 与 Record Activity 已形成可用闭环。
- Activity Timeline 可进入记录详情，纠正日期与备注；类型保持只读，类型错误通过删除后重新记录纠正。
- 普通 Activity 删除前会明确提示对阶段、下一步和 Radar 的影响，删除后 Toast 可在 7 秒内 Undo，并完整恢复原事实（包括 id、日期、备注和 metadata）。
- 创建种植时原子产生的 `sowed` / `transplanted` 起始事实允许纠正日期但禁止删除；纠正时同步更新 Planting 起始日期，不会暗中创建替代事实。
- `currentStage()` 从起始状态、Activity、作物规则和完成状态推导当前阶段；不会持久化可变的当前阶段。
- `actionableTasks()` 运行时推导发芽、间苗、移栽、缓苗、第一次追肥和搭架检查；用户观察条件明确标为需要确认。
- 每条产生建议的 Crop rule 都有可读、唯一且不依赖 UI 文案或数组位置的 stable rule ID；每个 DerivedTask 通过 `ruleId` 追溯其基础规则。
- 作物知识来源作为独立静态 registry 随代码发布，rule 通过 `sourceIds` 引用政府/大学推广机构/可信农业组织资料；规则值是来源支持后在产品模型中的规范化表达，启发式会单独标注。
- `general` / `JP` applicability 只说明知识来源与规则的粗粒度适用背景，不代表实时天气本地化或硬编码地区日历。
- Radar 首页只显示真实 Planting 推导出的关注事项，并区分“没有种植”和“暂时没有事项”。
- `schemaVersion: 2`、完整 runtime validation、v1 → v2 migration、storage adapter、安全读取与导入解析。

Weather service、Weather Advice、Open-Meteo、Season 推荐扩展、AI、Push、Geolocation 权限、导入确认 UI 与大规模 CropProfile 扩充仍未实现。

## 本地运行

```bash
npm install
npm run dev
```

验证：

```bash
npm run typecheck
npm test
npm run build
```

`npm run build` 会先执行 TypeScript 严格检查。构建产物位于 `dist/`，可作为静态站点部署到 Vercel。用户业务数据保存在当前浏览器的 `localStorage`，当前 key 为 `garden-radar:data:v2`；读取时兼容并迁移 `garden-radar:data:v1`。Milestone 1.5 没有改变 AppData 或 Activity 数据契约，静态规则与来源不会复制进用户数据，因此 schemaVersion 仍为 2。项目不包含账号、数据库、后端、Weather、AI 或云同步。

## 架构

- `src/models/`：Garden Radar 独立领域类型，不复用 Item lifecycle。
- `src/data/crops/`：与 React 页面分离的作物知识规则、stable rule IDs 与来源 registry。
- `src/utils/`：日期、阶段与任务推导纯函数。
- `src/services/`：版本化本地存储；天气和地理位置服务将在此接入。
- `src/hooks/`：应用数据 Provider。
- `src/components/` 与 `src/pages/`：Radar Series primitive、布局和页面。

该仓库保持独立实现，不创建 `@radar/ui`、monorepo 或共享领域 package。
