# QA SUMMARY

Backend: **B** (local `scripts/serve.mjs` + in-flight `demoEnabled`). No real Supabase, no merchant login, no live site. `qa:live` was **not** run.

## Verdict

| Item | Result | Evidence |
|---|---|---|
| أ Store name «متجر التجربة» | **Fixed on mock** | before `OWN-STORENAME-009` fail (`المتجر`) → after pass (`متجر التجربة`). Screenshots `screenshots/before/OWN-STORENAME-009.jpg` vs `screenshots/after/OWN-STORENAME-009.jpg`. |
| ب Site-test button | **Already present, works on mock** | `OWN-TEST-001` pass both phases. Modal: 29 proven / 0 lying / 0 broken. `screenshots/after/OWN-TEST-001.jpg`. |
| ج Themes | **Already shipped** — no phase-3 product edit | 10 presets + custom, default `hamas-violet`. `OWN-THEME-001/002` pass. Storefront `themes.css` + `theme-init.js` (dashboard excluded on purpose). |
| HTML in store name | **Still fail** (pre-existing, not in أ/ب) | `OWN-STORENAME-007` — value kept as `<img …>`. Storefront copy uses `ctx.esc`. Test not changed. |

Catalog: **before 34/36 pass (94.4%)** → **after 35/36 pass (97.2%)**. Original `npm test` **221/221**. Typecheck clean.

Not proven on production: remote `site_settings` write, FOUC on a cold CDN hit, `qa:live`.

## Before / after

| id | before | after |
|---|---|---|
| OWN-STORENAME-009 | fail — afterReload=`المتجر` | **pass** — afterReload=`متجر التجربة` |
| OWN-STORENAME-007 | fail — HTML kept | fail — HTML kept (unchanged) |
| OWN-TEST-001 | pass | pass |
| other 33 ids | pass | pass |

## Inventory (honest)

- Raw crawl rows: **1247** (home×3 viewports duplicates most of the storefront).
- Unique controls (tag+action+href+id+text): **197**.
- Catalog ids with a pass/fail: **36**. Catalog pass rate after = **97.2%**.
- **Not claimed:** 95% of the 197 unique controls each got a behavioral test (~18% did). Untested dashboard routes (products, orders, coupons, …) and `account.html` / `wishlist.html` stay untested.

## What changed in product code

1. `assets/js/services/01-default-content.js` — `STALE_NAME` is now `/^(تجربة|تجريبي|المرابطون|Demo Store|Demo One)$/i` (exact leftover labels only).
2. `tests/store-tour.test.mjs` — asserts the anchored regex.

No HTML/JSX structure, cart, WhatsApp, or merchant-account edits. No leftover-hex sweep of `styles.css` (pre-existing; out of أ/ب).

## Files touched

**Product:** `assets/js/services/01-default-content.js`, `tests/store-tour.test.mjs`

**Harness / docs:** `qa/package.json`, `qa/README.md`, `qa/run.mjs`, `qa/live.mjs`, `qa/lib/chrome.mjs`, `qa/lib/demo.mjs`, `DEPLOY.md`, `qa-report/*`

## Owner

Follow `DEPLOY.md`: optional SQL `0010_store_theme.sql`, then check store name, Test modal, and a saved theme on the real host. Live smoke:

`QA_BASE_URL=… QA_OWNER_EMAIL=… QA_OWNER_PASSWORD=… npm run qa:live --prefix qa`
