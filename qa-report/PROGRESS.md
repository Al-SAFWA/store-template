# PROGRESS

## Phase 0 — harness (commit `19c08bc`)

Isolated `qa/` (own package.json). Product code untouched. DEPLOY.md + live smoke script.

## Phase 1 — before (commit `58ff80b`)

`QA_PHASE=before node qa/run.mjs` → 34 pass / 2 fail. Test modal works. `OWN-STORENAME-009` wiped to المتجر.

## Phase 2 — store name (commit `3829cdc`)

Anchored `STALE_NAME`. `npm test` 221/221.

## Phase 3 — themes

No product edit. 10 presets + custom + `theme-init` already on storefront pages. Dashboard sheet stays separate.

## Phase 4 — after

`QA_PHASE=after node qa/run.mjs` → 35 pass / 1 fail (`OWN-STORENAME-007` HTML, pre-existing).

## Phase 5 — report + deploy notes

This folder + `DEPLOY.md`. `qa:live` not executed (no live URL/credentials in this sandbox).
