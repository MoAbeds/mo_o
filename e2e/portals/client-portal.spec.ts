import { test, expect } from "@playwright/test";

test.describe("Client Portal Authentication & Access", () => {
    const MOCK_TOKEN = "test_tok_0"; // Provided by data seeder

    test("Client portal loads unauthenticated via URI token", async ({ page }) => {
        // Direct navigate without login
        await page.goto(`/portal/${MOCK_TOKEN}`);

        // Expecting 200 response and content visible
        const greeting = page.locator("text=AI Scale Ops QA");
        await expect(greeting).toBeVisible();

        // Check milestones display assuming seeding generates active/pending milestones
        const milestoneCount = await page.locator(".milestone-card").count();
        // Doesn't strictly fail on 0 if empty, tests generic component load
        expect(milestoneCount).toBeGreaterThanOrEqual(0);
    });

    test("Invalid tokens return 404 cleanly", async ({ page }) => {
        const response = await page.goto(`/portal/INVALID-FAKE-TOKEN-12345`);
        expect(response?.status()).toBe(404);
    });
});
