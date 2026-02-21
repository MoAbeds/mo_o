import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const supabase = await createClient();

  try {
    const body = await request.json();
    const { signature_data, agreed_to_terms } = body;

    if (!signature_data || !agreed_to_terms) {
      return NextResponse.json(
        { error: "Missing signature or terms agreement" },
        { status: 400 },
      );
    }

    const { token } = await params;
    // 1. Fetch proposal
    const { data: proposal, error: fetchError } = (await supabase
      .from("proposals")
      .select("id, status, user_id, title")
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

    // 2. Sign it
    const ip =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "Unknown";
    const userAgent = request.headers.get("user-agent") || "Unknown";

    const { error: updateError } = await supabase
      .from("proposals")
      .update({
        status: "signed",
        signed_at: new Date().toISOString(),
        signature_data,
        signature_ip: ip,
        signature_user_agent: userAgent,
      } as any)
      .eq("id", proposal.id);

    if (updateError) throw updateError;

    // 3. (Optional) Generate signed PDF & email to owner and client

    // 4. Return success
    return NextResponse.json({
      success: true,
      pdf_url: `/api/proposals/${proposal.id}/pdf?token=${token}`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
