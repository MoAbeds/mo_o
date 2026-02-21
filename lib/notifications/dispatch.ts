import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

// Setup Web Push
// Note: In production, these should be securely stored in .env
// You can generate them with `npx web-push generate-vapid-keys`
const vapidPublicKey =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "dummy_public_key";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "dummy_private_key";
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";

if (
  vapidPublicKey !== "dummy_public_key" &&
  vapidPrivateKey !== "dummy_private_key"
) {
  try {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  } catch (e) {
    console.warn(
      "Failed to initialize VAPID keys. Web Push may not work properly.",
      e,
    );
  }
}

// Service role client needed to read preferences and subscriptions without a user context
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

export type NotificationChannel = "push" | "email" | "in-app";

export interface DispatchOptions {
  userId: string;
  title: string;
  body: string;
  url?: string;
  icon?: string;
  channels?: NotificationChannel[]; // If omitted, uses user's default preferences
}

export async function dispatchNotification({
  userId,
  title,
  body,
  url,
  icon,
  channels,
}: DispatchOptions) {
  try {
    // 1. Fetch user preferences
    const { data: prefs } = await supabaseAdmin
      .from("notification_preferences")
      .select("*")
      .eq("user_id", userId)
      .single();

    const activeChannels = channels || ["in-app", "push"]; // Default target channels

    const promises = [];

    // 2. Handle In-App (Database record)
    if (activeChannels.includes("in-app") && prefs?.in_app_enabled !== false) {
      // Ideally insert into an 'in_app_notifications' table
      // We'll stub this out for now as the core requested Push+Email
      console.log(`[In-App Notification Stub] ${title} - ${body}`);
    }

    // 3. Handle Web Push
    if (activeChannels.includes("push") && prefs?.push_enabled !== false) {
      promises.push(sendWebPush(userId, { title, body, url, icon }));
    }

    // 4. Handle Email (Standalone distinct emails, rather than digests)
    // If the user wants separate event emails. Here we log it as we have a Digest specific script too.
    if (activeChannels.includes("email")) {
      console.log(
        `[Email Notification Stub] Sending distinct email to user_id ${userId}: ${title}`,
      );
    }

    await Promise.allSettled(promises);
    return true;
  } catch (error) {
    console.error("Failed to dispatch notification:", error);
    return false;
  }
}

async function sendWebPush(
  userId: string,
  payload: { title: string; body: string; url?: string; icon?: string },
) {
  if (vapidPublicKey === "dummy_public_key") {
    console.warn("VAPID keys not configured. Skipping Web Push dispatch.");
    return;
  }

  const { data: subscriptions } = await supabaseAdmin
    .from("push_subscriptions")
    .select("*")
    .eq("user_id", userId);

  if (!subscriptions || subscriptions.length === 0) return;

  const pushPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    data: { url: payload.url || "/" },
    icon: payload.icon || "/icon.png",
  });

  const sendPromises = subscriptions.map(async (sub) => {
    const pushSubscription = {
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.p256dh,
        auth: sub.auth,
      },
    };

    try {
      await webpush.sendNotification(pushSubscription, pushPayload);
    } catch (error: any) {
      // If the subscription is no longer valid (e.g. user revoked permission in browser)
      if (error.statusCode === 410 || error.statusCode === 404) {
        // Remove dead subscription
        await supabaseAdmin
          .from("push_subscriptions")
          .delete()
          .eq("id", sub.id);
      } else {
        console.error(
          "Error sending web push to endpoint:",
          sub.endpoint,
          error,
        );
      }
    }
  });

  await Promise.all(sendPromises);
}
