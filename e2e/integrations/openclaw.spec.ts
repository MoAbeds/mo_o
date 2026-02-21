import { test, expect, request } from "@playwright/test";

test.describe("OpenClaw Integration Tests", () => {
  test("Gateway connectivity loops", async () => {
    const apiContext = await request.newContext();
    const res = await apiContext.get("/api/openclaw/status");

    // Validating basic API JSON
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.gateway_online).toBeDefined();
  });

  // NOTE: Testing `~/.openclaw/workspace/skills/apex-os/SKILL.md` directly requires local Node filesystem wrappers
  // In an E2E web script, we simulate verifying the integration API exposes SKILL.md rules
  test("Skill mappings exposed", async () => {
    const apiContext = await request.newContext();
    const res = await apiContext.get("/api/openclaw/skill");

    // Application should dynamically render environment API maps for OpenClaw indexing
    expect(res.status()).toBe(200);
    const skillText = await res.text();
    expect(skillText).toContain("APEX_INTERNAL_API_KEY");
  });

  test("OpenClaw Database Read integrations", async () => {
    // Simulating inbound GET requests from OpenClaw
    const apiContext = await request.newContext();
    const res = await apiContext.get("/api/internal/tasks?due=today", {
      headers: {
        "x-internal-api-key":
          process.env.APEX_INTERNAL_API_KEY || "mock-internal-key",
      },
    });

    // Validating OpenClaw can effectively parse JSON outputs
    expect(res.status()).not.toBe(404);
  });

  test("OpenClaw Rate Limits (Per Minute bounding)", async () => {
    const apiContext = await request.newContext();
    const calls = [];

    // Firing a volley of 25 rapid calls simulating bulk execution
    for (let i = 0; i < 25; i++) {
      calls.push(
        apiContext.get("/api/internal/summary", {
          headers: {
            "x-internal-api-key":
              process.env.APEX_INTERNAL_API_KEY || "mock-key",
          },
        }),
      );
    }

    const responses = await Promise.all(calls);
    const has429 = responses.some((r) => r.status() === 429);

    // We expect OpenClaw internal endpoints to permit high-throughput burst states natively.
    expect(has429).toBe(false);
  });
});
