import { test, expect } from '@playwright/test';

test.describe('Health Logs Tests', () => {

    test.beforeEach(async ({ page }) => {
        await page.goto('/health');
    });

    test('Log today health data', async ({ page }) => {
        await page.click('button:has-text("Log Health")');

        // Range sliders or inputs
        await page.fill('input[name="sleep_hours"]', '7');
        await page.fill('input[name="mood"]', '8');
        await page.fill('input[name="energy"]', '7');

        // Boolean toggles
        await page.check('input[name="workout"]');
        await page.fill('input[name="stress"]', '3');

        await page.click('button:has-text("Save")');

        // UI Updates
        await expect(page.locator('text=7 hrs')).toBeVisible();
        await expect(page.locator('text=Logged')).toBeVisible();
    });

    test('Edit today log prevents duplicates', async ({ page }) => {
        await page.click('button:has-text("Edit Today")');
        await page.fill('input[name="sleep_hours"]', '6');
        await page.click('button:has-text("Save")');

        // Make sure it doesn't duplicate the card visualization
        await expect(page.locator('.daily-health-card')).toHaveCount(1);
        await expect(page.locator('text=6 hrs')).toBeVisible();
    });

    test('Historical log navigation', async ({ page }) => {
        await page.click('button:has-text("Last Month")');
        // Ensure data grid loads without error yielding array rows
        await expect(page.locator('table.health-calendar tbody tr')).toHaveCount(4); // approx 4 weeks
    });

    test('Health Export', async ({ page }) => {
        const downloadPromise = page.waitForEvent('download');
        await page.click('button:has-text("Export CSV")');

        const download = await downloadPromise;
        expect(download.suggestedFilename()).toMatch(/health_export_.*\.csv/);
    });

});
