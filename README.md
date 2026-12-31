# Garden Radar

[打开 Garden Radar](https://garden-radar-app.vercel.app/)

Garden Radar 是一款本地优先的家庭园艺应用。记录种植和养护活动后，你可以查看接下来要做的事，也可以按月份和种植环境挑选当季作物。应用支持离线使用，无需注册。

## 安装与运行

使用 Node.js 24 和 npm 11，在仓库根目录执行以下命令。

```bash
npm ci
npm run dev
```

打开终端显示的本地地址，先创建花园（Garden），再添加种植记录（Planting）。记录浇水等养护活动（Activity）后，回到 Radar 查看任务。天气功能可选，使用前请阅读[数据与隐私](#数据与隐私)。

数据保存在当前浏览器中。更换设备、浏览器或站点地址前，请先[导出备份](#备份与恢复)。

## 主要功能

- Radar 首页突出当前值得关注的基础种植任务与独立 Weather Advice。
- 管理 Garden、Planting 与 Activity；支持活动纠正、删除与可靠 Undo。
- Season Radar 基于月份、Garden 环境、37 个静态 CropProfile 与可选天气证据生成可解释推荐。
- Crop Detail 展示开始窗口、生长规则、收获参考和 41 个知识来源的出处。
- 可安装为 PWA；app shell 与静态知识可离线读取，所有核心业务写入都只依赖本地数据。
- 使用 `B1G` 备份码和文件完成跨浏览器 origin 的导出与恢复。

## 工作方式

Garden Radar 严格区分五类数据：

1. 用户事实：`Garden → Planting → Activity`，保存在 `AppData`。
2. 静态 Crop Knowledge：随应用版本发布，不写入用户数据。
3. Weather cache：独立的短期外部数据缓存。
4. Derived state：`currentStage`、`DerivedTask`、`SeasonRecommendation` 与 Weather Advice 在运行时重新计算。
5. Backup container：`B1G` 只封装 `AppData`，容器版本不等于 `schemaVersion`。

天气不会创建 Activity、改变基础规则或替代用户观察。Season Radar 判断合理的开始时机，不预测整个生长期、产量或成功率。

## 作物知识

内置 37 个家庭园艺 CropProfile，覆盖叶菜、根菜、果菜、豆类与香草。规则引用 41 个政府、大学推广机构、可信农业组织或种苗栽培资料来源，并以 `general`、`JP` 或 `CN` 标记粗粒度适用背景。规则值是为产品模型做的保守规范化，并非来源原文或绝对农艺要求。

活动记录聚焦会改变阶段或后续任务的里程碑与操作；日常浇水不作为 Activity 类型。作物的浇水倾向与干燥天气检查提醒仍是独立的运行时建议。

## 数据与隐私

- Garden、Planting、Activity 与 Preferences 保存在当前浏览器 `localStorage`，无需账号，也不会上传到 Garden Radar 后端。
- Weather 请求会把已选择 Garden 的经纬度发送给 Open-Meteo Forecast 服务。
- 地点搜索会把用户输入的地点文字发送给 Open-Meteo Geocoding 服务。
- Crop Detail 的外部来源链接仅在用户主动打开时访问，并在新窗口中打开。
- 项目没有账号、云同步、后端数据库、遥测或 secret；Open-Meteo 不需要 API key。

浏览器存储按 origin 隔离。`localhost`、Preview URL 与 Production URL 的数据彼此独立；可使用 B1G Backup 在不同 origin 之间迁移。

## 备份与恢复

主备份格式为：

```text
B1G.<Base64URL Gzip UTF-8 JSON envelope>
```

`B1G` 遵循 Backup Format V1（规范路径 `common-spec/backup/BACKUP_FORMAT_V1.md`）。JSON 封装包含 `format: AULOS_BACKUP`、`version: 1`、`app: garden-radar`、`schemaVersion: 2`、UTC `exportedAt` 与完整 `data`。恢复前验证应用、版本、Gzip CRC32/长度、Schema 和关联关系，显示摘要，并在 Dialog 确认后写入。只支持新格式与当前 Schema，不导入旧 GR1 或裸 AppData JSON。

备份只包含 Gardens、Plantings、Activities 与 Preferences。它不包含 Weather cache、CropProfile、知识来源、Season Recommendation、DerivedTask、Weather Advice 或 UI state。Settings 同时生成 B1G 迁移码与二进制 `.json.gz` 文件；文件导入按内容识别 Gzip 或文本迁移码。优先使用原生 CompressionStream / DecompressionStream，缺少 API 时使用 fflate 后备实现。迁移码最多 7,000,000 字符，解压 JSON 最多 5 MiB，读取和解压过程中执行容量检查。备份包含个人数据且未加密，请勿公开分享。

确认清空时，应用先写入空白的 v2 存档，再删除同一浏览器中的 v1 旧存档与天气缓存。清理不完整时会提示重试。已另行导出的备份不受影响。

恢复或清空成功后，设置表单、地点搜索及备份预览会重新初始化。恢复会整份替换存档，建议先导出当前备份。多个页面同时打开时，应用写入前会核对原始存档，支持 Web Locks 的浏览器还会串行处理同源写入。其他页面更改存档后，旧页面暂停写入。请先保留未保存的输入，再选择“重新载入”。不支持 Web Locks 时仅能检测已经发生的变化，请避免同时编辑。升级时先关闭仍运行旧代码的窗口。

如果本地存档损坏或版本不兼容，普通写入会暂停。可在设置中下载原始文本并私下保管，随后确认恢复有效备份或清空数据。原始文本供排查使用，不能代替 B1G 备份。浏览器拒绝读取存储时，恢复与清空也会暂停，请检查权限后重新载入。

## PWA 安装与离线使用

Production build 提供 Web App Manifest、192/512 图标、maskable 图标和 versioned service worker。浏览器支持时可从其安装入口安装；应用不会显示强制安装弹窗。

网站 favicon、Apple touch icon 与 PWA 安装图标统一使用页面 Brand 的 Lucide `Sprout` 幼苗图案（深绿色线条、浅绿色底）。`public/icons/icon.svg` 为普通图标源文件，`maskable.svg` 使用满幅背景且将图案保留在中央安全区域；对应 PNG 与 ICO 应同步更新。页面声明固定 PNG 路径 `/icons/icon-192.png` 与根路径 `/favicon.ico`（包含 16×16、32×32、48×48 尺寸），资源由 Vite 从 `public/` 原样复制到 `dist/`。此配置用于提高网站图标识别兼容性，不保证 Vercel 控制台 Project Avatar 自动恢复，也不修改手动设置的 Avatar。

Service worker 策略：

- 同源 app shell 与静态 assets：build-time precache / cache-first。
- navigation：network-first，离线时回退到同版本 precached `index.html`。
- Open-Meteo Forecast / Geocoding：不由 service worker 缓存，继续由应用层 `garden-radar:weather-cache:v1` 管理 stale fallback。
- 每次 build 根据最终文件内容生成 cache revision；activate 时清理旧 `garden-radar-static-*` cache。
- 不显示新版本提示，也不主动刷新页面；新 worker 遵循默认等待生命周期，在旧 worker 控制的页面全部关闭后激活。

页面、Bottom Navigation、Toast、Dialog 与 sticky action 均使用 `env(safe-area-inset-*)` 相关布局规则。iPhone/iPad 安装和真实 safe-area 行为仍需实际设备验证。

## 构建与本地预览

```bash
npm run build
npm run preview
```

`npm run build` 先执行 TypeScript strict typecheck，再构建应用并生成 `dist/sw.js`。静态部署输出目录为 `dist/`；应用只有 `/` 入口，不依赖 React Router 或 nested route rewrite。

## 测试与构建

```bash
npm run typecheck
npm test
npm run build
npm audit
git diff --check
```

测试覆盖领域推导、Weather、Season、storage migration、B1G round-trip/corruption/size/fallback/import safety、作物知识一致性与 PWA manifest。Radar Series 审查记录见 [docs/radar-conformance.md](docs/radar-conformance.md)。

常规自动化检查使用 Vitest。另提供 `scripts/check-radar-ui.mjs` 浏览器回归脚本，验证窄屏布局、Brand、导入错误定位、地点搜索状态、Dialog 焦点和 Toast 暂停计时。先在另一个终端运行 `npm run preview -- --host 127.0.0.1 --port 4178 --strictPort`，再运行：

```powershell
# 需要可解析的 Playwright 模块与 Chromium；也可使用已有 Chrome。
$env:RADAR_BROWSER_CHANNEL = 'chrome'
node scripts/check-radar-ui.mjs
node scripts/check-backup-ui.mjs
node scripts/check-storage-ui.mjs
```

Playwright 属于可选验证工具，不是应用依赖。模块来自外部工具目录时，通过 `PLAYWRIGHT_MODULE` 指定其 `index.mjs` 的绝对 `file:///` URL；使用其他预览地址时设置 `RADAR_PREVIEW_URL`。脚本使用隔离浏览器上下文并拦截地点搜索响应，不读取日常浏览器数据。浏览器回归不能代替真实设备的 PWA、键盘和 safe-area 验收。

## 技术架构

- `src/models/`：Garden Radar 独立领域类型。
- `src/data/crops/`：静态作物知识、stable rule IDs 与 provenance registry。
- `src/utils/`：阶段、任务、Weather Advice 与 Season Recommendation 纯函数。
- `src/services/storage.ts`：`schemaVersion: 2` runtime validation、v1→v2 migration 与本地存储。
- `src/services/backup.ts`：独立 B1G codec 与结构化错误。
- `src/services/weather*.ts`：外部天气/地点 adapters 与独立 cache。
- `src/hooks/`：AppData 与 Weather providers。
- `src/components/`、`src/pages/`：Radar Series primitives 与产品页面。
- `scripts/build-pwa.mjs`：无 runtime dependency 的静态 cache revision 与 service worker 生成器。

仓库保持独立实现，不创建 monorepo、共享领域 package 或 `@radar/ui`。

## 项目状态与限制

Garden Radar 不包含 AI、Chat、Push/Web Push、Notification、账号、云同步、browser Geolocation、传感器、soil moisture、病虫害或图片识别、社区、多人协作、后台天气任务、品种级数据库或专业农艺处方。

天气与作物知识用于家庭园艺决策辅助，不是专业农业指令。离线时不会获得新天气或地点搜索结果；无天气缓存时只使用基础任务与 Season 规则。实际 Android/Chromium 安装提示、iPhone/Safari standalone 与设备 safe-area 仍需真机验收。

## 许可证

本项目的原创代码采用 [MIT License](LICENSE)。网站和安装图标基于 Lucide 的 Sprout，详见 [Lucide 许可声明](public/lucide-license.txt)。其他第三方依赖、天气数据和引用资料沿用各自的许可或使用条款。
