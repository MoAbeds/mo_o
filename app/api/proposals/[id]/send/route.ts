import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    // Fetch proposal details and related contact/user
    const { data: proposal, error: fetchError } = (await supabase
      .from("proposals")
      .select(
        `
                *,
                contacts(first_name, last_name, email),
                users:user_id(raw_user_meta_data)
            `,
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .single()) as { data: any; error: any };

    if (fetchError || !proposal) {
      return NextResponse.json(
        { error: "Proposal not found" },
        { status: 404 },
      );
    }

    const contact = Array.isArray(proposal.contacts)
      ? proposal.contacts[0]
      : proposal.contacts;

    if (!contact || !contact.email) {
      return NextResponse.json(
        { error: "Attached contact has no email address." },
        { status: 400 },
      );
    }

    // Generate public token if it doesn't exist
    let token = proposal.public_token;
    if (!token) {
      const { data: updatedProposal } = (await supabase
        .from("proposals")
        .update({
          public_token:
            Math.random().toString(36).substring(2, 15) +
            Math.random().toString(36).substring(2, 15),
        } as any)
        .eq("id", proposal.id)
        .select()
        .single()) as { data: any; error: any };
      token = updatedProposal?.public_token;
    }

    // Set status to sent
    await supabase
      .from("proposals")
      .update({ status: "sent", sent_at: new Date().toISOString() } as any)
      .eq("id", proposal.id);

    // Build Public URL mapping to our client-facing view
    const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
    const host = request.headers.get("host") || "localhost:3000";
    const publicUrl = `${protocol}://${host}/proposal/${token}`;

    const senderName =
      proposal.users?.raw_user_meta_data?.full_name || "Apex OS User";
    const typeName =
      proposal.type === "contract"
        ? "Contract"
        : proposal.type === "sow"
          ? "Statement of Work"
          : "Proposal";

    // Send Email via Resend
    if (process.env.RESEND_API_KEY) {
      await resend.emails.send({
        from: "APEX OS <hello@mail.benb126.com>",
        to: [contact.email],
        subject: `${senderName} has sent you a ${typeName}: ${proposal.title}`,
        html: `
                    <div style="font-family: sans-serif; max-w: 600px; margin: 0 auto; color: #111;">
                        <h2 style="color: #111;">Interaction Required</h2>
                        <p>Hi ${contact.first_name || "there"},</p>
                        <p><strong>${senderName}</strong> has prepared a ${typeName} for you to review and sign.</p>
                        <p><strong>Document Title:</strong> ${proposal.title}</p>
                        
                        <div style="margin: 30px 0;">
                            <a href="${publicUrl}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                                View & Sign Document
                            </a>
                        </div>
                        
                        <p style="color: #666; font-size: 13px;">
                            If the button doesn't work, copy and paste this link into your browser:<br/>
                            <a href="${publicUrl}">${publicUrl}</a>
                        </p>
                    </div>
                `,
      });
    }

    return NextResponse.json({ success: true, publicUrl });
  } catch (error: any) {
    console.error("Failed to send proposal", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
