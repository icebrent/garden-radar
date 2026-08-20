# Garden Radar

Garden Radar 是一个面向家庭种植的本地优先 Radar Series Web App。它以 `Garden → Planting → Activity → Base DerivedTask` 为核心模型，用独立天气证据生成 Weather Advice，并通过 Season Recommendation 回答“这个 Garden 现在是不是适合开始种某种作物”。

## 当前阶段

Milestone 4 Crop Knowledge Expansion 已实现：

- React、TypeScript strict、Vite、Lucide React 和 Vitest 工程骨架。
- 移动端 5 入口 Bottom Navigation 与桌面 rail；Garden Radar 使用独立的克制绿色 accent roles。
- Settings 中可设置一个主要 Garden，包括名称、环境、日照和默认种植方式；数据模型仍允许多个 Garden。
- 静态 Crop registry 已扩展到 27 种家庭园艺作物：叶菜 9、根菜 4、果菜 6、豆类 3、香草 5；Add 使用同一 registry，并以原生 select 按类别分组。
- 创建播种或移栽记录时会原子写入对应事实 Activity；育苗中和已有种植不会伪造历史事件。
- Plantings、Planting Detail、Activity History 与 Record Activity 已形成可用闭环。
- Activity Timeline 可进入记录详情，纠正日期与备注；类型保持只读，类型错误通过删除后重新记录纠正。
- 普通 Activity 删除前会明确提示对阶段、下一步和 Radar 的影响，删除后 Toast 可在 7 秒内 Undo，并完整恢复原事实（包括 id、日期、备注和 metadata）。
- 创建种植时原子产生的 `sowed` / `transplanted` 起始事实允许纠正日期但禁止删除；纠正时同步更新 Planting 起始日期，不会暗中创建替代事实。
- `currentStage()` 从起始状态、Activity、作物规则和完成状态推导当前阶段；不会持久化可变的当前阶段。
- `actionableTasks()` 运行时推导发芽、间苗、移栽、缓苗、第一次追肥和搭架检查；用户观察条件明确标为需要确认。
- task rule 可选择以 `germinated` 或 `transplanted` 事实为锚点，使直播蔓生豆类也能获得搭架检查，同时没有移栽/搭架 rule 的作物不会产生对应任务。
- 每条产生建议的 Crop rule 都有可读、唯一且不依赖 UI 文案或数组位置的 stable rule ID；每个 DerivedTask 通过 `ruleId` 追溯其基础规则。
- 作物知识来源作为独立静态 registry 随代码发布，rule 通过 `sourceIds` 引用政府/大学推广机构/可信农业组织资料；规则值是来源支持后在产品模型中的规范化表达，启发式会单独标注。
- `general` / `JP` applicability 只说明知识来源与规则的粗粒度适用背景，不代表实时天气本地化或硬编码地区日历。
- Radar 首页只显示真实 Planting 推导出的关注事项，并区分“没有种植”和“暂时没有事项”。
- `schemaVersion: 2`、完整 runtime validation、v1 → v2 migration、storage adapter、安全读取与导入解析。
- Settings 可按城市、地区或邮编搜索 Open-Meteo Geocoding 候选，并把用户选择的 `latitude`、`longitude` 和轻量 `locationLabel` 保存到 Garden；不使用浏览器定位权限，也不会覆盖自定义 Garden 名称。
- 独立 Weather service 对 Open-Meteo Forecast 响应进行 defensive parsing 和 normalization，页面与 domain logic 只依赖 `WeatherSnapshot`，不消费 provider 原始 JSON。
- Weather cache 使用独立的 `garden-radar:weather-cache:v1` namespace 和 45 分钟 TTL，不进入 `AppData`、导出、导入或 migration；有效缓存直接使用，过期缓存会在刷新失败时保留并明确标为 stale，无缓存失败则显示可重试 error。
- 独立 `WeatherProvider` 根据 primary Garden 经纬度管理 loading / fresh / stale / error、刷新和更新时间；请求使用 `AbortController` 与 request identity，Garden 切换后旧响应不能覆盖新地点。
- `weatherAdvice()` 是无网络、无 storage、无 React state 的纯函数。它把 active Planting、CropProfile、Garden、完整 Base DerivedTask 列表和 WeatherSnapshot 组合成独立 Weather Advice。
- 第一版集中实现高温、低温、明显降雨、持续少雨、强风五类 conservative heuristic，并保留 stable `weatherRuleId`、目标 `taskId` / base `ruleId` 和日期、数值、单位明确的 Weather Evidence。
- CropProfile 的 `minimumNightTemperatureC`、`coldTolerance` / `heatTolerance`，Garden environment 与 Planting growingMethod 会参与判断；室内不做室外雨风和温度强判断，温室温度仅作降级参考，花盆比地栽更容易收到水分检查提示。
- Radar 以“天气影响”和“基础种植建议”分层显示，Planting Detail 在基础下一步下展示相关天气提醒与证据；基础 DerivedTask 不会被删除，`ruleId` 和 `suggestedWindow` 不会被天气修改。
- 独立 `SeasonRecommendation` 领域模型保存四级可解释状态（推荐、可以考虑、再等等、当前不推荐）、建议开始方式、基础/天气/风险 Evidence 与参考收获天数；它只在运行时推导，不进入 `AppData`、localStorage、导入或导出。
- 纯函数 Season engine 使用 CropProfile `seasonalWindows`、Garden 日照/环境、当前日期与可选的 7 日 `WeatherSnapshot`；支持普通、边界、跨年、多窗口和 approaching window，并以稳定顺序输出每种作物唯一一张卡片。
- 每个 `seasonalWindow` 已补上 stable rule ID、现有可靠来源引用、applicability 与必要 evidence note。静态 CropProfile 结构变化不属于用户持久化 schema，因此 `schemaVersion` 保持 2。
- 四级规则树以 seasonal window 为基础：窗口内且无明显冲突才可推荐；临近窗口最多提升到可以考虑；短期坏天气可削弱窗口内推荐，但短期好天气不能推翻明显错误的季节。
- 温度 modifier 使用未来最多 7 天 `(daily min + daily max) / 2` 的近似日均温与 `sowingTemperatureC` 比较，并用 heat/cold tolerance 做小幅边界调整。该值不是土温、真实发芽温度或整个生长期预测。
- Garden exposure 会显式降级不匹配作物。户外/阳台可直接使用天气修正，温室只作弱参考，室内不会因室外预报机械降级。
- Weather loading、error、无地点或无 snapshot 时，Season 基础推荐立即可用；stale cache 可用但会标明过期并降低确定性，旧天气不会增强推荐。
- Season 卡片提供稳定 category filter、可访问的展开 Evidence 和“开始种植”。后者只预填 crop、建议 start method 与 primary Garden，所有字段仍可修改，用户确认前不会创建 Planting 或 Activity；取消会返回 Season。
- Season 卡片可进入二级 Crop Detail；返回后保留类别筛选、已展开证据与滚动位置，Crop Detail 的“开始种植”继续携带 Season 推荐方式与 primary Garden。
- Crop Detail 以基础属性、开始窗口、生长规则、收获参考和集中 provenance 回答“怎么种、为何提醒、依据什么”；缺失规则不会显示空占位，外部来源使用可访问的普通链接。
- CropProfile 数据按类别文件组织，由 `allCrops` / `cropById()` 统一提供给 Season、Add、Detail 和测试；静态校验覆盖 crop/rule/season/source identity、范围、月份与 dangling provenance。
- 代表性 lifecycle 覆盖包括：胡萝卜直播根菜、小松菜快速叶菜、小番茄育苗移栽、四季豆直播搭架、罗勒香草。全 registry 会在 1/4/8/11 月运行 Season smoke matrix，并经过 Weather Advice 无崩溃检查。

