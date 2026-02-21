import { test, expect } from "@playwright/test";

test.describe("Full-Text API Search Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard");
  });

  test("Basic search — ⌘K works", async ({ page }) => {
    const isMac = process.platform === "darwin";
    await page.keyboard.press(isMac ? "Meta+K" : "Control+K");

    const searchModal = page.locator('[role="dialog"].search-modal');
    await expect(searchModal).toBeVisible();

    // Verify auto-focus
    const searchInput = page.locator(
      'input[placeholder="Search everything..."]',
    );
    await expect(searchInput).toBeFocused();
  });

  test("Cross-module search mapping & Module Badges", async ({ page }) => {
    await page.keyboard.press("Control+K");
    await page.fill('input[placeholder="Search everything..."]', "mock"); // Expected to trigger seeded Mock deals, contacts, notes

    await page.waitForTimeout(500); // Wait for debounce and result API

    // Expect multiple modules returning results visually mapping badges
    const resultList = page.locator(".search-results-list");
    await expect(resultList.locator("text=Contact")).toBeVisible();
    await expect(resultList.locator("text=Deal")).toBeVisible();
    await expect(resultList.locator("text=Note")).toBeVisible();
  });

  test("Search ranking and precision sorting", async ({ page }) => {
    await page.keyboard.press("Control+K");
    await page.fill('input[placeholder="Search everything..."]', "invoice");

    // The top result should be a direct Title match, not a body match
    const firstResultTitle = await page
      .locator(".search-result-item .item-title")
      .first()
      .innerText();
    expect(firstResultTitle.toLowerCase()).toContain("invoice");
  });

  test("Prefix and Fuzzy matching", async ({ page }) => {
    await page.keyboard.press("Control+K");
    await page.fill('input[placeholder="Search everything..."]', "app");

    await page.waitForTimeout(500);
    // The query should return hits like "apple", "application"
    await expect(page.locator(".search-result-item").first()).toBeVisible();
  });

  test("Search performance (speed)", async ({ page }) => {
    await page.keyboard.press("Control+K");
    const input = page.locator('input[placeholder="Search everything..."]');

    const startTime = Date.now();
    await input.fill("test");

    // Await visual network resolution rendering the first hit
    await expect(page.locator(".search-result-item").first()).toBeVisible({
      timeout: 1000,
    });
    const endTime = Date.now();

    // Debounce (300ms) + Search MS (<50ms)
    const delta = endTime - startTime;
    expect(delta).toBeLessThan(1000);
  });

  test("Zero results state", async ({ page }) => {
    await page.keyboard.press("Control+K");
    await page.fill(
      'input[placeholder="Search everything..."]',
      "xyzzy12345nonexistent",
    );

    await expect(page.locator("text=No results found")).toBeVisible();
    await expect(page.locator('button:has-text("Create new")')).toBeVisible();
  });
});
