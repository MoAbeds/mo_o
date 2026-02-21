import { createClient } from "@supabase/supabase-js";
import { type Database } from "@/types/database.types";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string; deliverable_id: string }> },
) {
  try {
    const { token, deliverable_id } = await params;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient<Database>(supabaseUrl, supabaseKey);

    // 1. Verify token
    const { data: access, error: accessError } = await supabase
      .select(
        "id, status, expires_at, deal_id, user_id, contacts(first_name, last_name)",
      )
      .eq("access_token", token)
      .eq("status", "active")
      .single();

    if (accessError || !access) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 },
      );
    }
    if (access.expires_at && new Date(access.expires_at) < new Date()) {
      return NextResponse.json({ error: "Token expired" }, { status: 401 });
    }

    // 2. Verify deliverable belongs to this deal
    const { data: deliverable, error: delError } = await supabase
      .from("project_deliverables")
      .select("id, title")
      .eq("id", deliverable_id)
      .eq("deal_id", access.deal_id)
      .single();

    if (delError || !deliverable) {
      return NextResponse.json(
        { error: "Deliverable not found" },
        { status: 404 },
      );
    }

    // 3. Mark approved
    const { error: updateError } = await supabase
      .from("project_deliverables")
      .update({ status: "approved" })
      .eq("id", deliverable.id);

    if (updateError) {
      throw updateError;
    }

    // 4. Create Notification for the Deal Owner
    const contact = Array.isArray(access.contacts)
      ? access.contacts[0]
      : access.contacts;
    const clientName = contact
      ? `${contact.first_name} ${contact.last_name}`
      : "A client";

    // This assumes you have the `dispatchNotification` function from Prompt 39 available.
    // We'll simulate its logical insertion or use it if imported.
    // For simplicity, we can insert directly into a notifications table or just logs.
    // In a real implementation with Prompt 39, we would import `dispatchNotification` from `lib/notifications/dispatch`.
    try {
      const { dispatchNotification } =
        await import("@/lib/notifications/dispatch");
      await dispatchNotification({
        user_id: access.user_id,
        title: "Deliverable Approved",
        body: `${clientName} approved: ${deliverable.title}`,
        channels: ["in-app", "push", "openclaw"],
      });
    } catch (e) {
      // Fallback if dispatchNotification is not found
      console.warn("Could not dispatch notification automatically", e);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Deliverable approval error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
