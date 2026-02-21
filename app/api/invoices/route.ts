import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const contactId = searchParams.get("contact_id");

    let q = supabase
      .from("invoices")
      .select(
        "*, contact:contacts(first_name, last_name, company), deal:deals(title)",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (status && status !== "all") {
      q = q.eq("status", status);
    }
    if (contactId) {
      q = q.eq("contact_id", contactId);
    }

    const { data, error } = await q;

    if (error) {
      console.error("Error fetching invoices:", error);
      return NextResponse.json(
        { error: "Failed to fetch invoices" },
        { status: 500 },
      );
    }

    // Auto-detect overdue on read
    const today = new Date().toISOString().split("T")[0];
    const processed =
      data?.map((inv) => {
        if (
          inv.due_date &&
          inv.due_date < today &&
          !["paid", "cancelled"].includes(inv.status)
        ) {
          return { ...inv, _is_overdue: true };
        }
        return inv;
      }) || [];

    return NextResponse.json(processed);
  } catch (error) {
    console.error("Error in GET /api/invoices:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { line_items, ...invoiceData } = body;

    // Ensure we have an invoice number
    let invoiceNumber = invoiceData.invoice_number;
    if (!invoiceNumber) {
      const { data: numData, error: rpcError } = await supabase.rpc(
        "get_next_invoice_number",
        { p_user_id: user.id },
      );
      if (rpcError) throw rpcError;
      invoiceNumber = numData;
    }

    // Create Invoice
    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .insert({
        ...invoiceData,
        invoice_number: invoiceNumber,
        user_id: user.id,
      })
      .select()
      .single();

    if (invoiceError) throw invoiceError;

    // Create Line Items if present
    let createdLineItems = [];
    if (line_items && line_items.length > 0) {
      const itemsToInsert = line_items.map((item: any) => ({
        ...item,
        invoice_id: invoice.id,
      }));

      const { data: itemsData, error: itemsError } = await supabase
        .from("invoice_line_items")
        .insert(itemsToInsert)
        .select();

      if (itemsError) throw itemsError;
      createdLineItems = itemsData;
    }

    return NextResponse.json({ ...invoice, line_items: createdLineItems });
  } catch (error) {
    console.error("Error in POST /api/invoices:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
