import { test, expect } from "@playwright/test";

test.describe("Authentication Flows", () => {
  test("Standard login flow", async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "qa@aiscaleops.com");
    await page.fill('input[type="password"]', "TestPassword123!");
    await page.click('button[type="submit"]', { force: true });

    // Expect redirected to dashboard
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.locator("text=AI Scale Ops QA")).toBeVisible();
  });

  test("Wrong password", async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "qa@aiscaleops.com");
    await page.fill('input[type="password"]', "WrongPassword123!");
    await page.click('button[type="submit"]');

    await expect(page.locator("text=Invalid email or password").first()).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("Non-existent email", async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "fake@fakeemail.xyz");
    await page.fill('input[type="password"]', "anypassword");
    await page.click('button[type="submit"]');

    await expect(page.locator("text=Invalid email or password").first()).toBeVisible();
  });

  test("Empty fields validation", async ({ page }) => {
    await page.goto("/auth/login");
    await page.click('button[type="submit"]');

    // Check HTML5 validation or custom form validation
    const emailInput = page.locator('input[type="email"]');
    const isValid = await emailInput.evaluate((el: HTMLInputElement) => el.validity.valid);
    expect(isValid).toBeFalsy();
  });

  test("Session persistence", async ({ page, context }) => {
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "qa@aiscaleops.com");
    await page.fill('input[type="password"]', "TestPassword123!");
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/dashboard/);

    // Open a new page in the same context to simulate reopening tab
    const newPage = await context.newPage();
    await newPage.goto("/dashboard");
    await expect(newPage).toHaveURL(/\/dashboard/);
    await expect(newPage.locator("text=AI Scale Ops QA")).toBeVisible();
  });
});

test.describe("Two-Factor Authentication", () => {
  test("2FA is required if enabled", async ({ page }) => {
    // Note: Mocking 2FA might require specific backend setup or DB seeding 
    // to dynamically turn on/off 2FA for the test user. We will document it.
    test.skip();
  });
});
