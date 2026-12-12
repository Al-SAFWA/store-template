import { test, expect } from "@playwright/test";
import { demoMode } from "./helpers.mjs";

test("owner signs in from customer page and reaches dashboard", async ({ page }) => {
  await demoMode(page);
  await page.goto("/account.html");
  await page.locator("#login-email").fill("owner@restore.local");
  await page.locator("#login-password").fill("Owner#12345");
  await page.locator("#login-form button[type=submit]").click();
  await expect(page).toHaveURL(/dashboard\.html/);
  await expect(page.locator("#dash-sidebar, #password-form").first()).toBeVisible();
});

test("wrong credentials stay on account page with an error", async ({ page }) => {
  await demoMode(page);
  await page.goto("/account.html");
  await page.locator("#login-email").fill("wrong@example.com");
  await page.locator("#login-password").fill("wrongpassword");
  await page.locator("#login-form button[type=submit]").click();
  await expect(page.locator("#auth-error")).toBeVisible();
  await expect(page).toHaveURL(/account\.html/);
});

test("remote staff session survives navigation without remember-device", async ({ page }) => {
  await page.route("**/assets/js/config.js", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace('supabaseUrl: ""', 'supabaseUrl: "https://test.supabase.co"')
      .replace('supabaseAnonKey: ""', 'supabaseAnonKey: "test-anon"')
      .replace('mode: "auto"', 'mode: "supabase"');
    await route.fulfill({ response, body });
  });
  await page.route("https://test.supabase.co/**", async (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/token") && route.request().postDataJSON()?.password === "wrongpassword") {
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify({ error: "invalid_grant" })
      });
      return;
    }
    let body = [];
    if (url.includes("/auth/v1/token"))
      body = {
        access_token: "fake-access",
        refresh_token: "fake-refresh",
        expires_in: 3600,
        user: { id: "user-id", email: "owner@example.com" }
      };
    if (url.includes("/rest/v1/restore_staff"))
      body = [
        {
          id: "staff-id",
          auth_id: "user-id",
          email: "owner@example.com",
          username: "owner",
          role: "owner",
          active: true,
          name: { ar: "Owner", fr: "Owner" }
        }
      ];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(body)
    });
  });
  await page.goto("/account.html");
  await page.locator("#login-email").fill("owner@example.com");
  await page.locator("#login-password").fill("wrongpassword");
  await page.locator("#login-form button[type=submit]").click();
  await expect(page.locator("#auth-error")).toContainText("البريد الإلكتروني أو كلمة المرور غير صحيحة");
  await page.locator("#login-password").fill("password123");
  await page.locator("#login-form button[type=submit]").click();
  await expect(page).toHaveURL(/dashboard\.html/);
  await expect(page.locator("#dash-sidebar")).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("restore_staff_handoff_v1"))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("restore_remember_v1"))).toBeNull();
});
