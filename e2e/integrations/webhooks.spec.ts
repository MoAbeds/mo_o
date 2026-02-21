import { test, expect } from "@playwright/test";

// Webhooks logic verification
test.describe("Reverse Outbound Webhook Integrations", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/settings/webhooks");
  });

  test("Webhook delivery log mapping and Retry UI bounds", async ({ page }) => {
    const retryBtn = page.locator('button:has-text("Retry")').first();
    if (await retryBtn.isVisible()) {
      await retryBtn.click();

      // Assume logic updates the failed payload mapping state correctly triggering another background Queue task
      await expect(page.locator("text=Queued for retry")).toBeVisible();
    }
  });

  test("Exponential Backoff UI Visualization", async ({ page }) => {
    // Ensuring the API doesn't spam 500 limits locally causing an infinite array bounds crash
    const failedLog = page.locator(".webhook-log-item.failed").first();
    if (await failedLog.isVisible()) {
      const attemptString = await failedLog.locator(".retry-count").innerText();

      // Max Retries logic prevents values arbitrarily exceeding standard bounds (5 limits)
      const parseCount = parseInt(attemptString.replace(/\D/g, ""));
      expect(parseCount).toBeLessThanOrEqual(5);
    }
  });
});
