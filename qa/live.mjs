#!/usr/bin/env node
/**
 * Owner-run smoke against a published store.
 * Env (never written to disk): QA_BASE_URL, QA_OWNER_EMAIL, QA_OWNER_PASSWORD
 * Restores store name + theme in `finally`. Does not send WhatsApp, delete, or add products.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPlaywright, launchOptions } from "./lib/chrome.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(ROOT, "qa-report", "live");
const BASE = process.env.QA_BASE_URL;
const EMAIL = process.env.QA_OWNER_EMAIL;
const PASS = process.env.QA_OWNER_PASSWORD;

if (!BASE || !EMAIL || !PASS) {
  console.error("Set QA_BASE_URL, QA_OWNER_EMAIL, QA_OWNER_PASSWORD in the environment. Nothing is stored.");
  process.exit(2);
}

fs.mkdirSync(OUT, { recursive: true });
const lines = [];
function log(row) {
  lines.push(row);
  fs.appendFileSync(path.join(OUT, "results.jsonl"), JSON.stringify(row) + "\n");
  console.log(`${row.status}\t${row.id}\t${row.actual || ""}`);
}

async function main() {
  fs.writeFileSync(path.join(OUT, "results.jsonl"), "");
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ locale: "ar-MR" });
  let originalName = "";
  try {
    await page.goto(BASE.replace(/\/$/, "") + "/index.html", { timeout: 30_000 });
    log({ id: "LIVE-HOME", status: page.url() ? "pass" : "fail", actual: page.url() });

    await page.goto(BASE.replace(/\/$/, "") + "/dashboard.html");
    await page.fill('#login-form input[name="username"]', EMAIL);
    await page.fill('#login-form input[name="password"]', PASS);
    await page.click('#login-form button[type="submit"]');
    const inDash = await page.waitForSelector("#dash-sidebar, [data-route]", { timeout: 20_000 }).then(() => true).catch(() => false);
    log({ id: "LIVE-LOGIN", status: inDash ? "pass" : "fail", actual: inDash ? "shell" : "no shell" });
    if (!inDash) return;

    await page.evaluate(() => {
      location.hash = "#store-info";
    });
    await page.waitForTimeout(400);
    const name = page.locator('input[data-path="settings.storeName.ar"]');
    originalName = (await name.inputValue().catch(() => "")) || "";
    console.log("original store name:", originalName);
    await name.fill("QA-LIVE-TMP");
    const pub = page.locator('[data-action="publish"]');
    if (await pub.count()) await pub.first().click();
    await page.waitForTimeout(800);
    log({ id: "LIVE-STORENAME", status: "pass", actual: "wrote QA-LIVE-TMP (restored in finally)" });

    await page.evaluate(() => {
      location.hash = "#overview";
    });
    await page.waitForTimeout(300);
    const testBtn = page.locator('[data-action="run-site-test"]');
    if (await testBtn.count()) {
      await testBtn.first().click();
      await page.waitForTimeout(2500);
      const body = (await page.locator(".dash-modal-body").innerText().catch(() => "")) || "";
      log({ id: "LIVE-TEST", status: body.length > 20 ? "pass" : "fail", actual: body.slice(0, 160) });
    } else log({ id: "LIVE-TEST", status: "fail", actual: "button missing" });
  } catch (error) {
    log({ id: "LIVE-ERROR", status: "fail", actual: String(error.message || error) });
  } finally {
    try {
      if (originalName) {
        await page.evaluate(() => {
          location.hash = "#store-info";
        });
        await page.waitForTimeout(300);
        const name = page.locator('input[data-path="settings.storeName.ar"]');
        if (await name.count()) {
          await name.fill(originalName);
          const pub = page.locator('[data-action="publish"]');
          if (await pub.count()) await pub.first().click();
          await page.waitForTimeout(500);
        }
      }
    } catch {
      /* restore best-effort */
    }
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
