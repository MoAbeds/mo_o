import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { Resend } from "resend";
import { renderToBuffer } from "@react-pdf/renderer";
import InvoiceDocument from "@/components/finances/InvoiceDocument";
import React from "react";

const resend = new Resend(process.env.RESEND_API_KEY || "re_stub");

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

    const body = await req.json();
    const { to, subject, message, include_pdf = true } = body;

    // Fetch invoice with details
    const { data: invoice, error } = await supabase
      .from("invoices")
      .select(
        `
                *,
                contact:contacts(*),
                line_items:invoice_line_items(*),
                business_profile(*)
            `,
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !invoice) {
      return new NextResponse("Invoice not found", { status: 404 });
    }

    if (!process.env.RESEND_API_KEY) {
      console.warn("RESEND_API_KEY is not set. Simulating email send.");
      // Mark as sent in DB anyway for demo purposes
      await supabase
        .from("invoices")
        .update({
          status: invoice.status === "draft" ? "sent" : invoice.status,
          sent_at: new Date().toISOString(),
        })
        .eq("id", invoice.id);
      return NextResponse.json({ success: true, simulated: true });
    }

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

    let attachments = [];

    // Generate PDF on the fly
    if (include_pdf) {
      const pdfBuffer = await renderToBuffer(
        React.createElement(InvoiceDocument, { invoice, profile }),
      );
      attachments.push({
        filename: `Invoice_${invoice.invoice_number}.pdf`,
        content: pdfBuffer,
      });
    }

    const publicLink = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/invoice/${invoice.public_token}`;

    // Build crisp HTML Email
    const htmlContent = `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
                <h2>New Invoice from ${profile?.business_name || "Us"}</h2>
                <p>Hi ${invoice.contact?.first_name || "there"},</p>
                <p>${message || "Please find your invoice attached."}</p>
                
                <div style="background-color: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p style="margin: 0 0 10px 0;"><strong>Invoice Number:</strong> ${invoice.invoice_number}</p>
                    <p style="margin: 0 0 10px 0;"><strong>Amount Due:</strong> $${invoice.amount_due}</p>
                    <p style="margin: 0;"><strong>Due Date:</strong> ${invoice.due_date}</p>
                </div>

                <a href="${publicLink}" style="display: inline-block; background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin-bottom: 20px;">
                    View & Pay Invoice Online
                </a>

                <p style="font-size: 12px; color: #666;">
                    Thank you for your business!<br/>
                    ${profile?.business_name || ""}
                </p>
            </div>
        `;

    const { data: emailData, error: emailError } = await resend.emails.send({
      from: "Apex OS <invoices@onboarding.resend.dev>", // Update with verified domain in prod
      to: [to || invoice.contact?.email],
      subject:
        subject ||
        `Invoice ${invoice.invoice_number} from ${profile?.business_name || "us"}`,
      html: htmlContent,
      attachments,
    });

    if (emailError) {
      console.error("Resend error:", emailError);
      return NextResponse.json(
        { error: "Failed to send email" },
        { status: 500 },
      );
    }

    // Update status
    await supabase
      .from("invoices")
      .update({
        status: invoice.status === "draft" ? "sent" : invoice.status,
        sent_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoice.id);

    return NextResponse.json({ success: true, emailId: emailData?.id });
  } catch (error) {
    console.error("Error in POST /api/invoices/[id]/send:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
