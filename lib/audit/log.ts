import { createClient } from "@/lib/supabase/server";

export async function logAuditAction(params: {
  userId?: string;
  action:
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "LOGIN"
    | "EXPORT"
    | "SETTINGS_CHANGE";
  tableName?: string;
  recordId?: string;
  oldData?: any;
  newData?: any;
  ipAddress?: string;
}) {
  try {
    const supabase = await createClient();

    let uid = params.userId;
    if (!uid) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      uid = user?.id;
    }

    if (!uid) return; // Cannot map anonymously easily in this setup without user context

    await supabase.from("audit_logs").insert({
      user_id: uid,
      action: params.action,
      table_name: params.tableName,
      record_id: params.recordId,
      old_data: params.oldData,
      new_data: params.newData,
      ip_address: params.ipAddress,
    } as any);
  } catch (e) {
    console.error("Audit Logging Failed:", e);
  }
}
