import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logAuditAction } from "@/lib/audit/log";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Gather Core Workspace Data (GDPR Portability)
    const workspacesRes = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id);
    const workspaceIds = workspacesRes.data?.map((w: any) => w.id) || [];

    const [
      { data: profile },
      { data: workspaces },
      { data: members },
      { data: permissions },
      { data: deals },
      { data: contacts },
      { data: tasks },
      { data: emails },
      { data: campaigns },
      { data: templates },
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("workspaces").select("*").eq("owner_id", user.id),
      supabase.from("workspace_members").select("*").eq("user_id", user.id),
      supabase
        .from("module_permissions")
        .select("*")
        .in("workspace_id", workspaceIds),
      supabase.from("deals").select("*").eq("user_id", user.id),
      supabase.from("contacts").select("*").eq("user_id", user.id),
      supabase.from("tasks").select("*").eq("user_id", user.id),
      supabase.from("email_accounts").select("*").eq("user_id", user.id),
      supabase.from("campaigns").select("*").eq("user_id", user.id),
      supabase.from("email_templates").select("*").eq("user_id", user.id),
    ]);

    const exportPayload = {
      metadata: {
        exported_at: new Date().toISOString(),
        user_id: user.id,
        email: user.email,
        compliance: "GDPR Article 20 Right to Data Portability",
      },
      data: {
        profile,
        workspaces,
        members,
        permissions,
        deals,
        contacts,
        tasks,
        email_integration: {
          accounts: emails,
          templates,
          campaigns,
        },
      },
    };

    // Log the export action (Immutable Audit Trail)
    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("remote-addr") ||
      "unknown";
    await logAuditAction({
      userId: user.id,
      action: "EXPORT",
      tableName: "ALL",
      ipAddress: ipAddress,
    });

    const jsonString = JSON.stringify(exportPayload, null, 2);

    // Return a response that triggers a file download in the browser
    return new Response(jsonString, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="apex_os_data_export_${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
