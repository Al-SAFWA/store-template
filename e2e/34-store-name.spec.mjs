import { test, expect } from "@playwright/test";
import { demoMode, loginDashboard } from "./helpers.mjs";

test("merchant names survive publishing, reload and a fresh remote visitor", async ({ page, browser }) => {
  await demoMode(page);
  await loginDashboard(page);
  await page.evaluate(() => {
    location.hash = "#store-info";
  });
  const input = page.locator('[data-path="settings.storeName.ar"]');
  await expect(input).toBeVisible();
  for (const name of ["المرابطون", "تجربة", "المرابطون المجددة"]) {
    await input.fill(name);
    await page.locator('[data-action="publish"]').first().click();
    await expect(input).toHaveValue(name);
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem("restore_state_v1")));
    expect(state.settings.storeName.ar).toBe(name);
  }
  await input.fill("المرابطون");
  await page.locator('[data-action="publish"]').first().click();
  await expect(input).toHaveValue("المرابطون");
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem("restore_state_v1")));
  expect(state.settings.storeName.ar).toBe("المرابطون");
  await page.goto("/index.html");
  await expect(page.locator(".header-top .logo")).toContainText("المرابطون");
  await page.reload();
  await expect(page.locator(".header-top .logo")).toContainText("المرابطون");

  const context = await browser.newContext();
  const visitor = await context.newPage();
  await visitor.route("**/assets/js/config.js", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace('supabaseUrl: ""', 'supabaseUrl: "https://test.supabase.co"')
      .replace('supabaseAnonKey: ""', 'supabaseAnonKey: "test-anon"')
      .replace('mode: "auto"', 'mode: "supabase"');
    await route.fulfill({ response, body });
  });
  await visitor.route("https://test.supabase.co/**", async (route) => {
    const rows = route.request().url().includes("/rest/v1/restore_state")
      ? [{ id: "main", data: state, updated_at: new Date().toISOString() }]
      : [];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(rows)
    });
  });
  await visitor.goto("/index.html");
  await expect(visitor.locator(".header-top .logo")).toContainText("المرابطون");
  await context.close();
});
