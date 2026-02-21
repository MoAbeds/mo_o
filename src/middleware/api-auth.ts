import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Initialize a generic Supabase client with Service Role to check keys bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// In-memory rate limiting map for basic MVP throttling (In production, replace with Redis/Upstash)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const MAX_REQUESTS_PER_MIN = 100;

export async function withApiAuth(
  req: Request,
  requiredScope: string,
  handler: (
    req: Request,
    user: { id: string },
    apiKeyId: string,
  ) => Promise<NextResponse>,
) {
  const start = Date.now();
  const apiKeyRaw = req.headers.get("x-api-key");

  // 1. Check Key Presence
  if (!apiKeyRaw) {
    return NextResponse.json(
      {
        error: { code: "UNAUTHORIZED", message: "Missing x-api-key header" },
      },
      { status: 401 },
    );
  }

  // 2. Validate Key Format (prefix_hash)
  const parts = apiKeyRaw.split("_");
  if (parts.length !== 2 || parts[0] !== "apx") {
    return NextResponse.json(
      {
        error: { code: "UNAUTHORIZED", message: "Invalid API key format" },
      },
      { status: 401 },
    );
  }

  // 3. Rate Limiting Check
  const now = Date.now();
  let limitData = rateLimitMap.get(apiKeyRaw);

  if (!limitData || now > limitData.resetAt) {
    limitData = { count: 0, resetAt: now + 60000 };
  }

  if (limitData.count >= MAX_REQUESTS_PER_MIN) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message: "API rate limit exceeded (100 req/min)",
        },
      },
      { status: 429 },
    );
  }

  // 4. Validate Key against Database
  // Hash the raw key locally matching the creation algorithm (SHA-256)
  const crypto = globalThis.crypto;
  const encoder = new TextEncoder();
  const data = encoder.encode(apiKeyRaw);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashedKey = hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const { data: apiKeyRecord, error: keyError } = await supabase
    .from("api_keys")
    .select("id, user_id, scopes, is_revoked, expires_at")
    .eq("key_hash", hashedKey)
    .single();

  if (keyError || !apiKeyRecord) {
    return NextResponse.json(
      {
        error: { code: "UNAUTHORIZED", message: "Invalid or missing API Key" },
      },
      { status: 401 },
    );
  }

  if (apiKeyRecord.is_revoked) {
    return NextResponse.json(
      {
        error: { code: "FORBIDDEN", message: "API Key has been revoked" },
      },
      { status: 403 },
    );
  }

  if (
    apiKeyRecord.expires_at &&
    new Date(apiKeyRecord.expires_at) < new Date()
  ) {
    return NextResponse.json(
      {
        error: { code: "FORBIDDEN", message: "API Key has expired" },
      },
      { status: 403 },
    );
  }

  // 5. Scope Checking
  if (
    apiKeyRecord.scopes &&
    apiKeyRecord.scopes.length > 0 &&
    !apiKeyRecord.scopes.includes("*")
  ) {
    if (!apiKeyRecord.scopes.includes(requiredScope)) {
      return NextResponse.json(
        {
          error: {
            code: "INSUFFICIENT_SCOPE",
            message: `API Key lacks required scope: ${requiredScope}`,
          },
        },
        { status: 403 },
      );
    }
  }

  // 6. Update Rate Limit & Telemetry
  limitData.count++;
  rateLimitMap.set(apiKeyRaw, limitData);

  try {
    // Execute the handler
    const response = await handler(
      req,
      { id: apiKeyRecord.user_id },
      apiKeyRecord.id,
    );

    // Log telemetry via background promise (don't block response)
    supabase
      .from("api_keys")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", apiKeyRecord.id)
      .then();

    const duration = Date.now() - start;
    response.headers.set("X-Response-Time", `${duration}ms`);
    response.headers.set("X-RateLimit-Limit", MAX_REQUESTS_PER_MIN.toString());
    response.headers.set(
      "X-RateLimit-Remaining",
      (MAX_REQUESTS_PER_MIN - limitData.count).toString(),
    );

    return response;
  } catch (err: any) {
    console.error("API Error in v1:", err);
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: err.message || "An unexpected error occurred",
        },
      },
      { status: 500 },
    );
  }
}

// Reusable standard pagination extraction
export function getPaginationParams(req: Request) {
  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const per_page = parseInt(url.searchParams.get("per_page") || "20");

  // Limits
  const safePage = Math.max(1, page);
  const safePerPage = Math.min(100, Math.max(1, per_page));

  return {
    page: safePage,
    per_page: safePerPage,
    rangeStart: (safePage - 1) * safePerPage,
    rangeEnd: safePage * safePerPage - 1,
  };
}
