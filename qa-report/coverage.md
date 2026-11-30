# Inventory coverage

Do not read 1247 crawl rows as 1247 independent tests. Home was crawled on three viewports (228×3).

| slice | n |
|---|---|
| crawl rows | 1247 |
| unique controls | 197 |
| unique `data-action` | 14 |
| catalog result ids | 36 |
| catalog pass after | 35 (97.2%) |

## Unique data-actions

Interacted in the catalog: `publish`, `run-site-test`, `pick-theme`, `save-theme`, `logout`.

Crawled only (not-tested behavior): `preview`, `toggle-sidebar`, `theme`, `orders-alert`, `theme-filter`, `add-product`, `add-coupon`, `open-theme-builder`, `reset-theme`.

## Pages never opened

`account.html`, `wishlist.html`, `page.html`, dashboard routes other than login / overview / store-info / appearance.

**Gate:** catalog pass rate after is ≥95%. Unique-control behavioral coverage is **not** 95% and is not marked pass.
