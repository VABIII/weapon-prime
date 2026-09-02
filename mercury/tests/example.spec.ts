import { test, expect } from "@playwright/test";

/**
 * Confirms the Playwright + TypeScript toolchain. Safe to delete once Mercury app specs exist.
 */
test("toolchain: Playwright site loads", async ({ page }) => {
  await page.goto("https://playwright.dev/");
  await expect(page).toHaveTitle(/Playwright/);
});

/**
 * Uncomment when your app is running (see MERCURY_BASE_URL / baseURL in playwright.config.ts).
 */
// test("app: home responds", async ({ page }) => {
//   const response = await page.goto("/");
//   expect(response?.ok()).toBeTruthy();
// });
