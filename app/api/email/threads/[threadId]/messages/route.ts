import { NextResponse } from "next/server";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ threadId: string }> },
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { threadId } = await params;

    // Get the thread mapping to find the connection
    const { data: thread, error: threadError } = (await supabase
      .from("email_threads")
      .select(
        "*, email_connections(access_token, refresh_token, token_expires_at, is_active)",
      )
      .eq("thread_id", threadId)
      .eq("user_id", user.id)
      .single()) as { data: any; error: any };

    if (threadError || !thread || !thread.email_connections) {
      return new NextResponse("Thread mapping not found", { status: 404 });
    }

    const conn = Array.isArray(thread.email_connections)
      ? thread.email_connections[0]
      : thread.email_connections;

    if (!conn.is_active) {
      return new NextResponse(
        "Email connection is not active. Please reconnect.",
        { status: 400 },
      );
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    );

    oauth2Client.setCredentials({
      access_token: conn.access_token,
      refresh_token: conn.refresh_token,
      expiry_date: conn.token_expires_at
        ? new Date(conn.token_expires_at).getTime()
        : null,
    });

    const gmail = google.gmail({ version: "v1", auth: oauth2Client });

    const res = await gmail.users.threads.get({
      userId: "me",
      id: threadId,
      format: "full",
    });

    const messages = res.data.messages || [];

    // Parse messages to a cleaner format focusing on HTML or Text body
    const parsedMessages = messages.map((msg) => {
      const getHeader = (name: string) =>
        msg.payload?.headers?.find(
          (h) => h.name?.toLowerCase() === name.toLowerCase(),
        )?.value || "";

      let bodyData = "";

      // Try to find the HTML or plain text body
      const findBody = (parts: any[]) => {
        for (const part of parts) {
          if (part.mimeType === "text/html" && part.body?.data) {
            bodyData = Buffer.from(part.body.data, "base64").toString("utf8");
            return true;
          }
          if (part.mimeType === "text/plain" && part.body?.data && !bodyData) {
            bodyData = Buffer.from(part.body.data, "base64").toString("utf8");
          }
          if (part.parts) {
            if (findBody(part.parts)) return true;
          }
        }
        return false;
      };

      if (msg.payload?.parts) {
        findBody(msg.payload.parts);
      } else if (msg.payload?.body?.data) {
        bodyData = Buffer.from(msg.payload.body.data, "base64").toString(
          "utf8",
        );
      }

      return {
        id: msg.id,
        threadId: msg.threadId,
        snippet: msg.snippet,
        internalDate: msg.internalDate,
        from: getHeader("From"),
        to: getHeader("To"),
        date: getHeader("Date"),
        subject: getHeader("Subject"),
        body: bodyData,
        isUnread: msg.labelIds?.includes("UNREAD"),
      };
    });

    // Mark thread as read if requested or simply by viewing it (optional based on UX preference)
    // Let's remove UNREAD label asynchronously if any message is unread
    const unreadMsgIds = parsedMessages
      .filter((m) => m.isUnread)
      .map((m) => m.id!);
    if (unreadMsgIds.length > 0) {
      gmail.users.messages
        .batchModify({
          userId: "me",
          requestBody: {
            ids: unreadMsgIds,
            removeLabelIds: ["UNREAD"],
          },
        })
        .catch(console.error);

      // Update local DB to reflect read status
      supabase
        .from("email_threads")
        .update({ is_unread: false } as any)
        .eq("thread_id", threadId)
        .then();
    }

    return NextResponse.json({
      threadId: threadId,
      subject: thread.subject,
      messages: parsedMessages,
    });
  } catch (error: any) {
    console.error("Error fetching messages:", error);
    return new NextResponse(`Failed to fetch messages: ${error.message}`, {
      status: 500,
    });
  }
}
