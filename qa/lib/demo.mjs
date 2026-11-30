import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** Force local demo config without touching files on disk. */
export async function demoMode(page) {
  const original = fs.readFileSync(path.join(ROOT, "assets/js/config.js"), "utf8");
  const patched = original.replace(/mode:\s*"[^"]*"/, 'mode: "local"').replace(/demoEnabled:\s*false/, "demoEnabled: true");
  await page.route("**/assets/js/config.js", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: patched })
  );
}

export async function isolateNetwork(page, blocked) {
  await page.route(/https?:\/\//, async (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/i.test(url)) return route.continue();
    blocked.push({ url, type: route.request().resourceType() });
    return route.abort();
  });
}

function origin(page) {
  return process.env.QA_BASE || "http://127.0.0.1:8100";
}

export async function loginOwner(page) {
  await page.goto(origin(page) + "/dashboard.html");
  await page.waitForSelector('#login-form input[name="username"]', { timeout: 15_000 });
  await page.fill('#login-form input[name="username"]', "owner");
  await page.fill('#login-form input[name="password"]', "Owner#12345");
  await page.click('#login-form button[type="submit"]');
  const pw = page.locator("#password-form");
  if (await pw.isVisible({ timeout: 2500 }).catch(() => false)) {
    await pw.locator('input[name="current"]').fill("Owner#12345");
    await pw.locator('input[name="next"]').fill("Owner#123456");
    await pw.locator('input[name="confirm"]').fill("Owner#123456");
    const wa = pw.locator('input[name="whatsapp"]');
    if (await wa.count()) await wa.fill("22246000000");
    await pw.locator('button[type="submit"]').click();
  }
  await page.waitForSelector("#dash-sidebar, [data-route]", { timeout: 12_000, state: "attached" });
}

export async function gotoHash(page, route) {
  await page.evaluate((r) => {
    location.hash = "#" + r;
  }, route);
  await page.waitForTimeout(200);
}
