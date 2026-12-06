import { test, expect } from "@playwright/test";
import { demoMode, watchConsole, loginDashboard } from "./helpers.mjs";

/* Manager edits: the trust-strip settings live on the Homepage (last tab), the old "content" route redirects there,
   the identity page shows the three brand images in one row without path fields, and a published change reaches the
   storefront. */

test("staff: the old content route opens the homepage trust tab, and the sidebar no longer lists it", async ({
  page
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = watchConsole(page);
  await demoMode(page);
  await loginDashboard(page);

  await page.evaluate(() => {
    location.hash = "#content";
  });
  await expect(page).toHaveURL(/#homepage$/);
  await expect(page.locator(".dash-tabs button.active")).toHaveText("شريط الثقة");
  await expect(page.getByText("المزايا التي يراها الزبون").first()).toBeVisible();
  await expect(page.locator(".dash-nav").getByText("القائمة والتذييل")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("staff: identity logos sit in one row at 360px with upload buttons and no path fields", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const errors = watchConsole(page);
  await demoMode(page);
  await loginDashboard(page);
  await page.evaluate(() => {
    location.hash = "#appearance";
  });
  const tiles = page.locator(".logo-tile");
  await expect(tiles).toHaveCount(3);
  await expect(page.locator(".logo-tiles input[data-path]")).toHaveCount(0);
  const tops = await tiles.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  await expect(page.locator(".logo-tile .upload-btn")).toHaveCount(3);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("staff: a free-delivery switch and a return-days value saved, then published, show on the storefront", async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = watchConsole(page);
  await demoMode(page);
  await loginDashboard(page);
  await page.evaluate(() => {
    location.hash = "#homepage";
  });
  await page.getByRole("button", { name: "شريط الثقة" }).click();

  await page.locator('[data-path="settings.siteSettings.free_delivery_enabled.value"]').evaluate((el) => el.click());
  await page.fill('[data-path="settings.siteSettings.return_days.value"]', "14");
  await page.locator('[data-action="save-draft"]').first().click();
  await page.waitForTimeout(1200);
  await page.locator('[data-action="publish"]').first().click();
  await page.waitForTimeout(2500);

  const store = await page.context().newPage();
  await store.goto("/index.html");
  await expect(store.locator("[class*=trust]").filter({ hasText: "إرجاع خلال 14 أيام" }).first()).toBeVisible();
  // The free-delivery pills and trust list follow the switch. The announcement bar is separate merchant copy.
  await expect(store.locator(".trust-list, .hero-pills").getByText("توصيل مجاني داخل نواكشوط")).toHaveCount(0);
  expect(errors).toEqual([]);
});
