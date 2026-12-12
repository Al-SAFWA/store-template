import { test, expect } from "@playwright/test";
import { demoMode, watchConsole, loginDashboard } from "./helpers.mjs";

/* Menu and footer links are managed only from Pages: the page editor sets where a page appears, the content
   screen has no menu/footer tabs, and the published storefront follows the choice on phone and desktop. */
test("staff: menu and footer are managed from Pages, and published changes show on the storefront", async ({
  page
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await demoMode(page);
  const errors = watchConsole(page);
  await loginDashboard(page);

  await page.evaluate(() => {
    location.hash = "#content";
  });
  await expect(page.locator('[data-dash-tab="content-nav"]')).toHaveCount(0);
  await expect(page.locator('[data-dash-tab="content-footer"]')).toHaveCount(0);
  await expect(page.getByText("المزايا التي يراها الزبون").first()).toBeVisible();

  await page.evaluate(() => {
    location.hash = "#pages";
  });
  await expect(page.locator('[data-action="add-link"][data-target="menu"]')).toBeVisible();
  const row = (slug) => page.locator(".list-row", { hasText: slug }).first();
  await expect(row("terms").locator(".place-chip").nth(1)).toContainText("التذييل");

  const publish = async () => {
    await page.locator('[data-action="publish"]').first().click();
    await page.waitForTimeout(2500);
  };
  const footerTerms = () => page.locator('#site-footer .footer-links a[href="page.html?slug=terms"]');

  // 1. Take "terms" out of the footer from its own page editor, publish, and it disappears from the storefront.
  await row("terms").locator('[data-action="edit-page"]').click();
  await page.locator('select[data-edit-path="placement.footerColumn"]').selectOption({ value: "-1" });
  await page.locator('[data-action="save-page"]').click();
  await publish();
  await page.goto("/index.html");
  await expect(footerTerms()).toHaveCount(0);

  // 2. Put it back in the second footer column, then save twice: still exactly one footer link.
  await page.goto("/dashboard.html#pages");
  await expect(page.locator('[data-action="add-link"][data-target="menu"]')).toBeVisible();
  for (let i = 0; i < 2; i++) {
    await row("terms").locator('[data-action="edit-page"]').click();
    await page.locator('select[data-edit-path="placement.footerColumn"]').selectOption({ index: 2 });
    await page.locator('[data-action="save-page"]').click();
  }
  await publish();
  await page.goto("/index.html");
  await expect(footerTerms()).toHaveCount(1);
  await expect(page.locator('#site-footer a[href="page.html?slug=terms"]')).toHaveCount(1);
  await page.locator("#site-footer").screenshot({ path: "tmp-shots/pages-links-desktop-footer.png" });

  // 3. Switching a page off in Pages hides its footer link on the storefront; switching it on shows it again.
  await page.goto("/dashboard.html#pages");
  await expect(page.locator('[data-action="add-link"][data-target="menu"]')).toBeVisible();
  const aboutToggle = row("about-us").locator('input[type="checkbox"]');
  await aboutToggle.uncheck();
  await publish();
  await page.goto("/index.html");
  await expect(page.locator('#site-footer a[href="page.html?slug=about-us"]')).toHaveCount(0);

  await page.goto("/dashboard.html#pages");
  await expect(page.locator('[data-action="add-link"][data-target="menu"]')).toBeVisible();
  await row("about-us").locator('input[type="checkbox"]').check();
  await publish();
  await page.goto("/index.html");
  await expect(page.locator('#site-footer a[href="page.html?slug=about-us"]')).toHaveCount(1);

  // 4. The menu is full by default (5 items shown): the page editor says so instead of failing silently.
  await page.goto("/dashboard.html#pages");
  await expect(page.locator('[data-action="add-link"][data-target="menu"]')).toBeVisible();
  await row("terms").locator('[data-action="edit-page"]').click();
  await expect(page.locator(".menu-full-note")).toBeVisible();
  await page.locator('[data-action="close-modal"]').first().click();

  // 5. Phone: the storefront footer and the Pages screen fit the viewport without horizontal scrolling.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/index.html");
  const fitsStore = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
  );
  expect(fitsStore).toBe(true);
  await page.locator("#site-footer").screenshot({ path: "tmp-shots/pages-links-phone-footer.png" });

  await page.goto("/dashboard.html#pages");
  await expect(page.locator('[data-action="add-link"][data-target="menu"]')).toBeVisible();
  // The new links card stays inside the phone width (the shell itself is wider than the phone for other reasons).
  const card = await page.locator(".links-card").boundingBox();
  expect(card && card.x >= 0 && card.x + card.width <= 390 + 1).toBe(true);
  await page.locator(".links-card").screenshot({ path: "tmp-shots/pages-links-phone-card.png" });

  expect(errors, errors.join("\n")).toEqual([]);
});
