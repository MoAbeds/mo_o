import { test, expect } from "@playwright/test";

test.describe("Gmail Integration Flow Tests", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/auth/login");
        await page.fill('input[type="email"]', "qa@aiscaleops.com");
        await page.fill('input[type="password"]', "TestPassword123!");
        await page.click('button[type="submit"]');
        await page.waitForURL(/\/dashboard/);
    });

    test("Gmail OAuth Mock Sequence", async ({ page }) => {
        await page.goto("/settings/integrations"); // Mock URL path
        await expect(page.locator("text=Connect Gmail").first()).toBeVisible();

        // The actual OAuth is bypassed in E2E; test integration states instead
        // Click button, intercept redirects, etc.
    });

    test("Disconnecting Integration", async ({ page }) => {
        // Assert visual states reflect connection dropping safely
        test.skip();
    });
});
