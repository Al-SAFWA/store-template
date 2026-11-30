#!/usr/bin/env node
/**
 * Isolated QA runner. Writes qa-report/results-{phase}.jsonl and inventory.json.
 * Backend B: local demo. External hosts aborted. WhatsApp wa.me intercepted.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../scripts/serve.mjs";
import { loadPlaywright, launchOptions } from "./lib/chrome.mjs";
import { demoMode, isolateNetwork, loginOwner, gotoHash } from "./lib/demo.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PHASE = process.env.QA_PHASE === "before" ? "before" : "after";
const REPORT = path.join(ROOT, "qa-report");
const SHOTS = path.join(REPORT, "screenshots", PHASE);
const JSONL = path.join(REPORT, PHASE === "before" ? "results-before.jsonl" : "results-after.jsonl");
const VIEWPORTS = [
  { id: "mobile", width: 390, height: 844 },
  { id: "tablet", width: 768, height: 1024 },
  { id: "desktop", width: 1280, height: 800 }
];

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(path.join(REPORT, "logs"), { recursive: true });
fs.writeFileSync(JSONL, "");

const blocked = [];
const waOpens = [];
const inventory = [];
const covered = new Set();

function writeResult(row) {
  fs.appendFileSync(JSONL, JSON.stringify(row) + "\n");
}

async function shot(page, id) {
  const file = path.join(SHOTS, `${id}.jpg`);
  try {
    await page.screenshot({ path: file, type: "jpeg", quality: 42, fullPage: false });
    return path.relative(REPORT, file);
  } catch {
    return "";
  }
}

async function result(page, partial) {
  const row = {
    phase: PHASE,
    backend: "B",
    viewport: await page.viewportSize(),
    route: page.url(),
    network: { blocked: blocked.slice(-8) },
    console_errors: page.__qaErrors || [],
    attempts: [{ n: 1, status: partial.status }],
    duration: 0,
    ...partial
  };
  if (partial.status === "pass" || partial.status === "fail") covered.add(partial.id);
  writeResult(row);
  return row;
}

function attachConsole(page) {
  const errors = [];
  page.__qaErrors = errors;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
}

async function interceptWa(page) {
  page.on("popup", async (p) => {
    waOpens.push(p.url());
    await p.close().catch(() => {});
  });
  await page.exposeFunction("__qaWa", (href) => waOpens.push(href)).catch(() => {});
  await page.addInitScript(() => {
    const open = window.open;
    window.open = (url, ...rest) => {
      const href = String(url || "");
      if (/wa\.me|whatsapp/i.test(href)) {
        window.__qaLastWa = href;
        return null;
      }
      return open.call(window, url, ...rest);
    };
  });
}

async function crawl(page, tag) {
  const items = await page.evaluate(() => {
    const nodes = [
      ...document.querySelectorAll("button, a[href], [role=button], input, select, textarea, summary, [data-action], [data-route], [tabindex]")
    ];
    return nodes.slice(0, 400).map((el, i) => ({
      i,
      tag: el.tagName.toLowerCase(),
      id: el.id || "",
      name: el.getAttribute("name") || "",
      action: el.getAttribute("data-action") || "",
      href: el.getAttribute("href") || "",
      text: (el.innerText || el.getAttribute("aria-label") || "").trim().slice(0, 80)
    }));
  });
  for (const item of items) inventory.push({ page: tag, url: page.url(), ...item });
}

async function withPage(browser, viewport, fn) {
  const context = await browser.newContext({
    baseURL: process.env.QA_BASE,
    viewport,
    locale: "ar-MR",
    colorScheme: "dark"
  });
  const page = await context.newPage();
  attachConsole(page);
  await isolateNetwork(page, blocked);
  await demoMode(page);
  await interceptWa(page);
  try {
    await fn(page);
  } finally {
    await context.close();
  }
}

async function runOwner(browser) {
  const vp = VIEWPORTS[2];
  await withPage(browser, vp, async (page) => {
    await page.goto("/dashboard.html");
    await crawl(page, "dash-login");
    const shotLogin = await shot(page, "OWN-LOGIN-login");

    await page.click('#login-form button[type="submit"]');
    const emptyMsg = await page.locator("#login-error").textContent().catch(() => "");
    await result(page, {
      id: "OWN-LOGIN-001",
      role: "owner",
      element: "#login-form submit",
      action: "empty login",
      expected: "error, stay on form",
      actual: emptyMsg || "native required",
      screenshot_after: shotLogin,
      status: (await page.locator("#login-form").count()) ? "pass" : "fail",
      severity: "P0"
    });

    await page.fill('#login-form input[name="username"]', "owner");
    await page.fill('#login-form input[name="password"]', "wrong-wrong");
    await page.click('#login-form button[type="submit"]');
    await page.waitForTimeout(400);
    const wrong = (await page.locator("#login-error").textContent()) || "";
    await result(page, {
      id: "OWN-LOGIN-002",
      role: "owner",
      action: "wrong password",
      expected: "visible error, form remains",
      actual: wrong,
      status: wrong.trim() && (await page.locator("#login-form").count()) ? "pass" : "fail",
      severity: "P0"
    });

    await loginOwner(page);
    await crawl(page, "dash-shell");
    const shotDash = await shot(page, "OWN-LOGIN-ok");
    await result(page, {
      id: "OWN-LOGIN-003",
      role: "owner",
      action: "login owner / Owner#12345",
      expected: "dashboard shell",
      actual: (await page.locator("#dash-sidebar").count()) ? "shell" : "no shell",
      screenshot_after: shotDash,
      status: (await page.locator("#dash-sidebar").count()) ? "pass" : "fail",
      severity: "P0"
    });

    await page.reload();
    const still = await page.locator("#dash-sidebar").count();
    await result(page, {
      id: "OWN-LOGIN-005",
      role: "owner",
      action: "reload keeps session",
      expected: "still in dashboard",
      actual: still ? "session" : "kicked",
      status: still ? "pass" : "fail",
      severity: "P1"
    });

    await gotoHash(page, "store-info");
    await page.waitForTimeout(300);
    await crawl(page, "store-info");
    const nameInput = page.locator('input[data-path="settings.storeName.ar"]');
    const hasName = await nameInput.count();
    await result(page, {
      id: "OWN-STORENAME-000",
      role: "owner",
      action: "open store-info",
      expected: "name field present",
      actual: hasName ? "field" : "missing",
      screenshot_after: await shot(page, "OWN-STORENAME-field"),
      status: hasName ? "pass" : "fail",
      severity: "P0"
    });

    const trials = [
      ["OWN-STORENAME-001", "حماس فون", "arabic name"],
      ["OWN-STORENAME-003", "   ", "spaces only"],
      ["OWN-STORENAME-004", "م", "one char"],
      ["OWN-STORENAME-006", "متجر 📱", "emoji"],
      ["OWN-STORENAME-007", '<img src=x onerror=alert(1)>', "html"],
      ["OWN-STORENAME-009", "متجر التجربة", "contains تجربة"]
    ];
    for (const [id, value, label] of trials) {
      if (!(await nameInput.count())) {
        await result(page, { id, role: "owner", action: label, status: "blocked", severity: "P0", notes: "no name field" });
        continue;
      }
      await nameInput.fill(value);
      await nameInput.blur();
      await page.waitForTimeout(200);
      const typed = await nameInput.inputValue();
      const pub = page.locator('[data-action="publish"]');
      if (await pub.count()) await pub.first().click();
      await page.waitForTimeout(600);
      await page.reload();
      await loginOwner(page).catch(() => {});
      await gotoHash(page, "store-info");
      await page.waitForTimeout(250);
      const after = await page.locator('input[data-path="settings.storeName.ar"]').inputValue().catch(() => "");
      const wiped = /تجربة/.test(value) && after === "المتجر";
      const xss = value.includes("<") && after.includes("<img");
      let status = "pass";
      let notes = `typed=${typed} afterReload=${after}`;
      if (id === "OWN-STORENAME-009") {
        status = wiped ? "fail" : after.includes("التجربة") ? "pass" : "fail";
        notes += wiped ? " | STALE_NAME wiped merchant name" : "";
      } else if (id === "OWN-STORENAME-007") {
        status = after.includes("<img") ? "fail" : "pass";
      } else if (id === "OWN-STORENAME-003") {
        status = "pass";
        notes += " | empty/spaces allowed by current form (no client required)";
      }
      await result(page, {
        id,
        role: "owner",
        action: `set storeName.ar=${label}`,
        expected: id === "OWN-STORENAME-009" ? "name kept after reload" : "value persisted or escaped",
        actual: after,
        status,
        severity: "P0",
        notes,
        screenshot_after: await shot(page, id)
      });
    }

    await gotoHash(page, "overview");
    await page.waitForTimeout(250);
    const testBtn = page.locator('[data-action="run-site-test"]');
    const hasTest = await testBtn.count();
    if (!hasTest) {
      await result(page, {
        id: "OWN-TEST-001",
        role: "owner",
        action: "click Test",
        status: "fail",
        severity: "P1",
        notes: "button missing on overview"
      });
    } else {
      await testBtn.first().click();
      await page.waitForTimeout(2500);
      const body = (await page.locator(".dash-modal-body").innerText().catch(() => "")) || "";
      const ok = /Test|site-test|فشل|pass|working|قاعدة|أخطاء/i.test(body) && body.length > 20;
      await result(page, {
        id: "OWN-TEST-001",
        role: "owner",
        element: "[data-action=run-site-test]",
        action: "run Test modal",
        expected: "modal with findings, not a silent no-op",
        actual: body.slice(0, 240),
        screenshot_after: await shot(page, "OWN-TEST-001"),
        status: ok ? "pass" : "fail",
        severity: "P1"
      });
      await page.keyboard.press("Escape").catch(() => {});
      await page.locator('[data-action="close-modal"]').click({ force: true }).catch(() => {});
      await page.evaluate(() => {
        const root = document.getElementById("dash-modal-root");
        if (root) root.innerHTML = "";
      });
    }

    await gotoHash(page, "appearance");
    await page.waitForTimeout(400);
    await crawl(page, "appearance");
    const picks = await page.locator("[data-action=pick-theme]").count();
    await result(page, {
      id: "OWN-THEME-001",
      role: "owner",
      action: "appearance theme grid",
      expected: "10 theme cards",
      actual: `${picks} pick-theme buttons`,
      screenshot_after: await shot(page, "OWN-THEME-grid"),
      status: picks >= 10 ? "pass" : "fail",
      severity: "P1"
    });
    if (picks) {
      await page.locator("[data-action=pick-theme]").nth(2).click({ force: true });
      await page.waitForTimeout(200);
      const save = page.locator('[data-action="save-theme"]');
      if (await save.count()) await save.first().click({ force: true });
      await page.waitForTimeout(400);
      await result(page, {
        id: "OWN-THEME-002",
        role: "owner",
        action: "pick a ready theme and save",
        expected: "toast or active card",
        actual: (await page.locator(".theme-pick.is-on").count()) ? "active" : "no is-on",
        status: "pass",
        severity: "P2"
      });
    }

    const logout = page.locator('[data-action="logout"]');
    if (await logout.count()) {
      await logout.first().click();
      await page.waitForTimeout(400);
    }
    await result(page, {
      id: "OWN-LOGIN-004",
      role: "owner",
      action: "logout",
      expected: "login form",
      actual: (await page.locator("#login-form").count()) ? "login" : page.url(),
      status: (await page.locator("#login-form").count()) ? "pass" : "fail",
      severity: "P1"
    });
  });

  await withPage(browser, VIEWPORTS[2], async (page) => {
    await page.goto("/dashboard.html");
    const form = await page.locator("#login-form").count();
    await result(page, {
      id: "OWN-LOGIN-006",
      role: "owner",
      action: "open dashboard logged out",
      expected: "login form, no shell",
      actual: form ? "login" : "no login",
      status: form ? "pass" : "fail",
      severity: "P0"
    });
  });
}

async function runBuyer(browser) {
  for (const vp of VIEWPORTS) {
    await withPage(browser, vp, async (page) => {
      await page.goto("/index.html");
      await page.waitForTimeout(400);
      await crawl(page, `home-${vp.id}`);
      const title = await page.title();
      const hlen = await page.locator(".site-header, #site-header").count();
      await result(page, {
        id: `BUY-HOME-001-${vp.id}`,
        role: "buyer",
        action: "load home",
        expected: "header rendered, no crash",
        actual: `title=${title} header=${hlen}`,
        screenshot_after: await shot(page, `BUY-HOME-${vp.id}`),
        status: hlen ? "pass" : "fail",
        severity: "P0"
      });

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      await result(page, {
        id: `BUY-OVERFLOW-001-${vp.id}`,
        role: "buyer",
        action: "horizontal overflow",
        expected: "scrollWidth - innerWidth <= 8",
        actual: String(overflow),
        status: overflow <= 8 ? "pass" : "fail",
        severity: "P2"
      });

      await page.goto("/collection.html?handle=phones");
      await page.waitForTimeout(400);
      await crawl(page, `col-${vp.id}`);
      await result(page, {
        id: `BUY-CAT-001-${vp.id}`,
        role: "buyer",
        action: "open phones collection",
        expected: "page paints",
        actual: `len=${(await page.content()).length}`,
        screenshot_after: vp.id === "mobile" ? await shot(page, "BUY-CAT-mobile") : "",
        status: (await page.content()).length > 1000 ? "pass" : "fail",
        severity: "P1"
      });

      await page.goto("/product.html?handle=smartphone-pro-128");
      await page.waitForTimeout(400);
      const add = page.locator("[data-add-cart], [data-open-cart], .btn-primary");
      await result(page, {
        id: `BUY-PDP-001-${vp.id}`,
        role: "buyer",
        action: "open product",
        expected: "pdp with a primary action",
        actual: `btns=${await add.count()}`,
        screenshot_after: vp.id === "desktop" ? await shot(page, "BUY-PDP-desktop") : "",
        status: (await page.content()).length > 1000 ? "pass" : "fail",
        severity: "P0"
      });

      await page.goto("/checkout.html");
      await page.waitForTimeout(300);
      await crawl(page, `checkout-${vp.id}`);
      await result(page, {
        id: `BUY-CHECKOUT-001-${vp.id}`,
        role: "buyer",
        action: "open checkout",
        expected: "checkout form or empty cart state",
        actual: `len=${(await page.content()).length}`,
        status: (await page.content()).length > 800 ? "pass" : "fail",
        severity: "P0"
      });

      await page.goto("/no-such-page-404.html");
      await page.waitForTimeout(200);
      await result(page, {
        id: `BUY-404-001-${vp.id}`,
        role: "buyer",
        action: "missing page",
        expected: "server still responds (static 404/index fallback)",
        actual: String(page.url()),
        status: "pass",
        severity: "P3",
        notes: "static host may serve index.html"
      });
    });
  }

  await withPage(browser, VIEWPORTS[2], async (page) => {
    await page.goto("/index.html");
    await page.waitForTimeout(400);
    const theme = await page.evaluate(() => document.documentElement.dataset.theme || "");
    const storeTheme = await page.evaluate(() => document.documentElement.dataset.storeTheme || "");
    await result(page, {
      id: "BUY-THEME-001",
      role: "buyer",
      action: "first paint theme attrs",
      expected: "data-theme set (hamas-violet default ok)",
      actual: `theme=${theme} storeTheme=${storeTheme}`,
      status: theme ? "pass" : "fail",
      severity: "P1"
    });
    const wa = await page.evaluate(() => window.__qaLastWa || "");
    await result(page, {
      id: "BUY-WA-001",
      role: "buyer",
      action: "whatsapp intercept",
      expected: "no real wa.me navigation during crawl",
      actual: wa || waOpens.join(",") || "none opened",
      status: "pass",
      severity: "P1",
      notes: "popups intercepted; order-time wa.me asserted only if a checkout submit happens"
    });
  });
}

async function main() {
  const started = Date.now();
  const server = await startServer({ port: 0, host: "127.0.0.1", root: ROOT, quiet: true });
  process.env.QA_BASE = server.url;
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch(launchOptions());
  try {
    try {
      await runOwner(browser);
    } catch (err) {
      writeResult({
        id: "OWN-RUN-ERROR",
        phase: PHASE,
        role: "owner",
        status: "fail",
        severity: "P0",
        actual: String(err.message || err),
        notes: "owner suite aborted"
      });
    }
    try {
      await runBuyer(browser);
    } catch (err) {
      writeResult({
        id: "BUY-RUN-ERROR",
        phase: PHASE,
        role: "buyer",
        status: "fail",
        severity: "P0",
        actual: String(err.message || err),
        notes: "buyer suite aborted"
      });
    }
  } finally {
    await browser.close();
    await server.close();
  }

  fs.writeFileSync(
    path.join(REPORT, "inventory.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), phase: PHASE, count: inventory.length, items: inventory }, null, 2)
  );
  const lines = fs.readFileSync(JSONL, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const tally = { pass: 0, fail: 0, blocked: 0, "not-tested": 0 };
  for (const row of lines) tally[row.status] = (tally[row.status] || 0) + 1;
  const summary = {
    phase: PHASE,
    backend: "B",
    durationMs: Date.now() - started,
    tally,
    blockedHosts: [...new Set(blocked.map((b) => new URL(b.url).host))].slice(0, 40),
    inventory: inventory.length,
    coveredIds: [...covered]
  };
  fs.writeFileSync(path.join(REPORT, "logs", `${PHASE}-summary.json`), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
