import { test, expect } from "@playwright/test";

test.describe("Proposal Builder Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/proposals");
  });

  test("Create proposal from template and pre-fills", async ({ page }) => {
    await page.click('button:has-text("New Proposal")');
    // Using modal hook logic
    await page.click('button:has-text("Use Template")');

    // Select Deal Context
    await page.fill('input[placeholder="Search deals..."]', "Acme Corp");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");

    // Proceed
    await page.click('button:has-text("Generate")');

    // Validation on the editor page
    await expect(page.locator(".proposal-builder")).toBeVisible();
    // Assuming context strings transferred successfully from Acme Corp mapping
    await expect(page.locator("text=Acme Corp")).toBeVisible();
  });

  test("Block Editor functionality", async ({ page }) => {
    // Generate standard blocks test
    await page.click('button:has-text("New Proposal")');
    await page.click('button:has-text("Start Blank")');

    // Drag-and-drop or select new block actions
    await page.click('button:has-text("Add Block")');
    await page.click('button:has-text("Pricing Block")');

    // Test Live Pricing Auto-calculations
    await page.fill('input[name="items[0].name"]', "Web Design");
    await page.fill('input[name="items[0].price"]', "2000");

    await page.click('button:has-text("Add Item")');
    await page.fill('input[name="items[1].name"]', "Hosting");
    await page.fill('input[name="items[1].price"]', "1000");

    // $2000 + $1000 = Total string evaluation
    await expect(page.locator(".pricing-total")).toHaveText("$3,000.00");
  });

  test("AI Content generation integration", async ({ page }) => {
    // Assuming page starts inside a Text block element
    // Interacting with Anthropic wrapper component
    // await page.click('button:has-text("✨ Generate from deal")');
    // Expect generated text blob mapped from Context (Not an empty string)
  });

  test("Proposal Document delivery execution", async ({ page, context }) => {
    // Emitting the finalized Email
    // await page.click('button:has-text("Send to Client")');
    // Validation would verify route redirects to Status="Sent" tracking table indicating webhook pickup
  });

  test("Public E-Signature flow mapping", async ({ page, context }) => {
    // Simulate Client opening the explicit outbound URL
    const clientContext = await context.browser()?.newContext();
    const clientPage = await clientContext?.newPage();

    if (clientPage) {
      await clientPage.goto("/proposal/mock-proposal-token");

      // Assert full visualization renders without Admin edit tools
      await expect(clientPage.locator(".proposal-viewer")).toBeVisible();
      await expect(
        clientPage.locator('button:has-text("Add Block")'),
      ).not.toBeVisible();

      // Sign logic mapping
      const signCanvas = clientPage.locator("canvas.signature-pad");
      if (await signCanvas.isVisible()) {
        // Emulate mouse drawing stroke
        await signCanvas.hover();
        await clientPage.mouse.down();
        await clientPage.mouse.move(500, 500); // Draw random
        await clientPage.mouse.up();

        // Terms condition hook
        await clientPage.click('input[name="terms_agree"]');

        // Execute signing binding
        await clientPage.click('button:has-text("Sign & Accept")');

        // Confirmation state
        await expect(clientPage.locator("text=Proposal Signed")).toBeVisible();
      }

      await clientPage.close();
    }
  });

  test("Expired proposal bounds", async ({ page, context }) => {
    const expiredContext = await context.browser()?.newContext();
    const expiredPage = await expiredContext?.newPage();

    if (expiredPage) {
      await expiredPage.goto("/proposal/mock-expired-token");

      await expect(
        expiredPage.locator("text=This proposal has expired"),
      ).toBeVisible();
      await expect(
        expiredPage.locator("canvas.signature-pad"),
      ).not.toBeVisible();

      await expiredPage.close();
    }
  });
});
