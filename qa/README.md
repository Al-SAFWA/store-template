# QA harness (isolated)

This folder is **not** part of the store build. It uses Playwright already installed
in the parent `node_modules` and Chromium at `/tmp/chromium` (override with
`QA_CHROMIUM`). It never writes secrets.

## One command

From the store root:

```bash
npm run qa --prefix qa
```

Or:

```bash
cd qa && npm run qa
```

Phases:

- `npm run qa:before` — measure current behaviour (`qa-report/results-before.jsonl`)
- `npm run qa:after` — measure after product changes (`qa-report/results-after.jsonl`)
- `npm run qa` — default after-phase if `QA_PHASE` is unset
- `npm run qa:live` — owner-run against a published URL (see `DEPLOY.md`)

## Backend

**Level B** — the store’s own local demo mode (`config.js` rewritten in-flight to
`mode: "local"` + `demoEnabled: true`). No Docker, no real Supabase, no real
WhatsApp. External hosts are aborted and listed in the report.

## Login (local demo only)

`owner` / `Owner#12345` (may be asked to set `Owner#123456` on first run).
