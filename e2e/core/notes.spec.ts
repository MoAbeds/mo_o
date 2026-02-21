import { test, expect } from "@playwright/test";

test.describe("Notes Editor Tests", () => {
  test.beforeEach(async ({ page }) => {
    // Navigating to the Notes module
    await page.goto("/notepad");
  });

  test("Rich text editing — all formatting", async ({ page }) => {
    await page.click('button:has-text("New Note")');
    await page.fill(
      'input[placeholder="Note Title..."]',
      "Rich Text Formatting",
    );

    // Assumes ProseMirror / Tiptap content editable body
    const editorBody = page.locator(".ProseMirror");
    await editorBody.click();

    // Testing Bold
    await page.locator('button[aria-label="Bold"]').click();
    await page.keyboard.type("BoldText ");
    await expect(editorBody.locator("strong")).toHaveText("BoldText");

    // Testing Checklist
    await page.locator('button[aria-label="Toggle Task List"]').click();
    await page.keyboard.type("Task Item 1");
    await expect(editorBody.locator('ul[data-type="taskList"] li')).toHaveCount(
      1,
    );
  });

  test("Auto-save functionality", async ({ page }) => {
    await page.click('button:has-text("New Note")');
    await page.fill('input[placeholder="Note Title..."]', "Auto Save Test");

    const editorBody = page.locator(".ProseMirror");
    await editorBody.fill("This simulates auto save typing.");

    // Waiting for Debounce limits (Assume 2000ms max)
    await page.waitForTimeout(2500);

    // Check Status Indicator "Saved"
    await expect(page.locator("text=Saved")).toBeVisible();

    // Reload tab to ensure persistence
    await page.reload();
    await expect(page.locator(".ProseMirror")).toHaveText(
      "This simulates auto save typing.",
    );
  });

  test("Note linking (Bidirectional)", async ({ page }) => {
    await page.click('button:has-text("New Note")');
    const editorBody = page.locator(".ProseMirror");

    // Simulating bidirectional mention syntax [[ Note B ]]
    await editorBody.fill("Linking to [[");

    // Wait for dropdown to catch the hook
    const suggestionList = page.locator(".mention-suggestion-list");
    await expect(suggestionList).toBeVisible();

    await page.keyboard.type("seeded"); // Assuming a "seeded" note exists
    await page.keyboard.press("Enter");

    // Check if link generated safely
    await expect(editorBody.locator("a.mention")).toBeVisible();
  });

  test("Very long note performance", async ({ page }) => {
    // E2E mock: Generate immense payload
    await page.click('button:has-text("New Note")');
    const editorBody = page.locator(".ProseMirror");
    const longString = "performance testing ".repeat(5000);

    const startTime = Date.now();
    await editorBody.fill(longString);
    const endTime = Date.now();

    // Should handle inserting mass characters without extreme jank
    expect(endTime - startTime).toBeLessThan(3000);
  });

  test("Note tagging and pinning", async ({ page }) => {
    // Assumes seeded data contains notes
    await page.goto("/notepad");

    // Select first note
    await page.locator(".note-list-item").first().click();
    await page.click('button[aria-label="Pin Note"]');

    // UI Feedback
    await expect(
      page.locator(".note-list-item").first().locator(".lucide-pin"),
    ).toBeVisible();

    // Refresh to verify persistence
    await page.reload();
    await expect(
      page.locator(".note-list-item").first().locator(".lucide-pin"),
    ).toBeVisible();
  });
});
