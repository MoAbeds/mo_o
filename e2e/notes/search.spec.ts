import { test, expect } from "@playwright/test";

test.describe("Full-Text Search Component", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/auth/login");
        await page.fill('input[type="email"]', "qa@aiscaleops.com");
        await page.fill('input[type="password"]', "TestPassword123!");
        await page.click('button[type="submit"]');
        await page.waitForURL(/\/dashboard/);
    });

    test("Search Palette Command K", async ({ page }) => {
        await page.keyboard.press("Meta+K");

        const palette = page.locator('.command-palette-container'); // Hypothetical common class
        await expect(palette).toBeVisible();

        await page.fill('input[placeholder="Search..."]', "invoice");
        await page.waitForTimeout(500); // Wait for debounce

        // Results ranking verification
        const firstResult = page.locator('.search-item').first();
        const resultText = await firstResult.innerText();

        // Expect logic prioritizing 'invoice' in Titles strongly.
        expect(resultText.toLowerCase()).toContain("invoice");
    });

    test("Zero results gracefully handled", async ({ page }) => {
        await page.keyboard.press("Meta+K");
        await page.fill('input[placeholder="Search..."]', "xyzzy12345nonexistent");
        await page.waitForTimeout(500);

        await expect(page.locator('text=No results found')).toBeVisible();
    });
});
