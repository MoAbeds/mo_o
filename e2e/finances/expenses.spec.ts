import { test, expect } from "@playwright/test";

test.describe("Expense Management Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "qa@aiscaleops.com");
    await page.fill('input[type="password"]', "TestPassword123!");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/);
    await page.goto("/finances/expenses");
  });

  test("Create explicit standard expense", async ({ page }) => {
    await page.click('button:has-text("New Expense")');
    await page.fill('input[name="title"]', "RunPod GPU");
    await page.fill('input[name="amount"]', "150.00");
    await page.selectOption('select[name="category"]', "Cloud/Hosting");
    await page.click('button:has-text("Save")');

    await expect(page.locator("text=RunPod GPU").first()).toBeVisible();
    await expect(page.locator("text=$150.00").first()).toBeVisible();
  });

  test("Duplicate expense detection warning", async ({ page }) => {
    await page.click('button:has-text("New Expense")');
    await page.fill('input[name="merchant"]', "Starbucks");
    await page.fill('input[name="amount"]', "12.50");
    await page.fill('input[name="date"]', new Date().toISOString().split("T")[0]);
    await page.click('button:has-text("Save")');

    // Duplicate assertion
    await expect(page.locator("text=Possible duplicate").first()).toBeVisible();
  });
});
