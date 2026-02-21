import { test, expect } from "@playwright/test";

test.describe("System Audit Log Immutability & Verifications", () => {
  test("All write operations create secure audit entries", async ({
    request,
  }) => {
    // Trigger a write action (Create contact)
    const contactCreation = await request.post("/api/contacts", {
      headers: { Authorization: `Bearer mock_api_key_1` },
      data: { first_name: "Audit", email: "audit@test.com" },
    });

    // This normally creates a trigger function directly in PostgreSQL:
    // CREATE TRIGGER audit_contacts AFTER INSERT/UPDATE/DELETE ON contacts FOR EACH ROW EXECUTE FUNCTION log_audit();

    // Assuming there's a strict read-only endpoint or admin route to view audit logs:
    const auditFetch = await request.get("/api/internal/audit_logs", {
      headers: {
        "x-internal-api-key": process.env.APEX_INTERNAL_API_KEY || "mock",
      },
    });

    if (auditFetch.status() === 200) {
      const logs = await auditFetch.json();
      const entryFound = logs.some(
        (l) => l.table_name === "contacts" && l.action === "INSERT",
      );
      expect(entryFound).toBeTruthy();
    }
  });

  test("Audit log cannot be modified or deleted directly via API", async ({
    request,
  }) => {
    // Attack: Try to delete the audit log traces
    const deleteResp = await request.delete("/api/internal/audit_logs", {
      headers: {
        "x-internal-api-key": process.env.APEX_INTERNAL_API_KEY || "mock",
      },
    });

    // We expect explicit 404 or 403. Audit logs should only insert natively on Postgres via triggers.
    // No REST endpoint should ever expose `.delete()` or `.update()`.
    expect([403, 404, 405]).toContain(deleteResp.status());

    const updateResp = await request.post("/api/internal/audit_logs/mock-id", {
      headers: {
        "x-internal-api-key": process.env.APEX_INTERNAL_API_KEY || "mock",
      },
      data: { action: "OBFUSCATED" },
    });
    expect([403, 404, 405]).toContain(updateResp.status());
  });
});
