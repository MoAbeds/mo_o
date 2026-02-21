import { test, expect } from "@playwright/test";

test.describe("Notes Editor & Offline Tests", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/auth/login");
        await page.fill('input[type="email"]', "qa@aiscaleops.com");
        await page.fill('input[type="password"]', "TestPassword123!");
        await page.click('button[type="submit"]');
        await page.waitForURL(/\/dashboard/);
        await page.goto("/notes");
    });

    test("Rich text formatting via Tiptap", async ({ page }) => {
        await page.click('button[aria-label="New Note"]');

        const editor = page.locator('.tiptap.ProseMirror');
        await expect(editor).toBeVisible();

        await editor.fill("Testing bold formatting.");
        await page.keyboard.press("Meta+A"); // Select all
        await page.click('button[aria-label="Bold"]'); // Assume standard toolbar bold icon

        // Assert <strong> or <b> applied
        const html = await editor.innerHTML();
        expect(html).toContain("<strong>Testing bold formatting.</strong>");
    });

    test("Note auto-save functionality", async ({ page }) => {
        await page.click('button[aria-label="New Note"]');
        const editor = page.locator('.tiptap.ProseMirror');
        await editor.fill("This text will trigger autosave.");

        // Auto-save triggers after typing stops
        await expect(page.locator('text=Saved')).toBeVisible({ timeout: 5000 });
    });

    test("Offline Mode Indication", async ({ page, context }) => {
        // Navigate offline via Network throttling mock
        await context.route('**/*', route => route.abort('internetdisconnected'));

        // Perform an action expected to trigger offline mode display logic 
        // Usually tied to a `navigator.onLine` listener in the layout.
        // Triggering offline programmatically in Playwright via setOffline exists
        await context.setOffline(true);

        // Evaluate layout
        await expect(page.locator("text=You're offline — changes save locally")).toBeVisible({ timeout: 10000 });
    });
});
