import { NextResponse } from "next/server";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";
import { Resend } from "resend";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      to,
      subject,
      htmlBody,
      thread_id,
      contact_id,
      deal_id,
      emailSendId,
      testMode,
    } = body;

    // --- BRANCH 1: Cold Email Campaign Sending (Existing functionality) ---
    if (emailSendId) {
      const { data: send, error: sendErr } = await supabase
        .from("email_sends")
        .select("*, campaign:campaigns(email_account_id)")
        .eq("id", emailSendId)
        .single();

      if (sendErr || !send)
        return Response.json(
          { error: "Email send not found" },
          { status: 404 },
        );

      const accountId = (send.campaign as any)?.email_account_id;
      const apiKey = accountId
        ? (
            await supabase
              .from("email_accounts")
              .select("api_key,from_name,from_email")
              .eq("id", accountId)
              .single()
          ).data
        : null;

      const resendKey = apiKey?.api_key ?? process.env.RESEND_API_KEY;
      if (!resendKey)
        return Response.json(
          { error: "No Resend API key configured" },
          { status: 400 },
        );

      if (testMode) {
        await supabase
          .from("email_sends")
          .update({ status: "sent", sent_at: new Date().toISOString() } as any)
          .eq("id", emailSendId);
        return Response.json({ success: true, testMode: true });
      }

      const resend = new Resend(resendKey);
      const result = await resend.emails.send({
        from: apiKey?.from_email
          ? `${apiKey.from_name} <${apiKey.from_email}>`
          : "APEX OS <hello@mail.benb126.com>",
        to: [send.to_email],
        subject: send.subject,
        html: send.personalized_body ?? send.body_html,
        text: send.personalized_body?.replace(/<[^>]+>/g, "") ?? undefined,
      });

      await supabase
        .from("email_sends")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          message_id: result.data?.id ?? null,
        } as any)
        .eq("id", emailSendId);

      return Response.json({ success: true, messageId: result.data?.id });
    }

    // --- BRANCH 2: Direct 1-to-1 Gmail Sending (New Integration) ---

    if (!to || !htmlBody) {
      return new NextResponse("Missing required fields for direct email", {
        status: 400,
      });
    }

    const { data: connection, error: connError } = await supabase
      .from("email_connections")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .limit(1)
      .single();

    if (connError || !connection) {
      return new NextResponse("No active Gmail connection found.", {
        status: 400,
      });
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    );

    oauth2Client.setCredentials({
      access_token: connection.access_token,
      refresh_token: connection.refresh_token,
      expiry_date: connection.token_expires_at
        ? new Date(connection.token_expires_at).getTime()
        : null,
    });

    const gmail = google.gmail({ version: "v1", auth: oauth2Client });

    const messageParts = [
      `To: ${to}`,
      `Subject: ${subject || "No Subject"}`,
      "Content-Type: text/html; charset=utf-8",
      "MIME-Version: 1.0",
    ];

    if (thread_id) {
      const threadData = await gmail.users.threads.get({
        userId: "me",
        id: thread_id,
        format: "metadata",
      });
      const msgs = threadData.data.messages;
      if (msgs && msgs.length > 0) {
        const headMsgHeaders = msgs[msgs.length - 1].payload?.headers;
        const messageId = headMsgHeaders?.find(
          (h) => h.name.toLowerCase() === "message-id",
        )?.value;
        if (messageId) {
          messageParts.push(`In-Reply-To: ${messageId}`);
          messageParts.push(`References: ${messageId}`);
        }
      }
    }

    messageParts.push("", htmlBody);

    const rawMessage = Buffer.from(messageParts.join("\n"))
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    const sendRes = await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: rawMessage,
        threadId: thread_id || undefined,
      },
    });

    const sentMessageId = sendRes.data.id;
    const sentThreadId = sendRes.data.threadId;

    if (sentThreadId) {
      await supabase.from("email_threads").upsert(
        {
          user_id: user.id,
          connection_id: connection.id,
          thread_id: sentThreadId,
          subject: subject || "No Subject",
          contact_id: contact_id || null,
          deal_id: deal_id || null,
          last_message_at: new Date().toISOString(),
          snippet: htmlBody.replace(/<[^>]*>?/gm, "").substring(0, 100),
          is_unread: false,
        },
        {
          onConflict: "user_id,thread_id",
        },
      );
    }

    return NextResponse.json({
      success: true,
      messageId: sentMessageId,
      threadId: sentThreadId,
    });
  } catch (error: any) {
    console.error("Email Send Error:", error);
    return new NextResponse(`Failed to send email: ${error.message}`, {
      status: 500,
    });
  }
}
