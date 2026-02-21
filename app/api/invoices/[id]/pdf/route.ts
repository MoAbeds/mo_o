import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderToStream } from "@react-pdf/renderer";
import InvoiceDocument from "@/components/finances/InvoiceDocument";
import React from "react"; // Added import for React to handle JSX

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { data: invoice, error } = await supabase
      .from("invoices")
      .select(
        `
                *,
                contact:contacts(first_name, last_name, company, email, phone, address, city, state, country, postal_code),
                line_items:invoice_line_items(*),
                business_profile:business_profile(*)
            `,
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !invoice) {
      return new NextResponse("Invoice not found", { status: 404 });
    }

    // Get profile explicitly if not joined properly
    let profile = invoice.business_profile;
    if (!profile || (Array.isArray(profile) && profile.length === 0)) {
      const { data: p } = await supabase
        .from("business_profile")
        .select("*")
        .eq("user_id", user.id)
        .single();
      profile = p;
    } else if (Array.isArray(profile)) {
      profile = profile[0];
    }

    const pdfStream = await renderToStream(
      React.createElement(InvoiceDocument, { invoice, profile }),
    );

    return new NextResponse(pdfStream as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${invoice.invoice_number}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Error generating PDF:", error);
    return new NextResponse("Error generating PDF", { status: 500 });
  }
}
