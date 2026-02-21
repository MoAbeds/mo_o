import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get("limit") || "50");
  const status = searchParams.get("status");
  const deal_id = searchParams.get("deal_id");

  let query = supabase
    .from("proposals")
    .select(
      `
            *,
            contacts(first_name, last_name, email, company),
            deals(title, value, stage)
        `,
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (status) query = query.eq("status", status);
  if (deal_id) query = query.eq("deal_id", deal_id);

  const { data: proposals, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(proposals);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    const { data: proposal, error } = await supabase
      .from("proposals")
      .insert({
        user_id: user.id,
        title: body.title || "Untitled Document",
        type: body.type || "proposal",
        deal_id: body.deal_id || null,
        contact_id: body.contact_id || null,
        content: body.content || [],
        total_value: body.total_value || 0,
        currency: body.currency || "USD",
        valid_until: body.valid_until || null,
        status: "draft",
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(proposal);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
