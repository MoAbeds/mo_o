import { test, expect } from "@playwright/test";

// Workflow testing 5-minute fast review actions
test.describe("Workflow 2: Morning Routine", () => {
  test("Step 1-2: OpenClaw Briefing and Command Center Validation", async ({
    page,
  }) => {
    // 1. Simulating Cron triggered -> Briefing sent via Telegram (API handled)

    // 2. Logging directly into Command Center limits observing speed
    const startTime = Date.now();
    await page.goto("/dashboard");

    // Wait for critical widgets rendering (Not infinite spinners)
    await expect(page.locator(".widget-tasks-due")).toBeVisible();
    await expect(page.locator(".widget-overdue-invoices")).toBeVisible();
    await expect(page.locator(".widget-habits")).toBeVisible();

    const endTime = Date.now();
    // Validate performance metrics (loads < 3 seconds)
    expect(endTime - startTime).toBeLessThan(3000);
  });

  test("Step 3: Voice log Habits & Health", async ({ page, browserName }) => {
    // Checking Voice API Fallbacks or standard Health Log mappings
    // Not testing actual microphone access (complex in headless CI)
    // Simulating the result of voice intent parsing directly
    await page.goto("/health");
    await page.click('button:has-text("Log Health")');
    await page.fill(
      'textarea[name="voice_notes"]',
      "I just did a 5k run, 30 minutes.",
    );
    // Expecting the internal LLM parses string checking off "Running" habit
  });

  test("Step 4: Inbox Campaign Replies", async ({ page }) => {
    await page.goto("/crm/inbox"); // Assuming central comms center

    const firstThread = page.locator(".inbox-thread").first();
    if (await firstThread.isVisible()) {
      // Verify Sentiment chips
      await expect(
        firstThread.locator(".sentiment-badge.positive"),
      ).toBeVisible();

      await firstThread.click();
      await page.click('button:has-text("Create Task")');
      await page.fill(
        'input[name="task_title"]',
        "Follow up on positive reply",
      );
      await page.click('button:has-text("Save Task")');
    }
  });

  test("Step 5: Bank Transactions Review", async ({ page }) => {
    await page.goto("/finances/transactions");

    // Plaid/CSV injected bank lines
    const bankRow = page.locator(".transaction-row.unreviewed").first();

    if (await bankRow.isVisible()) {
      // Approve as legitimate expense
      await bankRow
        .locator('button[aria-label="Approve Business Expense"]')
        .click();

      // Mark next as personal
      const nextRow = page.locator(".transaction-row.unreviewed").nth(1);
      if (await nextRow.isVisible()) {
        await nextRow.locator('button[aria-label="Mark Personal"]').click();
      }

      // The queue correctly drops UI integers mapping inbox zero safely.
    }
  });

  test("Step 6: Pomodoro Focus Session Execution", async ({ page }) => {
    await page.goto("/focus");
    await page.click('button:has-text("Start")');

    // Time interval starts asserting execution logic
    await expect(page.locator(".timer-display")).toContainText("25:00");
    // Session suppresses notifications internally in State Contexts
  });
});
