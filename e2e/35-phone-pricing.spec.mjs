import { test, expect } from "@playwright/test";
import { demoMode, loginDashboard } from "./helpers.mjs";

// Keep checkout tests independent of the real time and store closing minute.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-08T12:00:00Z"));
});
const money = (text) => Number(String(text).replace(/[^\d]/g, ""));

test("phone capacity prices, optional discounts and colour stock survive publish and order", async ({ page }) => {
  await demoMode(page);
  await loginDashboard(page);
  await page.evaluate(() => {
    location.hash = "#products";
  });
  await page.click('[data-action="add-product"]');
  const modal = page.locator(".dash-modal");
  await modal.locator('[data-edit-path="title.ar"]').fill("هاتف اختبار");
  await modal.locator('[data-edit-path="collections.0"]').selectOption("phones");
  await modal.locator(".pe-more > summary").click();
  await modal.locator('[data-edit-path="title.fr"]').fill("Phone Price Test");
  await expect(modal.locator('[data-edit-path="type"]')).toHaveCount(0);
  await expect(modal.locator("[data-pe-has-choices]")).toBeDisabled();
  await page.click('[data-action="save-editor"]');
  await expect(modal).toBeVisible();
  await modal.locator('[data-pe-color="Black"]').click();
  await modal.locator('[data-pe-color="White"]').click();
  await modal.locator('[data-pe-value="0"]').fill("128 GB");
  await modal.locator('[data-pe-price="0"]').fill("90000");
  await modal.locator('[data-pe-compare="0"]').fill("120000");
  await modal.locator("[data-pe-add-row]").click();
  await modal.locator('[data-pe-value="1"]').fill("256 GB");
  await modal.locator('[data-pe-price="1"]').fill("110000");
  await modal.locator('[data-pe-grid="Black|128 GB"]').fill("3");
  await modal.locator('[data-pe-grid="White|128 GB"]').fill("1");
  await modal.locator('[data-pe-grid="Black|256 GB"]').fill("1");
  await modal.locator('[data-pe-grid="White|256 GB"]').fill("2");
  await expect(modal.locator('[data-pe-stock="0"]')).toHaveValue("4");
  await expect(modal.locator('[data-pe-stock="1"]')).toHaveValue("3");
  await page.click('[data-action="save-editor"]');
  await expect(modal).toHaveCount(0);
  await page.click('[data-action="publish"]');
  const confirm = page.locator('[data-action="confirm-publish"]');
  if (await confirm.isVisible({ timeout: 1500 }).catch(() => false)) await confirm.click();
  const product = await page.evaluate(() => window.RESTORE.state.products.find((p) => p.title?.ar === "هاتف اختبار"));
  expect(product.price).toBe(90000);
  expect(product.optionComparePrices).toEqual({ "128 GB": 120000, "256 GB": 0 });
  expect(product.variants.map((v) => v.price)).toEqual([90000, 90000, 110000, 110000]);
  expect(product.variants.map((v) => v.stock)).toEqual([3, 1, 1, 2]);
  await page.reload();
  await page.evaluate(() => {
    location.hash = "#products";
  });
  const index = await page.evaluate(
    (h) => window.RESTORE.state.products.findIndex((p) => p.handle === h),
    product.handle
  );
  await page.locator(`[data-action="edit-product"][data-index="${index}"]`).click();
  await expect(modal.locator('[data-pe-compare="0"]')).toHaveValue("120000");
  await expect(modal.locator('[data-pe-compare="1"]')).toHaveValue("");
  await expect(modal.locator('[data-pe-grid="White|256 GB"]')).toHaveValue("2");
  await page.click('[data-action="save-editor"]');
  await expect(modal).toHaveCount(0);
  await page.goto("/collection.html?handle=all");
  const card = page.locator(`.product-card[data-handle="${product.handle}"]`);
  await expect(card).toBeVisible();
  await expect(card.locator(".card-price")).toContainText(/90[,\s]?000/);
  await expect(card.locator(".card-price")).toContainText(/120[,\s]?000/);
  await page.goto(`/product.html?handle=${product.handle}`);
  const info = page.locator("#product-info");
  expect(money(await info.locator(".price-now").innerText())).toBe(90000);
  expect(money(await info.locator(".price-was").innerText())).toBe(120000);
  await info.locator('[data-opt="Storage"]').nth(1).click();
  expect(money(await info.locator(".price-now").innerText())).toBe(110000);
  await expect(info.locator(".price-was")).toHaveCount(0);
  await info.locator('[data-opt="Color"][data-value="White"]').click();
  await info.locator("[data-add-cart]").click();
  await expect(page.locator(".cart-item")).toContainText(/110[,\s]?000/);
  await expect(page.locator(".cart-item")).toContainText("256 GB");
  await page.goto("/checkout.html");
  await expect(page.locator(".order-summary")).toContainText(/110[,\s]?000/);
  await page.fill("#co-name", "Client Test");
  await page.fill("#co-phone", "22244444869");
  const city = page.locator("#co-city");
  if (await city.count()) await city.selectOption({ index: 0 }).catch(() => {});
  await page.fill("#co-address", "Tevragh Zeina, rue 42");
  await page.click("#place-order");
  await expect(page.locator(".checkout-success")).toBeVisible();
  const order = await page.evaluate(() => window.RESTORE.getOrders()[0]);
  const line = order.items.find((i) => i.handle === product.handle);
  expect(line).toBeTruthy();
  expect(JSON.stringify(line)).toContain("256 GB");
  expect(JSON.stringify(line)).toContain("White");
  expect(JSON.stringify(line)).toContain("110000");
});

test("existing colour-specific variant prices survive an unchanged edit", async ({ page }) => {
  await demoMode(page);
  await loginDashboard(page);
  const handle = await page.evaluate(() => {
    const p = window.RESTORE.state.products[0];
    Object.assign(p, {
      type: "Smartphone",
      price: 90000,
      stock: 2,
      colors: [
        { name: "Black", hex: "#111827" },
        { name: "White", hex: "#ffffff" }
      ],
      options: [
        { name: "Color", values: ["Black", "White"] },
        { name: "Storage", values: ["128 GB"] }
      ],
      variants: [
        {
          id: "black-128",
          color: "Black",
          storage: "128 GB",
          o1: "Black",
          o2: "128 GB",
          price: 90000,
          price_delta: 0,
          stock: 1,
          available: true
        },
        {
          id: "white-128",
          color: "White",
          storage: "128 GB",
          o1: "White",
          o2: "128 GB",
          price: 95000,
          price_delta: 5000,
          stock: 1,
          available: true
        }
      ]
    });
    localStorage.setItem("restore_state_v1", JSON.stringify(window.RESTORE.state));
    return p.handle;
  });
  await page.reload();
  await page.evaluate(() => {
    location.hash = "#products";
  });
  await page.locator('[data-action="edit-product"][data-index="0"]').first().click();
  const modal = page.locator(".dash-modal");
  await expect(modal).toContainText("تختلف الأسعار بين الألوان");
  await page.click('[data-action="save-editor"]');
  await expect(modal).toHaveCount(0);
  const edited = await page.evaluate((h) => window.RESTORE.draft.products.find((p) => p.handle === h), handle);
  const prices = Object.fromEntries(edited.variants.map((v) => [v.color, v.price]));
  expect(prices).toEqual({ Black: 90000, White: 95000 });
});
