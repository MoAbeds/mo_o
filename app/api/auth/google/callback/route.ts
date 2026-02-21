import { NextResponse } from "next/server";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";

// Cryptographic token storage should ideally be encrypted with AES before Supabase storing,
// For this tutorial implementation, we will store them directly, assuming RLS & Auth are secure.
// In production, encrypt `tokens.refresh_token` with a server-side secret.

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const stateParam = searchParams.get("state");

  if (!code || !stateParam) {
    return new NextResponse("Missing OAuth code or state", { status: 400 });
  }

  let origin = "/settings";
  let userId = null;

  try {
    const stateDecoded = JSON.parse(
      Buffer.from(stateParam, "base64").toString("ascii"),
    );
    origin = stateDecoded.origin || "/settings";
    userId = stateDecoded.userId;
  } catch (e) {
    console.error("Failed to decode state matching auth route.");
  }

  const supabase = await createClient();

  // Fallback: Verify identity if state missing userId
  if (!userId) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return new NextResponse("Unauthorized", { status: 401 });
    userId = user.id;
  } else {
    // Enforce strong check: the current session must match the one who initiated.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) {
      return new NextResponse("Unauthorized or session mismatch", {
        status: 401,
      });
    }
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI ||
      `${process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://" + request.headers.get("host")}/api/auth/google/callback`,
  );

  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get Email Address Profile
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();
    const emailAddress = userInfo.data.email;

    if (!emailAddress) {
      throw new Error("Could not retrieve email address from Google profile.");
    }

    // Get current History ID for incremental sync starting point
    const gmail = google.gmail({ version: "v1", auth: oauth2Client });
    const profile = await gmail.users.getProfile({ userId: "me" });
    const historyId = profile.data.historyId;

    // Save Connection to DB
    const { error: dbError } = await supabase.from("email_connections").upsert(
      {
        user_id: userId,
        provider: "gmail",
        email_address: emailAddress,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token || null, // Might be null if not first consent. Update only if exists.
        token_expires_at: tokens.expiry_date
          ? new Date(tokens.expiry_date).toISOString()
          : null,
        history_id: historyId?.toString() || null,
        is_active: true,
      },
      {
        onConflict: "user_id,email_address",
      },
    );

    if (dbError) throw dbError;

    // Fire off initial full sync asynchronously via Edge function / regular route
    // In this implementation, we can fetch the route without awaiting it.
    const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
    const host = request.headers.get("host") || "localhost:3000";
    fetch(`${protocol}://${host}/api/email/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Propagate cookie to maintain auth in the sync route if it relies on session (or pass an internal JWT)
        Cookie: request.headers.get("cookie") || "",
      },
      body: JSON.stringify({ userId, emailAddress, initial: true }),
    }).catch((err) => console.error("Failed to trigger background sync", err));

    // Redirect back to application UI
    const redirectUrl = `${protocol}://${host}${origin}?gmail_connected=true`;
    return NextResponse.redirect(redirectUrl);
  } catch (error: any) {
    console.error("Gmail OAuth Error:", error);
    return new NextResponse(`Authentication failed: ${error.message}`, {
      status: 500,
    });
  }
}
