import { test, expect } from "@playwright/test";

test.describe("Contact Management Tests", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate and login
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "qa@aiscaleops.com");
    await page.fill('input[type="password"]', "TestPassword123!");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/);
    await page.goto("/crm/contacts");
  });

  test("Create contact — all fields", async ({ page }) => {
    await page.click("text=New Contact");
    await page.fill('input[name="first_name"]', "QA First");
    await page.fill('input[name="last_name"]', "QA Last");
    await page.fill('input[name="email"]', "qatest1@test.com");
    await page.fill('input[name="phone"]', "5551234567");
    await page.fill('input[name="company"]', "QA Corp");
    await page.fill('input[name="linkedin_url"]', "https://linkedin.com/in/qatest");
    await page.click('button:has-text("Save")');

    await expect(page.locator("text=QA First QA Last").first()).toBeVisible();
    await expect(page.locator("text=qatest1@test.com").first()).toBeVisible();
  });

  test("Create contact — minimum fields", async ({ page }) => {
    await page.click("text=New Contact");
    await page.fill('input[name="first_name"]', "MinNameOnly");
    await page.click('button:has-text("Save")');

    await expect(page.locator("text=MinNameOnly").first()).toBeVisible();
  });

  test("Duplicate email detection", async ({ page }) => {
    await page.click("text=New Contact");
    await page.fill('input[name="first_name"]', "Dup Test");
    await page.fill('input[name="email"]', "duplicate@qa-test.com");
    await page.click('button:has-text("Save")');

    await expect(page.locator("text=already exists").first()).toBeVisible();
  });

  test("Contact search", async ({ page }) => {
    await page.fill('input[placeholder="Search contacts..."]', "Dup");
    await page.waitForTimeout(500); // Wait for debounce
    const rows = await page.locator("table tbody tr").count();
    expect(rows).toBeGreaterThanOrEqual(1);

    await page.fill('input[placeholder="Search contacts..."]', "NonExistentNameXYZ");
    await page.waitForTimeout(500);
    await expect(page.locator("text=No contacts found")).toBeVisible();
  });

  test("Contact filtering by status", async ({ page }) => {
    await page.click('button:has-text("Filter")');
    await page.click('text="Prospect"');

    // Verify results reflect filtered scope
    const prospectBadges = await page.locator('span:has-text("prospect")').count();
    expect(prospectBadges).toBeGreaterThanOrEqual(1);
  });
});
