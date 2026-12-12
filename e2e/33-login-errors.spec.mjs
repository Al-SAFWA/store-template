import { test, expect } from "@playwright/test";
import { demoMode } from "./helpers.mjs";

test("one incorrect entry counts once; a correct customer login still works", async ({ page }) => {
  await demoMode(page);
  await page.goto("/account.html");
  await page.locator('[data-auth-tab="register"]').click();
  await page.locator("#reg-name").fill("Test Customer");
  await page.locator("#reg-email").fill("customer@example.com");
  await page.locator("#reg-password").fill("Customer#12345");
  await page.locator('#register-form button[type="submit"]').click();
  await expect(page.locator(".account-profile")).toBeVisible();
  await page.locator("#account-logout").click();
  await page.locator("#login-email").fill("customer@example.com");
  await page.locator("#login-password").fill("Wrong#12345");
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page.locator("#auth-error")).toContainText("البريد الإلكتروني أو كلمة المرور غير صحيحة");
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("restore_login_attempts_v1"))["customer@example.com"].count
    )
  ).toBe(1);
  await page.locator("#login-password").fill("Customer#12345");
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page.locator(".account-profile")).toBeVisible();
});

test("five incorrect entries, not one, trigger temporary protection", async ({ page }) => {
  await demoMode(page);
  await page.goto("/account.html");
  await page.locator("#login-email").fill("unknown@example.com");
  await page.locator("#login-password").fill("Wrong#12345");
  for (let i = 1; i <= 5; i++) {
    await page.locator('#login-form button[type="submit"]').click();
    await expect
      .poll(() =>
        page.evaluate(() => JSON.parse(localStorage.getItem("restore_login_attempts_v1"))["unknown@example.com"]?.count)
      )
      .toBe(i === 5 ? 0 : i);
    await expect(page.locator("#auth-error")).toContainText("البريد الإلكتروني أو كلمة المرور غير صحيحة");
  }
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page.locator("#auth-error")).toContainText("تم إيقاف المحاولات مؤقتًا");
});

test("remote invalid credentials are not reported as a missing account or counted twice", async ({ page }) => {
  await page.route("**/assets/js/config.js", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace('supabaseUrl: ""', 'supabaseUrl: "https://test.supabase.co"')
      .replace('supabaseAnonKey: ""', 'supabaseAnonKey: "test-anon"')
      .replace('mode: "auto"', 'mode: "supabase"');
    await route.fulfill({ response, body });
  });
  await page.route("https://test.supabase.co/**", async (route) => {
    const isAuth = route.request().url().includes("/auth/v1/token");
    await route.fulfill({
      status: isAuth ? 400 : 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(isAuth ? { error: "invalid_grant" } : [])
    });
  });
  await page.goto("/account.html");
  await page.locator("#login-email").fill("owner@example.com");
  await page.locator("#login-password").fill("wrongpassword");
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page.locator("#auth-error")).toContainText("البريد الإلكتروني أو كلمة المرور غير صحيحة");
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("restore_login_attempts_v1"))["owner@example.com"].count)
  ).toBe(1);
});
