import { NextResponse } from "next/server";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const origin = searchParams.get("origin") || "/settings"; // Where to return after callback

  // Store origin in a cookie or state (simplest is state param encoded mapping)
  const state = Buffer.from(
    JSON.stringify({ origin, userId: user.id }),
  ).toString("base64");

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI ||
      `${process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://" + request.headers.get("host")}/api/auth/google/callback`,
  );

  const scopes = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.modify",
    "https://www.googleapis.com/auth/userinfo.email",
  ];

  const url = oauth2Client.generateAuthUrl({
    access_type: "offline", // Required to receive a refresh token
    prompt: "consent", // Force consent to reliably get refresh_token
    scope: scopes,
    state: state,
  });

  return NextResponse.redirect(url);
}
