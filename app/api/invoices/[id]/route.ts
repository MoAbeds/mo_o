import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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

    const { data, error } = await supabase
      .from("invoices")
      .select(
        `
                *,
                contact:contacts(first_name, last_name, company, email),
                deal:deals(title),
                line_items:invoice_line_items(*),
                payments:invoice_payments(*)
            `,
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error) {
      console.error("Error fetching invoice:", error);
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in GET /api/invoices/[id]:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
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

    // Verify ownership and status
    const { data: currentInv } = await supabase
      .from("invoices")
      .select("status")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (!currentInv) {
      return new NextResponse("Not Found", { status: 404 });
    }

    if (
      currentInv.status !== "draft" &&
      currentInv.status !== "overdue" &&
      currentInv.status !== "sent"
    ) {
      // Usually, only draft invoices can have their totals/line items modified freely.
      return NextResponse.json(
        { error: "Cannot modify active invoice" },
        { status: 400 },
      );
    }

    const body = await req.json();
    const { line_items, ...updates } = body;

    // Update the invoice record
    const { error: invoiceError } = await supabase
      .from("invoices")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);

    if (invoiceError) throw invoiceError;

    // Update line items if provided
    if (line_items) {
      // Delete existing
      await supabase.from("invoice_line_items").delete().eq("invoice_id", id);

      // Insert new
      if (line_items.length > 0) {
        const itemsToInsert = line_items.map((item: any) => ({
          ...item,
          invoice_id: id,
        }));
        const { error: itemsError } = await supabase
          .from("invoice_line_items")
          .insert(itemsToInsert);
        if (itemsError) throw itemsError;
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in PATCH /api/invoices/[id]:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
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

    // Soft delete: change status to cancelled
    const { error } = await supabase
      .from("invoices")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error cancelling invoice:", error);
      return NextResponse.json(
        { error: "Failed to cancel invoice" },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in DELETE /api/invoices/[id]:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
