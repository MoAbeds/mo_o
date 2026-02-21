import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Dispatches an event to all user webhooks subscribed to the specific trigger
 */
export async function dispatchWebhook(
  userId: string,
  event: string,
  payload: object,
) {
  // 1. Find active webhooks subscribed to this event
  const { data: webhooks, error } = await supabase
    .from("webhooks")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .contains("events", [event]);

  if (error || !webhooks || webhooks.length === 0) return;

  for (const webhook of webhooks) {
    // Execute transmission non-blocking natively via Edge constraints
    triggerTransmission(webhook, event, payload).catch((e) =>
      console.error("Webhook trigger failed natively:", e),
    );
  }
}

async function triggerTransmission(
  webhook: any,
  event: string,
  payload: object,
) {
  const timestamp = new Date().toISOString();

  // Create the canonical envelope
  const bodyString = JSON.stringify({
    event,
    timestamp,
    data: payload,
  });

  // 2. Compute HMAC-SHA256 signature for verification by receiver
  const signature = await signPayload(webhook.secret, bodyString);

  const startTime = Date.now();
  let responseStatus: number | null = null;
  let responseText: string | null = null;
  let success = false;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    const res = await fetch(webhook.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Apex-Event": event,
        "X-Apex-Signature": signature,
        "X-Apex-Timestamp": timestamp,
      },
      body: bodyString,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    responseStatus = res.status;
    success = res.ok;

    try {
      // Take slice of response to avoid massive logs mapping to telemetry definitions
      responseText = (await res.text()).substring(0, 500);
    } catch (e) {
      /* swallow */
    }
  } catch (err: any) {
    responseStatus = 0; // Network error
    responseText = err.message.substring(0, 500);
  }

  const durationMs = Date.now() - startTime;

  // 3. Setup Error Retry state if applicable
  let nextRetryAt: Date | null = null;
  let newFailureCount = success ? 0 : (webhook.failure_count || 0) + 1;
  let isActive = webhook.is_active;

  if (!success) {
    if (newFailureCount >= 5) {
      isActive = false; // Auto disable heavily failing hooks
    } else {
      // Exponential backoff mapping: 1min, 5min, 30min, 2hr, 12hr
      const backoffMinutes = [1, 5, 30, 120, 720][newFailureCount - 1] || 1;
      nextRetryAt = new Date(Date.now() + backoffMinutes * 60000);
    }
  }

  // 4. Save Telemetry / Delivery State
  await supabase.from("webhook_deliveries").insert({
    webhook_id: webhook.id,
    event,
    payload,
    response_status: responseStatus,
    response_body: responseText ? responseText.substring(0, 255) : null,
    duration_ms: durationMs,
    delivered_at: timestamp,
    next_retry_at: nextRetryAt ? nextRetryAt.toISOString() : null,
  });

  // 5. Update parent Webhook metric counters
  await supabase
    .from("webhooks")
    .update({
      last_triggered_at: timestamp,
      failure_count: newFailureCount,
      is_active: isActive,
    })
    .eq("id", webhook.id);
}

// Submits the cryptographic signature hashing for `X-Apex-Signature` headers
async function signPayload(
  secret: string,
  payloadString: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const msgData = encoder.encode(payloadString);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signatureBuf = await crypto.subtle.sign("HMAC", cryptoKey, msgData);
  const signatureArr = Array.from(new Uint8Array(signatureBuf));
  return signatureArr.map((b) => b.toString(16).padStart(2, "0")).join("");
}
