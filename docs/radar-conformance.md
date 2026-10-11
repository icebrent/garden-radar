# Garden Radar Radar Series Conformance

Review target: Garden Radar `0.1.0` product candidate. Canonical specification: `item-radar-app/RADAR_SERIES.md`, read independently during Milestone 5. This report classifies conformance without importing code or domain behavior from another Radar app.

## MUST

The following contracts have implementation and targeted validation evidence. This is not a blanket certification of every Series rule or native-device behavior:

- Series identity remains “现在值得关注”; Weather stays an evidence layer and does not become the home-page product identity.
- Mobile form controls remain at least 16px. Semantic color roles, visible text hierarchy, focus rings, danger roles and non-color status labels remain present.
- `viewport-fit=cover`, top/side page padding, Bottom Navigation, Toast and sticky detail actions account for relevant safe-area insets. 320/390/768/1024 browser checks showed no page-level horizontal overflow; desktop navigation becomes a 92px rail.
- Bottom Navigation remains a labelled `nav`, exposes visible labels and `aria-current="page"`, resets page-level scrolling, and does not reset domain state. Detail return restores source context and stored scroll positions.
- Season expandable cards expose `aria-expanded` and `aria-controls`.
- Dialog uses a backdrop, accessible title, `role="dialog"`, `aria-modal`, safe initial focus, focus trap, Escape, body scroll lock and focus restoration. Import and Clear All use specific danger actions rather than native confirm.
- Toast uses status/alert live regions, remains above Bottom Navigation/safe area, supports close, and preserves the existing complete Activity deletion Undo.
- Import follows B1G/file recognition → bounded Gzip decompression and integrity checks → envelope/current-schema validation → impact preview → Dialog → write. Cancellation and invalid data do not write.
- First-run and empty states explain meaning and provide an actionable next step where appropriate.
- Reduced motion is implemented globally; overlays unmount when hidden and cannot remain interactive.
- External Crop sources use labelled links, `target="_blank"` and `rel="noopener noreferrer"`.
- Domain types, Weather cache, static Crop Knowledge, derived state and B1G container remain separate.

Automated evidence refreshed on 2026-10-11: TypeScript strict checking; 91 Vitest tests; production build; manifest identity/icon tests; B1G round-trip, corruption, schema, size and native/fallback interoperability tests; storage failure tests. Earlier milestone browser evidence covered the main product flow, responsive widths, import/destructive Dialog focus/Escape/focus restore and long GR1 textarea behavior. Current browser regression evidence is listed separately below.

## Identity and home semantics follow-up (2026-10-11)

Source review against `item-radar-app/RADAR_SERIES.md` sections 2.2, 3.7 and 3.8:

- Desktop Brand and home Header identity use canonical `Garden Radar` casing. Existing typography and spacing remain unchanged; neither product-name selector applies an uppercase transform.
- The shared Home destination is labelled “首页” in both mobile and desktop navigation. Internal `radar` route identifiers remain unchanged; non-Home destinations retain their domain labels.
- The home Header keeps product identity (`Garden Radar`) separate from its task H1 (“现在值得关注”), supporting explanation and attention count. Base planting tasks and independent Weather Advice remain the home focus.
- HTML title, manifest identity and Settings already use canonical `Garden Radar` casing.

## SHOULD deviations

Deviation:
- Token: Expandable card sibling expansion policy (section 6.10).
- Default: Only one sibling card expanded at a time.
- Actual: Multiple Season Evidence cards can remain expanded; category and expansion state survive detail return.
- Reason: Season Evidence 的明确任务包含比较多个作物的开始依据；强制关闭上一张卡会增加反复操作。
- Scope: Season Recommendation cards only.

The previous Toast timing deviation is retired: both hover and focus now pause the remaining timeout, including the Undo window. Normal messages retain a 5-second window and Undo messages a 7-second window; new messages start a fresh window.

## Conformance fixes and current browser evidence (2026-10-11)

- Desktop Brand explicitly displays `Garden` / `Radar` on two centered lines and exposes the full accessible product name. The error fallback now also uses canonical `Garden Radar` casing.
- Mobile active navigation uses `accent`; desktop active navigation retains `accent-strong` and its soft surface. Existing shared Header, EmptyState, Button and Section Heading defaults remain intact.
- Invalid backup text or unreadable files retain input, mark the restore field invalid, and focus/scroll to that field without smooth motion. Restore still validates before confirmation and performs no write on failure or cancellation.
- Geocoding distinguishes an empty result from a request/service failure, with different messages and status/alert feedback. Browser regression uses intercepted responses, not live provider availability.
- Compact page padding retains side safe-area insets. Desktop rail/content offsets retain the left inset, and desktop page/Toast account for relevant top/right/bottom insets.
- Modal background sibling branches are inert while open and restore their previous state on close. Focus containment also handles attempted external focus and Tab from outside the dialog. Toast is below the modal backdrop and its actions cannot bypass confirmation.
- Season expansion glyphs use a 180ms transition; reduced motion disables its effective motion. Dialog/backdrop/Toast use existing short entry animations and immediate unmount on dismissal; there is no delayed exit interaction.
- `scripts/check-radar-ui.mjs` passed in local headless Chrome at 320/390/700/768/1024 widths: home overflow and Header/nav tokens, explicit Brand lines/name, invalid-import focus, empty/error search feedback, dialog initial focus/Tab/Escape/background containment/focus restore/body lock, Toast hover/focus pause and resume, and reduced-motion CSS. No page runtime errors were observed.

These checks establish targeted browser behavior, not full screenshot parity against Item/Time Radar. Native font availability, device keyboard behavior and nonzero physical safe-area insets still require platform-specific review. Real-device PWA checks remain below.

## Optional / future

- Actual Android/Chromium install-prompt and standalone launch QA.
- Actual iPhone/Safari Add to Home Screen, notch/home-indicator and keyboard QA.
- Lighthouse PWA/performance audit in an environment that exposes installability and service worker inspection.
- Optional non-blocking install CTA only if future user testing shows browser UI is insufficient.

These follow-ups do not change the current domain model. They remain unverified platform evidence rather than completed checks.

## Backup Format V1 follow-up (2026-10-11)

- Settings exports B1G codes and binary `.json.gz` files using the same AULOS_BACKUP envelope. Legacy GR1/plain JSON imports are rejected; browser storage migration remains independent.
- 91 Vitest tests and TypeScript/production build passed. Tests include multilingual business data, large datasets, native/fallback interoperability, corrupt/truncated input and bounded decompression with forged Gzip size information.
- `scripts/check-backup-ui.mjs` passed in isolated Chrome desktop and 390px mobile-sized contexts: native/fallback transfer, binary download, content-based file detection, confirmation/cancel, invalid-app rejection and failed-write protection. This does not establish real iOS/Android/WebView behavior.
- Existing `scripts/check-radar-ui.mjs` passed after the asynchronous backup changes.
