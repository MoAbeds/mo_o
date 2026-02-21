import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    // Fetch original to get values
    const { data: original, error: fetchError } = (await supabase
      .from("proposals")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single()) as { data: any; error: any };

    if (fetchError || !original) {
      return NextResponse.json(
        { error: "Proposal not found" },
        { status: 404 },
      );
    }

    const { data: newProposal, error: createError } = (await supabase
      .from("proposals")
      .insert({
        user_id: user.id,
        title: original.title + " (Copy)",
        type: original.type,
        deal_id: original.deal_id,
        contact_id: original.contact_id,
        content: original.content,
        total_value: original.total_value,
        currency: original.currency,
        valid_until: original.valid_until,
        status: "draft",
        // generated token by default
      } as any)
      .select()
      .single()) as { data: any; error: any };

    if (createError) throw createError;

    return NextResponse.json(newProposal);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
