#!/usr/bin/env bash
# Copy this session's store polish onto Al-SAFWA/store-template, tag v1.18.8, and push.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TPL="${TMPDIR:-/tmp}/store-template-land"
rm -rf "$TPL"
git clone https://github.com/Al-SAFWA/store-template.git "$TPL"
cd "$TPL"

mkdir -p assets/img/cats assets/img/payments assets/js/domain assets/js/ui
cp -a "$ROOT"/assets/img/cats/. assets/img/cats/
cp -a "$ROOT"/assets/img/payments/. assets/img/payments/
cp "$ROOT/assets/js/domain/category-images.js" assets/js/domain/category-images.js
cp "$ROOT/assets/js/domain/payments.js" assets/js/domain/payments.js
cp "$ROOT/assets/js/ui/media-fallback.js" assets/js/ui/media-fallback.js
cp "$ROOT/assets/js/brand.config.js" assets/js/brand.config.js

for f in \
  assets/css/dashboard.css \
  assets/css/restore.css \
  assets/css/styles.css \
  assets/js/app.js \
  assets/js/dashboard.js \
  assets/js/domain/site-settings.js \
  assets/js/services/01-default-content.js \
  assets/js/services/01-default-texts.js \
  assets/js/services/01a-default-state.js \
  assets/js/services/13-store-utils.js \
  assets/js/ui/dashboard/05-orders.js \
  assets/js/ui/dashboard/05b-orders-cards.js \
  assets/js/ui/dashboard/07-products.js \
  assets/js/ui/dashboard/08-categories.js \
  assets/js/ui/dashboard/10-homepage.js \
  assets/js/ui/dashboard/15-payments-cities.js \
  assets/js/ui/dashboard/22c-actions-forms.js \
  assets/js/ui/storefront/04-header-footer.js \
  assets/js/ui/storefront/05-cart-drawer.js \
  assets/js/ui/storefront/07-mobile-menu.js \
  assets/js/ui/storefront/08-product-card.js \
  assets/js/ui/storefront/10-home-sections.js \
  assets/js/ui/storefront/11-product-page.js \
  assets/js/ui/storefront/11b-product-blocks.js \
  assets/js/ui/storefront/12a-checkout-markup.js \
  assets/js/ui/storefront/14-static-pages.js \
  tests/store-tour.test.mjs \
  e2e/09-orders-phone.spec.mjs
do
  cp "$ROOT/$f" "$f"
done

python3 - <<'PY'
from pathlib import Path

changelog = Path("CHANGELOG.md")
text = changelog.read_text()
if "## 1.18.8" not in text:
    needle = "# Changelog\n\n"
    if not text.startswith(needle):
        raise SystemExit("unexpected changelog header")
    insert = (
        needle
        + "## 1.18.8 — 2026-11-22\n\n"
        + "- Client update gate: store-tour tests no longer require the template demo brand name (so store-demo1 can receive the release).\n\n"
    )
    changelog.write_text(insert + text[len(needle) :])
for path in ("package.json", "package-lock.json", "assets/js/version.js"):
    p = Path(path)
    p.write_text(p.read_text().replace("1.18.7", "1.18.8"))
PY

if command -v node >/dev/null 2>&1; then
  node "$ROOT/scripts/apply-brand.mjs"
fi

git add -A
git status --short
git commit -m "1.18.8: client update gate no longer requires the demo brand name."
git tag -a v1.18.8 -m "v1.18.8"
git push origin main
git push origin v1.18.8
echo "landed $(git rev-parse --short HEAD) v1.18.8"
echo "https://github.com/Al-SAFWA/store-template"
