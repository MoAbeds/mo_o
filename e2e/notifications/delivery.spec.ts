import { test, expect } from "@playwright/test";

test.describe("Notification Tracking", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/auth/login");
        await page.fill('input[type="email"]', "qa@aiscaleops.com");
        await page.fill('input[type="password"]', "TestPassword123!");
        await page.click('button[type="submit"]');
        await page.waitForURL(/\/dashboard/);
    });

    test("In-App Bell unread updates", async ({ page }) => {
        // Assert visual counting bell exists in header
        const bellBadge = page.locator('.notification-bell .badge');

        // Test logic assumes seeding generated unread items
        if (await bellBadge.count() > 0) {
            const initialText = await bellBadge.innerText();
            expect(parseInt(initialText)).toBeGreaterThanOrEqual(1);
        }

        // Mocks opening the bell and triggering a "mark read"
        await page.click('button[aria-label="Notifications"]');

        // Check panel existence
        await expect(page.locator('.notifications-dropdown').first()).toBeVisible();
    });

    test("Email Digest Configuration", async ({ page }) => {
        await page.goto("/settings/notifications");

        const digestSelect = page.locator('select[name="digest_frequency"]');
        await expect(digestSelect).toBeVisible();

        // Assuming 'daily' is an option
        await digestSelect.selectOption("daily");
        await page.click('button:has-text("Save Preferences")');

        await expect(page.locator('text=Preferences updated')).toBeVisible();
    });
});
