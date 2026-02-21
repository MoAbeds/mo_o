import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const supabase = await createClient(); // service role action effectively under RLS bypass if needed, but we do this with public_token filter

  try {
    const body = await request.json();

    const { token } = await params;
    // 1. Fetch proposal
    const { data: proposal, error: fetchError } = (await supabase
      .from("proposals")
      .select("id, status")
      .eq("public_token", token)
      .single()) as { data: any; error: any };

    if (fetchError || !proposal) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 },
      );
    }

    if (
      proposal.status === "declined" ||
      proposal.status === "signed" ||
      proposal.status === "expired"
    ) {
      return NextResponse.json(
        { error: `Document already ${proposal.status}.` },
        { status: 400 },
      );
    }

    // 2. Decline it
    const { error: updateError } = await supabase
      .from("proposals")
      .update({
        status: "declined",
        declined_at: new Date().toISOString(),
        decline_reason: body.reason || null,
      } as any)
      .eq("id", proposal.id);

    if (updateError) throw updateError;

    // Optionally, trigger an email notification to the proposal owner here using Resend.

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
