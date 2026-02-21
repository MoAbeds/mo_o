import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "dummy", {
  apiVersion: "2024-12-18.acacia", // latest version or appropriate version
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    // This is a public route, accessed by the client viewing the invoice
    const supabase = await createClient();

    // Fetch invoice with profile to get currency
    const { data: invoice, error } = await supabase
      .from("invoices")
      .select(
        `
                *,
                business_profile(*)
            `,
      )
      .eq("id", id)
      .single();

    if (error || !invoice) {
      return new NextResponse("Invoice not found", { status: 404 });
    }

    if (invoice.status === "paid") {
      return NextResponse.json(
        { error: "Invoice is already paid" },
        { status: 400 },
      );
    }

    if (invoice.amount_due <= 0) {
      return NextResponse.json({ error: "No amount due" }, { status: 400 });
    }

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: invoice.currency.toLowerCase(),
            product_data: {
              name: `Invoice ${invoice.invoice_number}`,
            },
            unit_amount: Math.round(invoice.amount_due * 100), // Stripe expects amounts in cents
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/invoice/${invoice.public_token}?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/invoice/${invoice.public_token}?canceled=true`,
      metadata: {
        invoice_id: invoice.id,
        user_id: invoice.user_id, // The business owner
      },
    });

    // Update invoice with the generated payment link
    if (session.url) {
      await supabase
        .from("invoices")
        .update({
          stripe_payment_link_url: session.url,
        })
        .eq("id", invoice.id);
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Error creating Stripe checkout session:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
