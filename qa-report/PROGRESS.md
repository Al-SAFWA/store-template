# PROGRESS

## Phase 0 — exploration (no product edits)

- Stack: static HTML + ES modules (not Next/React/Vue). Local server: `scripts/serve.mjs`.
- Theme system **already exists**: `assets/js/domain/themes.js` (10 presets + custom), `applyTheme` in `02b-apply-theme.js`, `theme-init.js` first paint, dashboard «الهوية والألوان» in `11-appearance.js` / `11b-theme-ui.js` / `11c-theme-actions.js`. SQL: `supabase/migrations/0010_store_theme.sql`.
- Store name path: `settings.storeName.ar` via `[data-path]` on «بيانات متجري». Draft → publish → `LS_STATE`. **Every hydrate runs `scrubStorefrontCopy`**, and `STALE_NAME = /تجربة|تجريبي|…/` replaces any name *containing* تجربة with «المتجر». That is the leading hypothesis for bug (أ) on «متجر التجربة».
- Test button: overview `data-action="run-site-test"` → `runSiteTest()` in `25-site-test.js`. Modal with shopper/page/rule probes. Not missing; needs live proof.
- Backend for QA: **Level B** (local demo). No Docker / Supabase CLI here. Chromium: `/tmp/chromium`.
- Original `npm test` was 221/221 before this harness. Product code untouched in phase 0.

## Remaining

1. Phase 1 before-run → `results-before.jsonl`
2. Phase 2 store-name + Test button
3. Phase 3 theme gaps only (system already shipped)
4. Phase 4 after-run + comparison
5. Phase 5 DEPLOY.md + `qa:live`

Last commit: pending phase-0 commit.
