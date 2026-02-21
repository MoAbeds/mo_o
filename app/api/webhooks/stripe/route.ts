import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "dummy", {
  apiVersion: "2024-12-18.acacia",
});

// We need a service role client to bypass RLS since the webhook isn't authenticated as a user
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dummy.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "dummy",
);

export async function POST(req: Request) {
  const payload = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return new NextResponse("Webhook Secret Missing", { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err: any) {
    console.error(`Webhook Error: ${err.message}`);
    return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    const invoiceId = session.metadata?.invoice_id;

    if (invoiceId) {
      // Fetch current invoice state
      const { data: invoice } = await supabaseAdmin
        .from("invoices")
        .select("*")
        .eq("id", invoiceId)
        .single();

      if (invoice) {
        const amountPaid = (session.amount_total || 0) / 100; // Convert cents to dollars
        const newTotalPaid = Number(invoice.amount_paid) + amountPaid;
        const newAmountDue = Math.max(0, Number(invoice.total) - newTotalPaid);

        const newStatus = newAmountDue <= 0 ? "paid" : "partially_paid";

        // Update Invoice
        await supabaseAdmin
          .from("invoices")
          .update({
            amount_paid: newTotalPaid,
            amount_due: newAmountDue,
            status: newStatus,
            paid_at:
              newStatus === "paid" ? new Date().toISOString() : invoice.paid_at,
            updated_at: new Date().toISOString(),
          })
          .eq("id", invoiceId);

        // Insert Payment Record
        await supabaseAdmin.from("invoice_payments").insert({
          invoice_id: invoiceId,
          amount: amountPaid,
          payment_date: new Date().toISOString().split("T")[0],
          payment_method: "Stripe",
          reference: session.payment_intent as string,
          notes: `Stripe Checkout Session: ${session.id}`,
          stripe_charge_id: session.payment_intent as string,
        });

        // Also auto-log as Income in finances
        await supabaseAdmin.from("expenses").insert({
          user_id: invoice.user_id,
          title: `Invoice Payment: ${invoice.invoice_number}`,
          amount: amountPaid,
          category: "Sales",
          mode: "income",
          date: new Date().toISOString().split("T")[0],
          invoice_id: invoiceId,
        });

        // Update Deal to closed_won if applicable
        if (invoice.deal_id && newStatus === "paid") {
          await supabaseAdmin
            .from("deals")
            .update({
              stage: "closed_won",
              actual_close_date: new Date().toISOString().split("T")[0],
              updated_at: new Date().toISOString(),
            })
            .eq("id", invoice.deal_id);
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
