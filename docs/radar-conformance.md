# Garden Radar Radar Series Conformance

Review target: Garden Radar `0.1.0` product candidate. Canonical specification: `item-radar-app/RADAR_SERIES.md`, read independently during Milestone 5. This report classifies conformance without importing code or domain behavior from another Radar app.

## MUST

All reviewed MUST rules pass after the following productization fixes:

- Series identity remains “现在值得关注”; Weather stays an evidence layer and does not become the home-page product identity.
- Mobile form controls remain at least 16px. Semantic color roles, visible text hierarchy, focus rings, danger roles and non-color status labels remain present.
- `viewport-fit=cover`, top/side page padding, Bottom Navigation, Toast and sticky detail actions account for relevant safe-area insets. 320/390/768/1024 browser checks showed no page-level horizontal overflow; desktop navigation becomes a 92px rail.
- Bottom Navigation remains a labelled `nav`, exposes visible labels and `aria-current="page"`, resets page-level scrolling, and does not reset domain state. Detail return restores source context and stored scroll positions.
- Season expandable cards expose `aria-expanded` and `aria-controls`.
- Dialog uses a backdrop, accessible title, `role="dialog"`, `aria-modal`, safe initial focus, focus trap, Escape, body scroll lock and focus restoration. Import and Clear All use specific danger actions rather than native confirm.
- Toast uses status/alert live regions, remains above Bottom Navigation/safe area, supports close, and preserves the existing complete Activity deletion Undo.
- Import now follows parse → checksum → container/schema validation → migration/normalization → impact preview → Dialog → write. Cancellation and invalid data do not write.
- First-run and empty states explain meaning and provide an actionable next step where appropriate.
- Reduced motion is implemented globally; overlays unmount when hidden and cannot remain interactive.
- External Crop sources use labelled links, `target="_blank"` and `rel="noopener noreferrer"`.
- Domain types, Weather cache, static Crop Knowledge, derived state and GR1 container remain separate.

Automated evidence: TypeScript strict checking; 83 Vitest tests; production build; manifest identity/icon tests; GR1 round-trip, corruption, schema and v1-through-GR1 migration tests; storage failure tests. Browser evidence: main product flow, responsive widths, import/destructive Dialog focus/Escape/focus restore and long GR1 textarea behavior.

## Identity and home semantics follow-up (2026-10-11)

Source review against `item-radar-app/RADAR_SERIES.md` sections 2.2, 3.7 and 3.8:

- Desktop Brand and home Header identity use canonical `Garden Radar` casing. Existing typography and spacing remain unchanged; neither product-name selector applies an uppercase transform.
- The shared Home destination is labelled “首页” in both mobile and desktop navigation. Internal `radar` route identifiers remain unchanged; non-Home destinations retain their domain labels.
- The home Header keeps product identity (`Garden Radar`) separate from its task H1 (“现在值得关注”), supporting explanation and attention count. Base planting tasks and independent Weather Advice remain the home focus.
- HTML title, manifest identity and Settings already use canonical `Garden Radar` casing.

## SHOULD deviations

Deviation:
- Rule: 同级 expandable card 默认一次只展开一个。
- Reason: Season Evidence 的明确任务包含比较多个作物的开始依据；强制关闭上一张卡会增加反复操作。
- Alternative behavior: 每张卡独立保持展开状态，按钮仍具有 `aria-expanded` / `aria-controls`，切换页面与详情返回时保留上下文。
- Scope: Season Recommendation cards only.

Deviation:
- Rule: Toast 在 hover/focus 时应暂停自动关闭计时。
- Reason: 当前非 Undo Toast 只承载短句操作反馈，Undo 已使用更长 7 秒窗口；本里程碑不扩展 Toast 状态机。
- Alternative behavior: 普通 Toast 保持 5 秒、Undo 7 秒，并始终提供可见关闭按钮和合适 live-region。
- Scope: Garden Radar Toast timing only.

## Optional / future

- Actual Android/Chromium install-prompt and standalone launch QA.
- Actual iPhone/Safari Add to Home Screen, notch/home-indicator and keyboard QA.
- Lighthouse PWA/performance audit in an environment that exposes installability and service worker inspection.
- Optional non-blocking install CTA only if future user testing shows browser UI is insufficient.

None of these optional items changes the current domain model or blocks the documented Radar Series MUST conformance result.
