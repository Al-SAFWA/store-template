#!/usr/bin/env bash
# Copy this session's template fix onto Al-SAFWA/store-template, tag, and push.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TPL="${TMPDIR:-/tmp}/store-template-land"
rm -rf "$TPL"
git clone https://github.com/Al-SAFWA/store-template.git "$TPL"
cd "$TPL"
cp "$ROOT/assets/js/ui/dashboard/10b-hero-editor.js" assets/js/ui/dashboard/10b-hero-editor.js
cp "$ROOT/e2e/10-hero-editor.spec.mjs" e2e/10-hero-editor.spec.mjs
python3 - <<'PY'
from pathlib import Path

changelog = Path("CHANGELOG.md")
text = changelog.read_text()
if "## 1.18.4" not in text:
    needle = "# Changelog\n\n"
    if not text.startswith(needle):
        raise SystemExit("unexpected changelog header")
    insert = (
        needle
        + "## 1.18.4 — 2026-11-22\n\n"
        + "- Hero editor: the default blue gradient is a named swatch, so the first slide matches a preset.\n\n"
    )
    changelog.write_text(insert + text[len(needle) :])
for path in ("package.json", "package-lock.json", "assets/js/version.js"):
    p = Path(path)
    p.write_text(p.read_text().replace("1.18.3", "1.18.4"))
PY
git add CHANGELOG.md package.json package-lock.json assets/js/version.js \
  assets/js/ui/dashboard/10b-hero-editor.js e2e/10-hero-editor.spec.mjs
git commit -m "1.18.4: default hero swatch matches the blue preset"
git tag -a v1.18.4 -m "v1.18.4"
git push origin main
git push origin v1.18.4
echo "landed $(git rev-parse --short HEAD) v1.18.4"
