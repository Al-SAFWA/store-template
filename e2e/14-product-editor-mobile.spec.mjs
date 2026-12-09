import { test, expect } from "@playwright/test";
import { demoMode, watchConsole, loginDashboard } from "./helpers.mjs";

const PHONES = [320, 360, 390, 412];

async function openNewProduct(page) {
  await page.evaluate(() => {
    location.hash = "#products";
  });
  await page.click('[data-action="add-product"]');
  const modal = page.locator(".dash-modal");
  await expect(modal).toBeVisible();
  return modal;
}

async function assertNoHorizontalOverflow(page) {
  const metrics = await page.evaluate(() => {
    const modal = document.querySelector(".dash-modal");
    const html = document.documentElement;
    return {
      htmlScroll: html.scrollWidth,
      inner: window.innerWidth,
      modalScroll: modal ? modal.scrollWidth : 0,
      modalClient: modal ? modal.clientWidth : 0
    };
  });
  expect(
    metrics.htmlScroll,
    `html.scrollWidth ${metrics.htmlScroll} > innerWidth ${metrics.inner}`
  ).toBeLessThanOrEqual(metrics.inner + 1);
  expect(
    metrics.modalScroll,
    `modal.scrollWidth ${metrics.modalScroll} > clientWidth ${metrics.modalClient}`
  ).toBeLessThanOrEqual(metrics.modalClient + 1);
}

test("new-product modal fits phone widths without horizontal scroll", async ({ page }) => {
  test.setTimeout(60_000);
  await demoMode(page);
  const errors = watchConsole(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await loginDashboard(page);

  for (const width of PHONES) {
    await page.setViewportSize({ width, height: 844 });
    const modal = await openNewProduct(page);
    await assertNoHorizontalOverflow(page);
    await expect(modal.locator(".dash-modal-head h3")).toBeVisible();
    await expect(modal.locator('[data-edit-path="title.ar"]')).toBeVisible();
    await expect(modal.locator('[data-edit-path="collections.0"]')).toBeVisible();
    await expect(modal.locator('[data-pe-price="0"]')).toBeVisible();
    await expect(modal.locator('[data-pe-value="0"]')).toBeVisible();
    await expect(modal.locator(".pe-add-img")).toBeVisible();
    await expect(modal.locator(".pe-chip").first()).toBeVisible();
    await expect(page.locator('[data-action="save-editor"]')).toBeVisible();
    await expect(page.locator('[data-action="close-modal"]').first()).toBeVisible();
    await expect(page.locator('[data-action="close-modal"]').first()).toBeInViewport();
    await expect(page.locator('[data-action="save-editor"]')).toBeInViewport();

    await modal.locator(".dash-modal-body").evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const visibility = modal.locator('[data-edit-path="active"]');
    await expect(visibility).toBeVisible();
    const covered = await visibility.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const foot = document.querySelector(".dash-modal-foot");
      const f = foot ? foot.getBoundingClientRect() : { top: Infinity };
      return r.bottom <= f.top + 1;
    });
    expect(covered, `section 5 sits under the footer at ${width}px`).toBe(true);

    await page.locator('[data-action="close-modal"]').first().click();
    await expect(modal).toHaveCount(0);
  }

  await page.setViewportSize({ width: 768, height: 1024 });
  await openNewProduct(page);
  await assertNoHorizontalOverflow(page);
  await page.locator('[data-action="close-modal"]').first().click();

  await page.setViewportSize({ width: 1280, height: 800 });
  await openNewProduct(page);
  await assertNoHorizontalOverflow(page);
  expect(errors, errors.join("\n")).toEqual([]);
});

test("empty price step is hidden for variants and returns for simple products", async ({ page }) => {
  await demoMode(page);
  await loginDashboard(page);
  const modal = await openNewProduct(page);
  const priceStep = modal.locator("[data-pe-base-field]").locator("xpath=../..");
  await expect(priceStep).toBeHidden();
  await expect(modal.locator(".pe-section")).toBeVisible();
  await modal.locator('[data-edit-path="collections.0"]').selectOption("accessories");
  await modal.locator("[data-pe-has-choices]").uncheck({ force: true });
  await expect(priceStep).toBeVisible();
  await expect(modal.locator('[data-edit-path="price"]')).toBeVisible();
  await expect(modal.locator('[data-edit-path="compare"]')).toBeVisible();
  await modal.locator("[data-pe-has-choices]").check({ force: true });
  await expect(priceStep).toBeHidden();
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(priceStep).toBeHidden();
  await assertNoHorizontalOverflow(page);
});

test("reopening the editor never multiplies actions", async ({ page }) => {
  await demoMode(page);
  const errors = watchConsole(page);
  await loginDashboard(page);
  for (let i = 0; i < 3; i += 1) {
    const modal = await openNewProduct(page);
    await expect(modal.locator("[data-pe-value]")).toHaveCount(1);
    await modal.locator("[data-pe-add-row]").click();
    await expect(modal.locator("[data-pe-value]")).toHaveCount(2);
    await modal.locator("[data-pe-remove-row]").last().click();
    await expect(modal.locator("[data-pe-value]")).toHaveCount(1);
    await modal.locator('[data-pe-color="Black"]').click();
    await expect(modal.locator('[data-pe-color="Black"]')).toHaveClass(/\bon\b/);
    await page.locator('[data-action="close-modal"]').first().click();
    await expect(modal).toHaveCount(0);
  }
  expect(errors, errors.join("\n")).toEqual([]);
});
