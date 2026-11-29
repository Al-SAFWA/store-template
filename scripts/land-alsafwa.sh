#!/usr/bin/env bash
# Copy this session's store polish onto Al-SAFWA/store-template, bump the patch, tag, and push.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$(git -C "$ROOT" log -1 --format='%h %s')"
echo "landing from $ROOT ($SRC)"
TPL="${TMPDIR:-/tmp}/store-template-land"
rm -rf "$TPL"
git clone https://github.com/Al-SAFWA/store-template.git "$TPL"
cd "$TPL"

mkdir -p assets/img/cats assets/img/payments assets/products assets/js/domain assets/js/ui/dashboard assets/js/ui/storefront assets/js/i18n assets/js/services types supabase/migrations
cp -a "$ROOT"/assets/img/cats/. assets/img/cats/
cp -a "$ROOT"/assets/img/payments/. assets/img/payments/
cp -a "$ROOT"/assets/products/. assets/products/
cp "$ROOT/assets/js/data.js" assets/js/data.js
cp "$ROOT/assets/js/domain/category-images.js" assets/js/domain/category-images.js
cp "$ROOT/assets/js/domain/payments.js" assets/js/domain/payments.js
cp "$ROOT/assets/js/ui/media-fallback.js" assets/js/ui/media-fallback.js
cp "$ROOT/assets/js/brand.config.js" assets/js/brand.config.js
cp "$ROOT/assets/img/brand-logo.svg" assets/img/brand-logo.svg
cp "$ROOT/assets/img/brand-logo-white.svg" assets/img/brand-logo-white.svg
cp "$ROOT/assets/img/favicon.svg" assets/img/favicon.svg

for f in \
  assets/css/dashboard.css \
  assets/css/print.css \
  assets/css/restore.css \
  assets/css/styles.css \
  assets/css/themes.css \
  account.html \
  checkout.html \
  collection.html \
  index.html \
  page.html \
  product.html \
  wishlist.html \
  assets/js/app.js \
  assets/js/dashboard.js \
  assets/js/theme-init.js \
  assets/js/domain/catalog-mappers.js \
  assets/js/domain/site-test.js \
  assets/js/domain/site-test-report.js \
  assets/js/domain/site-settings.js \
  assets/js/domain/store-policies.js \
  assets/js/domain/themes.js \
  assets/js/i18n/ar.js \
  assets/js/i18n/fr.js \
  assets/js/services/01-default-content.js \
  assets/js/services/01-default-pages.js \
  assets/js/services/01-default-texts.js \
  assets/js/services/01a-default-state.js \
  assets/js/services/01b-default-products.js \
  assets/js/services/02-state-hydration.js \
  assets/js/services/02b-apply-theme.js \
  types/global.d.ts \
  assets/js/services/07-publish.js \
  assets/js/services/08-catalog.js \
  assets/js/services/13-store-utils.js \
  assets/js/services/16-error-log.js \
  assets/js/ui/dashboard/03-overview.js \
  assets/js/ui/dashboard/04-modal-helpers.js \
  assets/js/ui/dashboard/05-orders.js \
  assets/js/ui/dashboard/05b-orders-cards.js \
  assets/js/ui/dashboard/07-products.js \
  assets/js/ui/dashboard/07b-product-editor.js \
  assets/js/ui/dashboard/08-categories.js \
  assets/js/ui/dashboard/10-homepage.js \
  assets/js/ui/dashboard/10b-hero-editor.js \
  assets/js/ui/dashboard/11-appearance.js \
  assets/js/ui/dashboard/11b-theme-ui.js \
  assets/js/ui/dashboard/11c-theme-actions.js \
  assets/js/ui/dashboard/12-marketing.js \
  assets/js/ui/dashboard/15-payments-cities.js \
  assets/js/ui/dashboard/15c-site-texts.js \
  assets/js/ui/dashboard/16-team.js \
  assets/js/ui/dashboard/21-events-nav.js \
  assets/js/ui/dashboard/22b-events-settings.js \
  assets/js/ui/dashboard/22c-actions-forms.js \
  assets/js/ui/dashboard/22d-actions-settings.js \
  assets/js/ui/dashboard/23-events-misc.js \
  assets/js/ui/dashboard/24-boot.js \
  assets/js/ui/dashboard/25-site-test.js \
  assets/js/ui/storefront/02-cart.js \
  assets/js/ui/storefront/04-header-footer.js \
  assets/js/ui/storefront/05-cart-drawer.js \
  assets/js/ui/storefront/07-mobile-menu.js \
  assets/js/ui/storefront/08-product-card.js \
  assets/js/ui/storefront/10-home-sections.js \
  assets/js/ui/storefront/11-product-page.js \
  assets/js/ui/storefront/11b-product-blocks.js \
  assets/js/ui/storefront/12-checkout.js \
  assets/js/ui/storefront/12a-checkout-markup.js \
  assets/js/ui/storefront/12b-checkout-flow.js \
  assets/js/ui/storefront/14-static-pages.js \
  assets/js/ui/storefront/15a-click-handlers.js \
  assets/js/ui/storefront/15b-seo.js \
  assets/js/ui/style-vars.js \
  sw.js \
  scripts/apply-brand.mjs \
  tests/catalog-mappers.test.mjs \
  tests/dashboard-modal.test.mjs \
  tests/default-state.test.mjs \
  tests/site-settings.test.mjs \
  tests/mappers-roundtrip.test.mjs \
  tests/store-tour.test.mjs \
  tests/themes.test.mjs \
  tests/site-test.test.mjs \
  supabase/migrations/0010_store_theme.sql \
  e2e/09-orders-phone.spec.mjs \
  e2e/10-hero-editor.spec.mjs
