import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const supabase = await createClient();

    const { token } = await params;
    // No auth required, fetching by secure token
    const { data: invoice, error } = (await supabase
      .from("invoices")
      .select(
        `
                *,
                contact:contacts(first_name, last_name, company, email, phone, address, city, state, country, postal_code),
                line_items:invoice_line_items(*),
                business_profile(*)
            `,
      )
      .eq("public_token", token)
      .single()) as { data: any; error: any };

    if (error || !invoice) {
      console.error("Error fetching public invoice:", error);
      return NextResponse.json(
        { error: "Invoice not found or invalid token" },
        { status: 404 },
      );
    }

    // If viewed for the first time or not by owner, record view
    // Note: For a truly robust system, we'd check if the request is from the owner
    // For now, if status is 'sent', moving it to 'viewed'
    if (invoice.status === "sent") {
      await supabase
        .from("invoices")
        .update({
          status: "viewed",
          viewed_at: new Date().toISOString(),
        } as any)
        .eq("id", invoice.id);
    }

    return NextResponse.json(invoice);
  } catch (error) {
    console.error("Error in GET /api/public/invoices/[token]:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
