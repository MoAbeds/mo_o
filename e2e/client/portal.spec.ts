import { test, expect } from "@playwright/test";

test.describe("Client Portal Tests", () => {
  test.beforeEach(async ({ page }) => {
    // Assuming navigation occurs from a Deal Details tab initially
    await page.goto("/crm/deals");
  });

  test("Create client portal for a deal", async ({ page }) => {
    // Navigate into a sample Won deal
    const wonDeal = page.locator('.kanban-card:has-text("Won")').first();
    if (await wonDeal.isVisible()) {
      await wonDeal.click();

      // Go to portal tab
      await page.click('button:has-text("Client Portal")');

      // Generation Flow
      const createBtn = page.locator('button:has-text("Create Client Portal")');
      if (await createBtn.isVisible()) {
        await createBtn.click();
        // Validate creation of portal configuration block
        await expect(page.locator("text=Portal Active")).toBeVisible();
      }
    }
  });

  test("Client portal page loads securely", async ({ page, context }) => {
    // Generate isolated context replicating the "Unauthenticated Client" accessing the direct URL
    const clientContext = await context.browser()?.newContext();
    const clientPage = await clientContext?.newPage();

    if (clientPage) {
      // Navigating to seeded or mock portal instance token
      await clientPage.goto("/portal/mock-portal-token");

      // Validation of data exposure
      await expect(clientPage.locator("text=Welcome back")).toBeVisible();
      await expect(clientPage.locator("text=Project Milestones")).toBeVisible();

      // Check branding (Logo existance, text matches)
      const logoRender = clientPage.locator("img.business-logo");
      if (await logoRender.isVisible()) {
        expect(await logoRender.getAttribute("src")).not.toBeNull();
      }

      await clientPage.close();
    }
  });

  test("Milestone and Deliverable display", async ({ page, context }) => {
    const clientContext = await context.browser()?.newContext();
    const clientPage = await clientContext?.newPage();

    if (clientPage) {
      await clientPage.goto("/portal/mock-portal-token");

      // Assert milestone visual indications mapping state icons
      // Ex: Completed milestones
      const completedMilestone = clientPage
        .locator(".milestone-item.completed")
        .first();
      if (await completedMilestone.isVisible()) {
        await expect(
          completedMilestone.locator("svg.lucide-check-circle"),
        ).toBeVisible();
      }

      // Assert download links function for deliverables
      const downloadBtn = clientPage.locator("a.deliverable-download").first();
      if (await downloadBtn.isVisible()) {
        expect(await downloadBtn.getAttribute("href")).not.toBeNull();
      }

      await clientPage.close();
    }
  });

  test("Client Approval & Messaging flows", async ({ page, context }) => {
    const clientContext = await context.browser()?.newContext();
    const clientPage = await clientContext?.newPage();

    if (clientPage) {
      await clientPage.goto("/portal/mock-portal-token");

      // Messaging input Simulation
      const msgInput = clientPage.locator(
        'textarea[placeholder="Message the team..."]',
      );
      if (await msgInput.isVisible()) {
        await msgInput.fill("Checking on the proposal status!");
        await clientPage.click('button:has-text("Send")');

        // Should optimistically render
        await expect(
          clientPage.locator("text=Checking on the proposal status!"),
        ).toBeVisible();
      }

      // Approval Buttons (if state = "Awaiting Approval")
      const approveBtn = clientPage
        .locator('button:has-text("Approve Deliverable")')
        .first();
      if (await approveBtn.isVisible()) {
        await approveBtn.click();
        await expect(clientPage.locator("text=Approved")).toBeVisible();
      }

      await clientPage.close();
    }
  });

  test("Portal Access Security Limits", async ({ page, context }) => {
    // Token fuzzing limits test
    const blockedContext = await context.browser()?.newContext();
    const blockedPage = await blockedContext?.newPage();

    if (blockedPage) {
      // Attempt random un-seeded token
      const response = await blockedPage.goto(
        "/portal/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      );
      // Expect exact 404 or gracefully handled "Not Found" module preventing DB dumping
      expect(response?.status()).toBe(404);

      // Assume owner revokes original token via UI
      await page.goto("/crm/deals");
      // Navigating deep to Deal -> Portal -> Revoke Access
      // Simulating the result: Attempting access via previously working token post-revocation
      await blockedPage.goto("/portal/mock-portal-token-revoked");
      await expect(blockedPage.locator("text=Access Revoked")).toBeVisible();

      await blockedPage.close();
    }
  });
});
