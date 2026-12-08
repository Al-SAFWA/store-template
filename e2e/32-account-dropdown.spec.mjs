import { test, expect } from "@playwright/test";
import { demoMode } from "./helpers.mjs";

test("customer account menu works after registration, on reload and on logout", async ({ page }) => {
  await demoMode(page);
  await page.goto("/account.html");
  await page.locator('[data-auth-tab="register"]').click();
  await page.locator("#reg-name").fill("Test Customer");
  await page.locator("#reg-email").fill("customer@example.com");
  await page.locator("#reg-password").fill("Customer#12345");
  await page.locator('#register-form button[type="submit"]').click();
  await expect(page.locator(".account-profile")).toBeVisible();
  const dropdown = page.locator(".account-dropdown");
  const toggle = page.locator("[data-account-toggle]");
  await toggle.click();
  await expect(dropdown).toHaveClass(/\bopen\b/);
  await toggle.click();
  await expect(dropdown).not.toHaveClass(/\bopen\b/);
  await toggle.click();
  await page.locator("main").click({ position: { x: 10, y: 10 } });
  await expect(dropdown).not.toHaveClass(/\bopen\b/);
  await page.reload();
  await toggle.click();
  await expect(dropdown).toHaveClass(/\bopen\b/);
  await page.locator("[data-customer-logout]").click();
  await expect(page.locator(".account-login-link")).toBeVisible();
  await expect(page.locator("#login-form")).toBeVisible();
});
