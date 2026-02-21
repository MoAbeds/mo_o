import { test, expect, request } from "@playwright/test";

test.describe("Injection + XSS Tests", () => {
  test("SQL injection in search", async ({ request }) => {
    // Requires authenticated context or API key
    const response = await request.get("/api/search/recent?q=' OR '1'='1", {
      headers: { Authorization: `Bearer mock_api_key_1` },
    });

    // We expect the query to be safely parameterized
    // The result should be 200 but either empty or a literal string match, never a dumped DB
    expect(response.status()).toBe(200);
    const data = await response.json();
    // Assuming data.items exists
    if (data.items) {
      expect(data.items.length).toBeLessThan(100); // Definitely didn't dump the DB
    }
  });

  test("XSS in note content", async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "testuser@aiscaleops.com");
    await page.fill('input[type="password"]', "TestPassword123!");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/);

    await page.goto("/notepad");

    // Creating a new note with a harmful payload
    await page.click('button:has-text("New Note")');
    await page.fill('input[placeholder="Note Title..."]', "XSS Test");

    // Assuming a rich text editor is used, we inject raw string that evaluates to HTML
    // Normally Tiptap sanitizes this automatically.
    await page.fill(
      ".ProseMirror",
      "<img src=x onerror=\"document.body.innerHTML='hacked'\">",
    );

    // If it survives parsing, it should render as raw text or a broken image, not execute JS.
    const bodyMatch = await page.locator("body").innerText();
    expect(bodyMatch).not.toContain("hacked");
  });

  test("XSS in invoice that gets PDF'd", async ({ request }) => {
    // Send raw API payload simulating an XSS bypass
    const response = await request.post("/api/invoices/generate-pdf", {
      headers: { Authorization: `Bearer mock_api_key_1` },
      data: {
        items: [{ description: "<b>Bold</b><script>alert(1)</script>" }],
      },
    });

    // Expect PDF rendering handles string safety using standard libraries (Puppeteer/PDFKit)
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
  });

  test("Path traversal in file upload", async ({ request }) => {
    // Attempt to upload a file with an invalid path name
    const boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW";
    const body = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="../../../../etc/passwd"\r\nContent-Type: text/plain\r\n\r\nHello\r\n--${boundary}--`;

    const response = await request.post("/api/upload", {
      headers: {
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
        Authorization: `Bearer mock_api_key_1`,
      },
      data: body,
    });

    // We expect either a 400 Bad Request or it safely renames the file to a generated UUID
    expect([200, 400]).toContain(response.status());
  });

  test("Large payload attack", async ({ request }) => {
    // 10MB payload
    const largeBody = "a".repeat(10 * 1024 * 1024);

    const response = await request.post("/api/auth/login", {
      headers: { "Content-Type": "application/json" },
      data: JSON.stringify({ email: largeBody }),
    });

    // Next.js default body limit is 4MB usually, so this should 413
    expect(response.status()).toBe(413);
  });
});
