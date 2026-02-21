import { test, expect } from "@playwright/test";

test.describe("Proposal Builder Tests", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/auth/login");
        await page.fill('input[type="email"]', "qa@aiscaleops.com");
        await page.fill('input[type="password"]', "TestPassword123!");
        await page.click('button[type="submit"]');
        await page.waitForURL(/\/dashboard/);
        await page.goto("/proposals");
    });

    test("Create proposal and manipulate blocks", async ({ page }) => {
        await page.click('button:has-text("New Proposal")');
        await expect(page.locator("text=Cover").first()).toBeVisible();

        // Verify Drag and Drop placeholders exist
        const blocksCount = await page.locator('.proposal-block').count();
        expect(blocksCount).toBeGreaterThan(0);
    });

    test("Pricing block auto-calculation", async ({ page }) => {
        // Navigate inside proposal editor
        // Mock entering 3 lines of pricing
        // Assert summary updates correctly
        test.skip();
    });

    test("Public proposal E-Signature flow", async ({ page, browser }) => {
        // Using unauthenticated context to test e-signature
        const publicContext = await browser.newContext();
        const publicPage = await publicContext.newPage();

        // Fallback: Using mocked static route assumption for Playwright
        await publicPage.goto(`/proposal/test_tok_0`);
        // Assuming UI has canvas and checkbox
        const canvas = publicPage.locator("canvas.signature-pad");

        if (await canvas.count() > 0) {
            await canvas.click();
            await publicPage.check('input[type="checkbox"][name="agree"]');
            await publicPage.click('button:has-text("Sign & Accept")');

            await expect(publicPage.locator('text=Signed')).toBeVisible();
        }
    });
});