Weather 和 Season Recommendation 都不是 Activity，不会自动记录事实、创建 Planting、修改已有 Planting 或改变 DerivedTask。Season Radar 只判断“现在是否是合理的开始时机”，不预测整个生长期天气、确定收获日期、产量、病虫害、soil moisture、frost probability 或 growing degree days，也不提供伪精确评分。AI、Push / Web Push、浏览器 Geolocation、传感器数据、品种级数据库、用户 CropProfile 编辑器与在线农业知识 API 均未实现。

## 作物知识与限制

Crop knowledge 随 App bundle 静态发布，主要来源包括日本种苗企业的栽培技术手册、University / Cooperative Extension，以及 Royal Horticultural Society。`CropKnowledgeSource` 是独立 registry，CropProfile 只保存 stable `sourceIds`，不会复制来源正文；所有页面均不在运行时抓取第三方知识网站。

字段值是可靠来源支持后为产品模型做的保守规范化，并非原文逐字转录或绝对农艺要求。`sowingTemperatureC` 表示适合开始播种/育苗的粗粒度参考范围，不统一冒充 soil temperature、air temperature 或 germination optimum。`harvestDays` 可能来自播种到收获、移栽到收获或 days to maturity，因此只用于宽范围计划参考。固定的缓苗、第一次追肥与部分搭架时间窗会明确标为 `general heuristic`；实际判断必须结合品种、苗龄、容器、土壤、微气候和植株状态。

Weather 仍是独立 modifier，不能改变基础 Crop rule 或用户事实；用户现场观察始终优先。当前知识库覆盖家庭常见层级，不建立番茄/小番茄/加工番茄等品种 taxonomy，也不应视为专业农业处方。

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

`npm run build` 会先执行 TypeScript 严格检查。构建产物位于 `dist/`，可作为静态站点部署到 Vercel。用户业务数据保存在当前浏览器的 `localStorage`，当前 key 为 `garden-radar:data:v2`；读取时兼容并迁移 `garden-radar:data:v1`。Milestone 2 只为 Garden 增加向后兼容的 optional `locationLabel`，已有 v2 数据无需迁移，因此 schemaVersion 仍为 2。Weather cache 是可重新获取的短生命周期外部数据，不属于用户备份。项目不包含账号、数据库、后端、AI 或云同步。

## 架构

- `src/models/`：Garden Radar 独立领域类型，不复用 Item lifecycle。
- `src/data/crops/`：与 React 页面分离的作物知识规则、stable rule IDs 与来源 registry。
- `src/utils/`：日期、阶段、基础任务、Weather Advice 与 Season Recommendation 推导纯函数。
- `src/services/`：版本化用户数据存储，以及完全独立的天气、地理位置和 cache adapters。
- `src/hooks/`：彼此独立的 AppData Provider 与 Weather Provider。
- `src/components/` 与 `src/pages/`：Radar Series primitive、布局和页面。

该仓库保持独立实现，不创建 `@radar/ui`、monorepo 或共享领域 package。
