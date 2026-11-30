# Bugs

## BUG-STORENAME-STALE (P0) — fixed on mock (backend B)

- Repro: dashboard → بيانات متجري → Arabic name «متجر التجربة» → نشر → reload.
- Before: field and sidebar became «المتجر» (`OWN-STORENAME-009` fail, `screenshots/before/OWN-STORENAME-009.jpg`).
- After: field and sidebar keep «متجر التجربة» (`OWN-STORENAME-009` pass, `screenshots/after/OWN-STORENAME-009.jpg`).
- Cause: `scrubI18nName` used substring `STALE_NAME = /تجربة|تجريبي|…/`.
- Fix: anchor to exact leftover labels `/^(تجربة|تجريبي|المرابطون|Demo Store|Demo One)$/i` in `assets/js/services/01-default-content.js`.
- Not proven: production Supabase persist (`qa:live` not run).

## BUG-TEST-BUTTON (P1) — not a bug on this tree

- Overview `data-action="run-site-test"` → `runSiteTest()`. Modal with 29 proven / 0 lying / 0 broken.
- `OWN-TEST-001` pass before and after. Screenshot `screenshots/after/OWN-TEST-001.jpg`.

## BUG-STORENAME-HTML (P2, pre-existing, not fixed)

- `OWN-STORENAME-007`: payload `<img src=x onerror=alert(1)>` is stored as the input value after reload.
- Storefront name rendering goes through `ctx.esc` (header aria-label, hero eyebrow, footer). Execution on the shop was not observed; the harness still fails because the saved string contains `<img`.
- Out of scope of أ/ب. Test left failing on purpose.

## BUG-FAKE-DATA (P1) — live Test lie, 2026-11-30

- Live report: 29 pass / 1 lie / 0 fail. `fake-data` saw `Smartphone Pro 128 GB · Smartphone Lite 64 GB` while `mode-remote` was pass.
- Detector in `inspectFakeData` is correct; do not weaken it.
- Client: `concealSeedDemos` on hydrate when `REMOTE` sets `active: false` on seed SKUs so shoppers and Test no longer list them.
- Persist: owner SQL in `DEPLOY.md` (this sandbox’s Supabase account is not the live store project).
- Local demo (no Supabase) still shows seed products.

## Themes

- No new product bug. System already in `assets/js/domain/themes.js` + Appearance. Dashboard has no `themes.css` by design (`body:not([data-page="dashboard"])`).
- Leftover `#2563eb` in `dashboard.css`, demo SVGs, and product color chips is pre-existing, not the storefront theme tokens.
