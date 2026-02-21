import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderToStream } from "@react-pdf/renderer";
import ProposalDocument from "@/components/crm/ProposalDocument";
import React from "react";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    const supabase = await createClient();
    let query = supabase
      .from("proposals")
      .select(
        `
                *,
                contacts(first_name, last_name, company, email)
            `,
      )
      .eq("id", id);

    // Security check: either a logged-in owner, or someone with the valid public token
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      if (!token) {
        return new NextResponse("Unauthorized", { status: 401 });
      }
      query = query.eq("public_token", token);
    } else {
      // Check if owner
      const { data: check } = await supabase
        .from("proposals")
        .select("user_id")
        .eq("id", id)
        .single();
      if (check && check.user_id !== user.id) {
        // Not owner. Unless they have a token.
        if (!token) return new NextResponse("Unauthorized", { status: 401 });
        query = query.eq("public_token", token);
      }
    }

    const { data: proposal, error } = await query.single();

    if (error || !proposal) {
      return new NextResponse("Proposal not found", { status: 404 });
    }

    // Try getting profile
    const { data: profile } = await supabase
      .from("business_profile")
      .select("*")
      .eq("user_id", proposal.user_id)
      .single();

    const pdfStream = await renderToStream(
      React.createElement(ProposalDocument as any, { proposal, profile }),
    );

    return new NextResponse(pdfStream as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${(proposal.title || "Proposal").replace(/[^a-zA-Z0-9]/g, "_")}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Error generating PDF:", error);
    return new NextResponse("Error generating PDF", { status: 500 });
  }
}
