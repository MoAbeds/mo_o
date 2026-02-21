import { NextResponse } from "next/server";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();

  try {
    const body = await request.json();
    const { userId, emailAddress, initial } = body;

    if (!userId || !emailAddress) {
      return new NextResponse("Missing userId or emailAddress", {
        status: 400,
      });
    }

    // Fetch Connection
    const { data: connection, error: connError } = await supabase
      .from("email_connections")
      .select("*")
      .eq("user_id", userId)
      .eq("email_address", emailAddress)
      .single();

    if (connError || !connection || !connection.access_token) {
      return new NextResponse("Connection not found or missing tokens", {
        status: 404,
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

    // Update tokens in DB if they got refreshed
    oauth2Client.on("tokens", async (tokens) => {
      const updates: any = { access_token: tokens.access_token };
      if (tokens.refresh_token) updates.refresh_token = tokens.refresh_token;
      if (tokens.expiry_date)
        updates.token_expires_at = new Date(tokens.expiry_date).toISOString();

      await supabase
        .from("email_connections")
        .update(updates)
        .eq("id", connection.id);
    });

    // Sync Logic
    // For production, this should ideally use gmail.users.history.list with connection.history_id.
    // For this implementation, we will perform a list search for recent messages to ensure we map properly.
    // `initial: true` means fetch last 90 days. Else fetch last few days.
    const q = initial ? "newer_than:90d" : "newer_than:3d";

    const listRes = await gmail.users.messages.list({
      userId: "me",
      maxResults: initial ? 100 : 20, // Keep it light for Demo limit
      q: q,
    });

    const messages = listRes.data.messages || [];
    if (messages.length === 0) {
      return NextResponse.json({ success: true, processed: 0 });
    }

    // Fetch all possible contacts for this user to map against
    const { data: contacts } = await supabase
      .from("contacts")
      .select("id, email")
      .eq("user_id", userId)
      .not("email", "is", null);

    const contactMap = new Map(
      (contacts || []).map((c) => [c.email?.toLowerCase(), c.id]),
    );

    let processed = 0;

    // Process each message (specifically grouped by thread)
    for (const msg of messages) {
      try {
        // Fetch full message to get headers
        const fullMsg = await gmail.users.messages.get({
          userId: "me",
          id: msg.id!,
          format: "metadata",
          metadataHeaders: ["From", "To", "Subject"],
        });

        const headers = fullMsg.data.payload?.headers || [];
        const fromHeader = headers.find((h) => h.name === "From")?.value || "";
        const toHeader = headers.find((h) => h.name === "To")?.value || "";
        const subject =
          headers.find((h) => h.name === "Subject")?.value || "No Subject";
        const threadId = fullMsg.data.threadId;

        // Extract pure email address from "Name <email@domain.com>" format
        const extractEmail = (str: string) => {
          const match = str.match(/<(.+)>/);
          return match ? match[1].toLowerCase() : str.trim().toLowerCase();
        };

        const fromEmail = extractEmail(fromHeader);
        const toEmail = extractEmail(toHeader);

        // Check if this thread involves a known CRM contact
        let matchedContactId = null;

        // If the user received the email, the sender (From) might be the contact
        if (
          contactMap.has(fromEmail) &&
          fromEmail !== emailAddress.toLowerCase()
        ) {
          matchedContactId = contactMap.get(fromEmail);
        }
        // If the user sent the email, the receiver (To) might be the contact
        else if (
          contactMap.has(toEmail) &&
          toEmail !== emailAddress.toLowerCase()
        ) {
          matchedContactId = contactMap.get(toEmail);
        }

        // Upsert Thread record
        const { error: threadError } = await supabase
          .from("email_threads")
          .upsert(
            {
              user_id: userId,
              connection_id: connection.id,
              thread_id: threadId!,
              subject: subject,
              contact_id: matchedContactId || null, // Might be null if it's an unmatched email, we can choose to store it anyway or ignore. We store.
              last_message_at: new Date(
                Number(fullMsg.data.internalDate),
              ).toISOString(),
              snippet: fullMsg.data.snippet,
              is_unread: fullMsg.data.labelIds?.includes("UNREAD") || false,
            },
            {
              onConflict: "user_id,thread_id",
            },
          );

        if (!threadError) processed++;
      } catch (err) {
        console.error(`Failed mapping message ${msg.id}`, err);
      }
    }

    // Update history ID
    const profile = await gmail.users.getProfile({ userId: "me" });
    await supabase
      .from("email_connections")
      .update({ history_id: profile.data.historyId?.toString() })
      .eq("id", connection.id);

    return NextResponse.json({ success: true, processed });
  } catch (error: any) {
    console.error("Gmail Sync Error:", error);
    return new NextResponse(`Sync failed: ${error.message}`, { status: 500 });
  }
}
