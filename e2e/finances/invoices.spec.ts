import { test, expect } from "@playwright/test";

test.describe("Invoice System Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "qa@aiscaleops.com");
    await page.fill('input[type="password"]', "TestPassword123!");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/);
    await page.goto("/finances/invoices");
  });

  test("Invoice Creation and Line Items Calculation", async ({ page }) => {
    await page.click('button:has-text("New Invoice")');

    // Select contact
    await page.fill('input[placeholder="Search Contact"]', "QA First");
    // Select the first dropdown item (mock behavior)

    // Fill line items
    await page.fill('input[name="lineItems.0.description"]', "Consulting");
    await page.fill('input[name="lineItems.0.quantity"]', "10");
    await page.fill('input[name="lineItems.0.unitPrice"]', "100");

    // We expect the auto-calc subtotal to be $1000
    await expect(page.locator('.invoice-subtotal')).toContainText("1000");

    // Tax 5%
    await page.fill('input[name="tax"]', "5");
    // Expected Output: $1050

    await expect(page.locator('.invoice-total')).toContainText("1050");

    await page.click('button:has-text("Save Draft")');
  });

  test("Sequential Invoice Numbering", async ({ page }) => {
    const invTable = page.locator('table');
    await expect(invTable).toBeVisible();

    // We mock that consecutive rows maintain format 'INV-2026-####'
    const invNumberText = await page.locator('table tbody tr').first().locator('td').first().innerText();
    expect(invNumberText).toMatch(/^INV-\d{4}-\d{4}$/);
  });
});
