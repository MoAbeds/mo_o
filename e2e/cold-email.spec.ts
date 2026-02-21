import { test, expect } from "@playwright/test";

/**
 * Note: These tests check the static paths without being authenticated.
 * Since the generic middleware protects `/(dashboard)/*`, we expect
 * direct navigation to Cold Email routes to bounce to `/login`.
 * Authentic integration tests require mocking Supabase Auth.
 */
test.describe("Cold Email Routing Restrictions", () => {
  test("unauthorized users cannot access the cold email dashboard", async ({
    page,
  }) => {
    await page.goto("/cold-email");
    await expect(page).toHaveURL(/.*\/login/);
  });

  test("unauthorized users cannot access email templates", async ({ page }) => {
    await page.goto("/cold-email/templates");
    await expect(page).toHaveURL(/.*\/login/);
  });
});
