import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(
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

    // Fetch invoice
    const { data: invoice, error: fetchError } = await supabase
      .from("invoices")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !invoice) {
      return new NextResponse("Invoice not found", { status: 404 });
    }

    const body = await req.json();
    const { amount, payment_date, payment_method, reference, notes } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: "Invalid payment amount" },
        { status: 400 },
      );
    }

    // 1. Create Payment Record
    const { error: paymentError } = await supabase
      .from("invoice_payments")
      .insert({
        invoice_id: id,
        amount,
        payment_date,
        payment_method,
        reference,
        notes,
      });

    if (paymentError) throw paymentError;

    // 2. Compute new totals
    const newAmountPaid = Number(invoice.amount_paid) + Number(amount);
    const newAmountDue = Math.max(0, Number(invoice.total) - newAmountPaid);
    let newStatus = invoice.status;

    if (newAmountDue <= 0) {
      newStatus = "paid";
    } else if (newAmountPaid > 0) {
      newStatus = "partially_paid";
    }

    // 3. Update Invoice
    const { error: updateError } = await supabase
      .from("invoices")
      .update({
        amount_paid: newAmountPaid,
        amount_due: newAmountDue,
        status: newStatus,
        paid_at:
          newStatus === "paid" ? new Date().toISOString() : invoice.paid_at,
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoice.id);

    if (updateError) throw updateError;

    // 4. If fully paid, optionally auto-log income and win deal
    if (newStatus === "paid") {
      // Auto-log income expense
      await supabase.from("expenses").insert({
        user_id: user.id,
        title: `Payment: ${invoice.invoice_number}`,
        amount: newAmountPaid,
        category: "Revenue",
        mode: "business",
        date: payment_date || new Date().toISOString().split("T")[0],
        invoice_id: invoice.id,
      });

      // If linked to a deal, mark it won
      if (invoice.deal_id) {
        await supabase
          .from("deals")
          .update({
            stage: "won",
            actual_close_date: new Date().toISOString().split("T")[0],
            updated_at: new Date().toISOString(),
          })
          .eq("id", invoice.deal_id);
      }
    }

    return NextResponse.json({ success: true, newStatus, newAmountDue });
  } catch (error) {
    console.error("Error in POST /api/invoices/[id]/payment:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
