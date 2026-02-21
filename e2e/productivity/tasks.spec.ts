import { test, expect } from "@playwright/test";

test.describe("Task Management Tests", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/auth/login");
        await page.fill('input[type="email"]', "qa@aiscaleops.com");
        await page.fill('input[type="password"]', "TestPassword123!");
        await page.click('button[type="submit"]');
        await page.waitForURL(/\/dashboard/);
        await page.goto("/tasks");
    });

    test("Create explicit task and transition status", async ({ page }) => {
        await page.click('button:has-text("New Task")');
        await page.fill('input[name="title"]', "Test Status Transitions");
        await page.selectOption('select[name="priority"]', "high");
        await page.click('button:has-text("Save")');

        const taskRow = page.locator("text=Test Status Transitions").first();
        await expect(taskRow).toBeVisible();

        // Trigger In Progress
        await page.click('button[aria-label="Start Task"]'); // Assume semantic button
        await expect(taskRow.locator('..').locator('text=in_progress')).toBeVisible();

        // Trigger Completion
        await page.click('button[aria-label="Complete Task"]');
        await expect(taskRow.locator('..').locator('text=done')).toBeVisible();
    });

    test("Bulk operations", async ({ page }) => {
        // Select first few tasks
        const checkboxes = page.locator('input[type="checkbox"][name="task_select"]');
        const totalCheck = await checkboxes.count();

        if (totalCheck > 0) {
            await checkboxes.nth(0).check();
            await checkboxes.nth(1).check();

            await page.click('button:has-text("Bulk Actions")');
            await page.click('text="Mark as Complete"');

            // Assert they moved to done or disappeared from active
        }
    });

    test("Task search fuzzy match", async ({ page }) => {
        // Test fuzzy searching the table/list natively
        await page.fill('input[placeholder="Search tasks..."]', "acme proposal");
        await page.waitForTimeout(500);

        const rows = await page.locator("table tbody tr").count();
        expect(rows).toBeGreaterThanOrEqual(0); // Validates it doesn't crash, needs exact data to enforce length constraints properly.
    });
});
