import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import * as OTPAuth from "otpauth";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Generate a new secret
    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer: "APEX OS",
      label: user.email || "Admin",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: secret,
    });

    const uri = totp.toString();

    // Ensure user_2fa record exists
    const { error: upsertError } = await supabase.from("user_2fa").upsert(
      {
        user_id: user.id,
        secret_key: secret.base32,
        is_enabled: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

    if (upsertError) throw upsertError;

    return NextResponse.json({
      secret: secret.base32,
      uri: uri,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
