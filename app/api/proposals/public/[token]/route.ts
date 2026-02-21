import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  // Note: We are using service role here or we rely on the RLS public policy
  // RLS policy exists for: USING (public_token IS NOT NULL), so anon user can read.
  const supabase = await createClient();

  const { token } = await params;
  const { data: proposal, error } = (await supabase
    .from("proposals")
    .select(
      `
            *,
            users:user_id(raw_user_meta_data),
            contacts:contact_id(first_name, last_name, company, email)
        `,
    )
    .eq("public_token", token)
    .single()) as { data: any; error: any };

  if (error || !proposal) {
    return NextResponse.json(
      { error: "Document not found or invalid token." },
      { status: 404 },
    );
  }

  // Mark as viewed if it's the first time and not signed yet
  if (!proposal.viewed_at && proposal.status === "sent") {
    await supabase
      .from("proposals")
      .update({ viewed_at: new Date().toISOString(), status: "viewed" } as any)
      .eq("id", proposal.id);
  }

  return NextResponse.json(proposal);
}
