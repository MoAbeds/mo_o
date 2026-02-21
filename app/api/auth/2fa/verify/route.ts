import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import * as OTPAuth from "otpauth";

export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    if (!token)
      return NextResponse.json({ error: "Token required" }, { status: 400 });

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: mfaData, error: mfaError } = await supabase
      .from("user_2fa")
      .select("secret_key, is_enabled")
      .eq("user_id", user.id)
      .single();

    if (mfaError || !mfaData)
      return NextResponse.json({ error: "2FA not initiated" }, { status: 400 });

    const totp = new OTPAuth.TOTP({
      issuer: "APEX OS",
      label: user.email || "Admin",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(mfaData.secret_key),
    });

    const delta = totp.validate({ token, window: 1 });

    if (delta === null) {
      return NextResponse.json(
        { error: "Invalid two-factor code." },
        { status: 400 },
      );
    }

    // Token is valid. Enable 2FA permanently.
    const backupCodes = Array.from({ length: 10 }, () =>
      Math.random().toString(36).substring(2, 10).toUpperCase(),
    );

    const { error: updateError } = await supabase
      .from("user_2fa")
      .update({
        is_enabled: true,
        backup_codes: backupCodes,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      message: "Two-Factor Authentication is now enabled.",
      backupCodes,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
