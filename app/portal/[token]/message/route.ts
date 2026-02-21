import { createClient } from "@supabase/supabase-js";
import { type Database } from "@/types/database.types";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const { content } = await req.json();
    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: "Content is required" },
        { status: 400 },
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient<Database>(supabaseUrl, supabaseKey);

    // 1. Verify token
    const { data: access, error: accessError } = await supabase
      .from("client_portal_access")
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

    const contact = Array.isArray(access.contacts)
      ? access.contacts[0]
      : access.contacts;
    const clientName = contact
      ? `${contact.first_name} ${contact.last_name}`
      : "Client";

    // 2. Insert Message
    const { error: insertError } = await supabase
      .from("client_messages")
      .insert({
        deal_id: access.deal_id,
        sender_type: "client",
        sender_name: clientName,
        content: content.trim(),
      });

    if (insertError) {
      throw insertError;
    }

    // 3. Create Notification for the Deal Owner
    try {
      const { dispatchNotification } =
        await import("@/lib/notifications/dispatch");
      await dispatchNotification({
        user_id: access.user_id,
        title: "New Portal Message",
        body: `${clientName} sent a message: "${content.trim().substring(0, 50)}..."`,
        channels: ["in-app", "push", "openclaw"],
      });
    } catch (e) {
      console.warn("Could not dispatch notification automatically", e);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Portal message error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
