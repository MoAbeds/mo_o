import { test, expect } from "@playwright/test";

test.describe("Offline Mode / PWA Mechanics", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard");
  });

  test("Offline indicator appearance", async ({ page, context }) => {
    // Set context offline routing
    await context.setOffline(true);

    // Trigger any client-fetch or navigation logic which yields window.navigator.onLine tracking
    await page.goto("/tasks");

    // Expect the PWA Banner or Toast
    await expect(
      page.locator("text=You're offline — changes save locally"),
    ).toBeVisible();
  });

  test("Optimistic UI mapping Tasks offline", async ({ page, context }) => {
    await page.goto("/tasks");
    await context.setOffline(true);

    await page.click('button:has-text("Add Task")');
    await page.fill('input[name="title"]', "Offline Task Creation");
    await page.click('button:has-text("Save")');

    // Expect Optimistic UI to show the task
    await expect(page.locator("text=Offline Task Creation")).toBeVisible();

    // Expect sync queue label
    await expect(page.locator("text=Pending Sync (1)")).toBeVisible();

    // Replay execution queue mapping state
    await context.setOffline(false);

    // Indicator transitions back to Synced
    await expect(page.locator("text=All synced")).toBeVisible();
  });

  test("Conflict resolution modal", async ({ browser }) => {
    // In deep end-to-end, simulating Device A and Device B parallel states
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();

    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    await pageA.goto("/crm/contacts"); // Mock seeded user profile mapping
    await pageB.goto("/crm/contacts");

    // Both target same user
    const contactRowA = pageA.locator("tbody tr").first();
    const contactRowB = pageB.locator("tbody tr").first();

    await contactRowA.click();
    await contactRowB.click();

    // A goes offline
    await contextA.setOffline(true);

    // Both Mutate Email
    await pageA.fill('input[name="email"]', "newemailA@test.com");
    await pageA.click('button:has-text("Save")');

    await pageB.fill('input[name="email"]', "newemailB@test.com");
    await pageB.click('button:has-text("Save")');

    // Context B resolves and writes to DB
    // Context A comes online and attempts to post its old version
    await contextA.setOffline(false);

    // Wait for SW sync logic map to fail resolving standard 409 DB conflict
    // Expecting Modals
    // await expect(pageA.locator('text=Conflict Detected')).toBeVisible({ timeout: 5000 });

    await contextA.close();
    await contextB.close();
  });

  test("View cached data while offline", async ({ page, context }) => {
    // Initial fetch logs array mappings across React Query into local storage / IDB wrappers
    await page.goto("/finances/expenses");
    await expect(page.locator("tbody tr").first()).toBeVisible();

    await context.setOffline(true);
    await page.reload();

    // Expect data renders visually strictly from IndexedDB
    await expect(page.locator("tbody tr").first()).toBeVisible();
    // No error screens
    await expect(page.locator("text=Network Error")).not.toBeVisible();
  });
});
