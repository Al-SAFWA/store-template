import fs from "node:fs";
import { test, expect } from "@playwright/test";
import { demoMode, watchConsole, loginDashboard } from "./helpers.mjs";

test("staff: settings tabs, responsive layout, self-hosted fonts, and backup actions work in the dashboard", async ({
  page
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await demoMode(page);
  const errors = watchConsole(page);
  const remoteFontRequests = [];
  page.on("request", (request) => {
    if (/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//.test(request.url())) remoteFontRequests.push(request.url());
  });
  await loginDashboard(page);
  const pinnedSettings = page.locator('.dash-nav-pinned a[data-route="settings"]');
  await expect(pinnedSettings).toBeVisible();
  await pinnedSettings.click();
  await expect(page.locator(".settings-page")).toBeVisible();
  await expect(pinnedSettings).toHaveClass(/active/);
  await expect(page.locator(".settings-summary > div")).toHaveCount(4);

  const fontCoverage = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load("500 14px Cairo", "إعدادات المتجر"),
      document.fonts.load("500 14px Cairo", "Paramètres de la boutique")
    ]);
    return {
      arabic: document.fonts.check("500 14px Cairo", "إعدادات المتجر"),
      latin: document.fonts.check("500 14px Cairo", "Paramètres de la boutique")
    };
  });
  expect(fontCoverage).toEqual({ arabic: true, latin: true });

  const panels = {
    seo: { title: "الظهور والتحليلات", fields: '[data-path="settings.seo.title.ar"]' },
    whatsapp: { title: "رسائل الطلبات", fields: '[data-path="settings.whatsapp"]' },
    security: { title: "إدارة الطلبات والمخزون", fields: "[data-blocklist]" },
    advanced: { title: "البيانات والنسخ الاحتياطي", fields: '[data-action="backup-export"]' }
  };
  for (const [name, expected] of Object.entries(panels)) {
    const tab = page.locator(`#settings-tab-${name}`);
    const panel = page.locator(`#settings-panel-${name}`);
    await tab.click();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expect(panel).toHaveAttribute("aria-hidden", "false");
    await expect(panel.locator(".settings-panel-intro h3")).toHaveText(expected.title);
    await expect(panel.locator(expected.fields).first()).toBeVisible();
    for (const [otherName] of Object.entries(panels)) {
      if (otherName === name) continue;
      await expect(page.locator(`#settings-tab-${otherName}`)).toHaveAttribute("aria-pressed", "false");
      await expect(page.locator(`#settings-panel-${otherName}`)).toHaveAttribute("aria-hidden", "true");
    }
  }

  // A live security preference and the currency selector both update the actual store state.
  await page.locator("#settings-tab-security").click();
  const stockToggle = page.locator('#settings-panel-security [data-path="settings.autoHideOutOfStock"]');
  const readDraftStockPreference = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("restore_draft_v1") || "{}").settings?.autoHideOutOfStock);
  const originalStockPreference = await page.evaluate(() => window.RESTORE.state.settings.autoHideOutOfStock);
  await stockToggle.click();
  await expect.poll(readDraftStockPreference).toBe(!originalStockPreference);
  await stockToggle.click();
  await expect.poll(readDraftStockPreference).toBe(originalStockPreference);

  await page.locator("#settings-tab-advanced").click();
  const currency = page.locator("[data-currency-mode]");
  await currency.selectOption("old");
  await expect.poll(() => page.evaluate(() => window.RESTORE.getCurrencyMode())).toBe("old");
  await currency.selectOption("new");
  await expect.poll(() => page.evaluate(() => window.RESTORE.getCurrencyMode())).toBe("new");

  // The visible export button downloads a valid JSON file, and import preview/apply/undo all work end to end.
  const downloadPromise = page.waitForEvent("download");
  await page.locator('[data-action="backup-export"]').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^restore-backup-\d{4}-\d{2}-\d{2}-\d{4}\.json$/);
  const downloadedFile = await download.path();
  const downloadedDoc = JSON.parse(fs.readFileSync(downloadedFile, "utf8"));
  expect(downloadedDoc.format).toBe("restore-backup");

  const beforeName = await page.evaluate(() => window.RESTORE.state.settings.storeName);
  const backupText = await page.evaluate(() => window.RESTORE.backupExport().text);
  const changedBackup = JSON.parse(backupText);
  changedBackup.data.settings.storeName = { ar: "متجر تجربة الاستيراد", fr: "Boutique test import" };
  const chooserPromise = page.waitForEvent("filechooser");
  await page.locator('[data-action="backup-import"]').click();
  const chooser = await chooserPromise;
  await chooser.setFiles({
    name: "ui-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(changedBackup))
  });
  const applyButton = page.locator('[data-action="backup-apply"][data-id="replace"]');
  await expect(applyButton).toBeVisible();
  await applyButton.click();
  await expect
    .poll(() => page.evaluate(() => window.RESTORE.state.settings.storeName))
    .toEqual(changedBackup.data.settings.storeName);
  await page.locator('[data-action="backup-undo"]').click();
  await expect.poll(() => page.evaluate(() => window.RESTORE.state.settings.storeName)).toEqual(beforeName);

  // Check the actual column counts at wide, tablet, and phone widths, not only the stylesheet declarations.
  for (const [width, expectedColumns] of [
    [1440, 4],
    [1024, 2],
    [768, 2],
    [390, 1],
    [320, 1]
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => {
      const tabs = document.querySelector(".settings-tabs");
      return {
        columns: getComputedStyle(tabs).gridTemplateColumns.split(" ").length,
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        tabBounds: [...tabs.querySelectorAll("button")].map((button) => {
          const rect = button.getBoundingClientRect();
          return { left: rect.left, right: rect.right, width: rect.width };
        })
      };
    });
    expect(layout.columns, `tab columns at ${width}px`).toBe(expectedColumns);
    expect(layout.document, `no horizontal overflow at ${width}px`).toBeLessThanOrEqual(layout.viewport);
    expect(layout.tabBounds.every((rect) => rect.width > 0 && rect.left >= 0 && rect.right <= width + 1)).toBe(true);
  }

  expect(remoteFontRequests).toEqual([]);
  expect(errors, errors.join("\n")).toEqual([]);
});

