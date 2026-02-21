import { test, expect } from "@playwright/test";

test.describe("APEX OS Core Flows", () => {
  test("redirects unauthenticated users to login", async ({ page }) => {
    // Navigate to the dashboard root
    await page.goto("/");

    // Next.js middleware should redirect to /login
    await expect(page).toHaveURL(/.*\/login/);

    // Ensure the login form displays
    await expect(
      page.getByRole("heading", { name: /Welcome back/i }),
    ).toBeVisible();
    await expect(page.getByPlaceholder(/you@example.com/i)).toBeVisible();
    await expect(page.getByPlaceholder(/••••••••/i)).toBeVisible();
  });

  test("can navigate to register page", async ({ page }) => {
    await page.goto("/login");

    // Click the register link
    await page.click('text="Create one"');

    // Should be on register page
    await expect(page).toHaveURL(/.*\/register/);
    await expect(
      page.getByRole("heading", { name: /Create your account/i }),
    ).toBeVisible();
  });
});