do
  cp "$ROOT/$f" "$f"
done

NEW="$(python3 - <<'PY'
import json
from datetime import date
from pathlib import Path

pkg = json.loads(Path("package.json").read_text())
old = str(pkg.get("version") or "0.0.0")
parts = old.split(".")
parts[-1] = str(int(parts[-1]) + 1)
new = ".".join(parts)
changelog = Path("CHANGELOG.md")
text = changelog.read_text()
if f"## {new}" not in text:
    needle = "# Changelog\n\n"
    if not text.startswith(needle):
        raise SystemExit("unexpected changelog header")
    insert = (
        needle
        + f"## {new} — {date.today().isoformat()}\n\n"
        + "- Keep typed banner, coupon and offer copy after save and remote overlay.\n"
        + "- Match store colors to the purple product-card backgrounds.\n- Add Hamas Phone store themes (10 presets plus a custom builder).\n\n"
    )
    changelog.write_text(insert + text[len(needle) :])
for path in ("package.json", "package-lock.json", "assets/js/version.js"):
    p = Path(path)
    data = p.read_text()
    if old:
        data = data.replace(old, new)
    p.write_text(data)
print(new)
PY
)"
echo "landing v$NEW"

if command -v node >/dev/null 2>&1; then
  node "$ROOT/scripts/apply-brand.mjs"
fi
# apply-brand rewrites text-letter logos; put the bag mark back.
cp "$ROOT/assets/img/brand-logo.svg" assets/img/brand-logo.svg
cp "$ROOT/assets/img/brand-logo-white.svg" assets/img/brand-logo-white.svg
cp "$ROOT/assets/img/favicon.svg" assets/img/favicon.svg

if name="$(git -C "$ROOT" config user.name 2>/dev/null)" && [ -n "$name" ]; then
  git config user.name "$name"
  git config user.email "$(git -C "$ROOT" config user.email)"
fi

git add -A
git status --short
if git diff --cached --quiet; then
  echo "ERROR: nothing to commit — Al-SAFWA already matches these files."
  exit 1
fi
git commit -m "$NEW: keep typed banner, coupon and offer copy after save."
git tag -a "v$NEW" -m "v$NEW"
git push origin main
git push origin "v$NEW"
echo "landed $(git rev-parse --short HEAD) v$NEW"
echo "https://github.com/Al-SAFWA/store-template"
