import { test, expect } from "@playwright/test";

test.describe("Cold Email Campaign Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "qa@aiscaleops.com");
    await page.fill('input[type="password"]', "TestPassword123!");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/);
    await page.goto("/cold-email/campaigns");
  });

  test("Campaign creation wizard — 4 steps", async ({ page }) => {
    await page.click('button:has-text("New Campaign")');

    // Step 1
    await page.fill('input[name="name"]', "QA Test Campaign");
    await page.click('button:has-text("Next")');

    // Step 2: Lists
    await page.click('text="Select List"'); // Mock interaction
    await page.click('button:has-text("Next")');

    // Step 3: Sequences
    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="subject"]', "Hello {{first_name}}");
    await page.fill('textarea[name="body"]', "This is a cold email to {{company}}.");
    await page.click('button:has-text("Save Step")');
    await page.click('button:has-text("Next")');

    // Step 4: Schedule
    await page.click('button:has-text("Launch Campaign")');

    await expect(page.locator("text=QA Test Campaign").first()).toBeVisible();
  });

  test("Variable substitution preview", async ({ page }) => {
    // Navigate to a campaign editor and trigger preview
    test.skip(); // Requires seeded dynamic elements interacting
  });
});
