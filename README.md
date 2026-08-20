# Garden Radar

Garden Radar 是一个面向家庭种植的本地优先 Radar Series Web App。它以 `Garden → Planting → Activity → derived Task` 为核心模型，根据用户已经记录的种植事实、独立 CropProfile 规则和后续接入的天气信息，回答“现在有什么值得关注、下一步应该做什么”。

## 当前阶段

第一阶段已经建立：

- React、TypeScript strict、Vite、Lucide React 和 Vitest 工程骨架。
- 移动端 5 入口 Bottom Navigation 与桌面 rail；Garden Radar 使用独立的克制绿色 accent roles。
- `Garden`、`Planting`、`Activity`、`CropProfile` 和 `DerivedTask` 领域边界。
- 6 种首批 CropProfile，用于验证数据结构；MVP 将扩充至约 20–30 种。
- `actionableTasks()` 纯函数，当前覆盖出苗检查与移栽检查窗口。
- `schemaVersion: 1`、runtime validation、storage adapter、安全读取与导入解析基础。

Weather service、完整 Add Planting、Planting Detail、Activity 编辑、Season 推荐、导入确认 UI 与完整 CropProfile 将在后续阶段逐层实现。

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

`npm run build` 会先执行 TypeScript 严格检查。构建产物位于 `dist/`，可作为静态站点部署到 Vercel。用户业务数据保存在当前浏览器的 `localStorage`，当前 key 为 `garden-radar:data:v1`；项目不包含账号、数据库、后端、AI 或云同步。

## 架构

- `src/models/`：Garden Radar 独立领域类型，不复用 Item lifecycle。
- `src/data/crops/`：与 React 页面分离的作物知识数据。
- `src/utils/`：日期、阶段与任务推导纯函数。
- `src/services/`：版本化本地存储；天气和地理位置服务将在此接入。
- `src/hooks/`：应用数据 Provider。
- `src/components/` 与 `src/pages/`：Radar Series primitive、布局和页面。

该仓库保持独立实现，不创建 `@radar/ui`、monorepo 或共享领域 package。
