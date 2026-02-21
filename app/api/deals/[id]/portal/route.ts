import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Get Portal Access
    const { data: access } = await supabase
      .from("client_portal_access")
      .select("*")
      .eq("deal_id", params.id)
      .eq("user_id", user.id)
      .single();

    // Get Milestones
    const { data: milestones } = await supabase
      .from("project_milestones")
      .select("*")
      .eq("deal_id", params.id)
      .order("sort_order", { ascending: true });

    // Get Deliverables
    const { data: deliverables } = await supabase
      .from("project_deliverables")
      .select("*")
      .eq("deal_id", params.id)
      .order("created_at", { ascending: false });

    // Get Messages
    const { data: messages } = await supabase
      .from("client_messages")
      .select("*")
      .eq("deal_id", params.id)
      .order("created_at", { ascending: true });

    // Also get the deal contact
    const { data: deal } = await supabase
      .from("deals")
      .select("contact_id")
      .eq("id", params.id)
      .single();

    return NextResponse.json({
      access: access || null,
      milestones: milestones || [],
      deliverables: deliverables || [],
      messages: messages || [],
      contact_id: deal?.contact_id,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const action = body.action;

    if (action === "create_portal") {
      const token = crypto.randomBytes(32).toString("hex");
      const { data, error } = await supabase
        .from("client_portal_access")
        .insert({
          deal_id: id,
          user_id: user.id,
          contact_id: body.contact_id,
          access_token: token,
          status: "active",
        })
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ access: data });
    }

    if (action === "revoke_portal") {
      const { error } = await supabase
        .from("client_portal_access")
        .update({ status: "revoked" })
        .eq("deal_id", id)
        .eq("user_id", user.id);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "create_milestone") {
      const { error } = await supabase.from("project_milestones").insert({
        deal_id: id,
        ...body.payload,
      });
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "update_milestone") {
      const { error } = await supabase
        .from("project_milestones")
        .update(body.payload)
        .eq("id", body.milestone_id)
        .eq("deal_id", id);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "delete_milestone") {
      const { error } = await supabase
        .from("project_milestones")
        .delete()
        .eq("id", body.milestone_id)
        .eq("deal_id", id);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "create_deliverable") {
      const { error } = await supabase.from("project_deliverables").insert({
        deal_id: id,
        ...body.payload,
      });
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "update_deliverable") {
      const { error } = await supabase
        .from("project_deliverables")
        .update(body.payload)
        .eq("id", body.deliverable_id)
        .eq("deal_id", id);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "send_message") {
      // Get user name for sender profile
      const { data: profile } = await supabase
        .from("business_profile")
        .select("user_name, business_name")
        .eq("user_id", user.id)
        .single();
      const senderName = profile?.user_name || "Team";

      const { error } = await supabase.from("client_messages").insert({
        deal_id: id,
        sender_type: "owner",
        sender_name: senderName,
        content: body.content,
      });
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
