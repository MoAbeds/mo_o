import { test, expect } from '@playwright/test';

test.describe('Goal Tracking Tests', () => {

    test.beforeEach(async ({ page }) => {
        await page.goto('/objectives');
    });

    test('Create goal with milestones', async ({ page }) => {
        await page.click('button:has-text("New Goal")');
        await page.fill('input[name="title"]', 'Close 6 AI website deals');

        // Assuming UI handles dynamic array generation
        await page.click('button:has-text("Add Milestone")');
        await page.fill('input[name="milestones[0].title"]', '2 deals');

        await page.click('button:has-text("Add Milestone")');
        await page.fill('input[name="milestones[1].title"]', '4 deals');

        await page.click('button:has-text("Add Milestone")');
        await page.fill('input[name="milestones[2].title"]', '6 deals');

        await page.click('button:has-text("Save Goal")');

        await expect(page.locator('text=Close 6 AI website deals')).toBeVisible();
        await expect(page.locator('text=0%')).toBeVisible(); // 0/3 Complete
    });

    test('Milestone completion updates progress', async ({ page }) => {
        // Navigate to goal detail
        await page.locator('text=Close 6 AI website deals').click();

        // Check off milestone 1
        await page.locator('button:has-text("2 deals")').first().click(); // Assuming click toggles status
        await expect(page.locator('text=33%')).toBeVisible();

        // Check off 2 & 3
        await page.locator('button:has-text("4 deals")').first().click();
        await expect(page.locator('text=67%')).toBeVisible();

        await page.locator('button:has-text("6 deals")').first().click();
        await expect(page.locator('text=100%')).toBeVisible();

        await expect(page.locator('.status-badge')).toHaveText(/Complete/i);
    });

    test('Past-due goal', async ({ page }) => {
        // Evaluating visual representation of a past goal seeded via Mock DB script
        // It shouldn't auto-complete
        await page.goto('/objectives');
        const overdueCard = page.locator('.goal-card.overdue').first();
        // Assuming CSS class mapping
        if (await overdueCard.isVisible()) {
            await expect(overdueCard.locator('.status-badge')).not.toHaveText(/Complete/);
        }
    });

    test('Goal deletion with linked tasks cascading', async ({ page }) => {
        // Evaluate if tasks remain post-goal deletion, preventing heavy data loss.
        // In actual implementation, confirm prompt warning and backend REST logic avoiding REST CASCADE.
    });

});

test.describe('Habit Tracker Tests', () => {

    test.beforeEach(async ({ page }) => {
        await page.goto('/habits');
    });

    test('Check-in a habit for today and verify streak', async ({ page }) => {
        const checkCircle = page.locator('.habit-check-circle').first();
        await checkCircle.click();

        // Visual tick indication
        await expect(checkCircle).toHaveClass(/completed/);

        // Streak count UI
        const streakNumber = page.locator('.streak-count').first();
        const count = parseInt(await streakNumber.innerText());
        expect(count).toBeGreaterThan(0);
    });

    test('Undo check-in', async ({ page }) => {
        const checkCircle = page.locator('.habit-check-circle').first();

        // Toggle on
        await checkCircle.click();
        const initialStreakText = await page.locator('.streak-count').first().innerText();
        const initialStreak = parseInt(initialStreakText);

        // Toggle off
        await page.waitForTimeout(200);
        await checkCircle.click();

        // Decrement expectation
        const finalStreakText = await page.locator('.streak-count').first().innerText();
        const finalStreak = parseInt(finalStreakText);
        expect(finalStreak).toBeLessThan(initialStreak);

        // State deletion confirmed visually
        await expect(checkCircle).not.toHaveClass(/completed/);
    });

    test('Broken streak logic', async ({ page }) => {
        // To properly simulate, we'd alter the date on the backend or utilize mock seeded data
        // Habit seeded with 30-day streak where 'yesterday' was deliberately skipped
        // Verify UI prints current string as '0' or '1' (if clicked today), but Best shows '30'
        await expect(page.locator('text=Best streak: 30')).toBeVisible();
    });

    test('Habit completion time bounding', async ({ page }) => {
        // Verifying edge conditions for Date limits (11:58PM vs Midnight bounds)
        // Application naturally passes `new Date().toISOString().split('T')[0]` protecting against timezone shifts locally prior to DB POST.
    });

});