test("shopper: footer social buttons are high-contrast on the storefront", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await demoMode(page);
  await page.goto("/index.html");
  const socials = page.locator(".footer .footer-bottom-links .socials a");
  await expect(socials.first()).toBeVisible();
  const count = await socials.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i += 1) {
    const style = await socials.nth(i).evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, background: cs.backgroundColor };
    });
    expect(style.color).toBe("rgb(255, 255, 255)");
    expect(style.background).toBe("rgb(29, 21, 48)");
  }
});

test("shopper: product gallery sticks through product details, releases at section end, and becomes static on mobile", async ({
  page
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await demoMode(page);
  const errors = watchConsole(page);
  await page.goto("/index.html");
  const handle = await page.evaluate(
    () => window.RESTORE.state.products.find((product) => product.active && product.stock > 0)?.handle
  );
  expect(handle).toBeTruthy();
  await page.goto(`/product.html?handle=${handle}`);
  await expect(page.locator("#product-info h1")).toBeVisible();
  const gallery = page.locator(".gallery");
  await expect(gallery).toBeVisible();

  await page.evaluate(() => scrollTo(0, 250));
  const stickyState = await gallery.evaluate((element) => ({
    position: getComputedStyle(element).position,
    top: element.getBoundingClientRect().top,
    imageFit: getComputedStyle(element.querySelector(".gallery-main img")).objectFit
  }));
  expect(stickyState.position).toBe("sticky");
  expect(stickyState.top).toBeGreaterThanOrEqual(170);
  expect(stickyState.top).toBeLessThanOrEqual(178);
  expect(stickyState.imageFit).toBe("contain");

  const faqY = await page.locator(".product-faq").evaluate((element) => element.getBoundingClientRect().top + scrollY);
  await page.evaluate((y) => scrollTo(0, y), faqY);
  const boundaryState = await page.evaluate(() => {
    const media = document.querySelector(".gallery").getBoundingClientRect();
    const parent = document.querySelector(".product-layout").getBoundingClientRect();
    return { mediaBottom: media.bottom, parentBottom: parent.bottom };
  });
  expect(boundaryState.mediaBottom).toBeLessThanOrEqual(boundaryState.parentBottom + 1);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo(0, 250));
  const mobileState = await page.evaluate(() => ({
    position: getComputedStyle(document.querySelector(".gallery")).position,
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    imageFit: getComputedStyle(document.querySelector(".gallery-main img")).objectFit
  }));
  expect(mobileState.position).toBe("static");
  expect(mobileState.document).toBeLessThanOrEqual(mobileState.viewport);
  expect(mobileState.imageFit).toBe("contain");
  expect(errors, errors.join("\n")).toEqual([]);
});
