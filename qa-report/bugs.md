# Bugs

## BUG-STORENAME-STALE (P0) — hypothesized, to be proven in phase 1

- Repro: dashboard → بيانات متجري → set Arabic name to «متجر التجربة» → publish → reload.
- Expected: name remains.
- Actual (code): `hydrate` → `scrubStorefrontCopy` → `scrubI18nName` uses `STALE_NAME = /تجربة|تجريبي|…/` as a substring, so any name containing تجربة becomes «المتجر».
- Files: `assets/js/services/01-default-content.js`
- Not yet claimed fixed (phase 0).

## BUG-TEST-BUTTON (P1) — to be proven in phase 1

- Overview button `data-action="run-site-test"` calls `runSiteTest()`. If the modal stays on the wait copy or throws, that is the bug.
- Files: `assets/js/ui/dashboard/03-overview.js`, `25-site-test.js`, `22c-actions-forms.js`
