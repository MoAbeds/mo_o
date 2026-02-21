import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { subscription, action = "subscribe" } = body;

    if (action === "unsubscribe") {
      await supabase
        .from("push_subscriptions")
        .delete()
        .eq("user_id", user.id)
        .eq("endpoint", subscription.endpoint);

      return NextResponse.json({ success: true });
    }

    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return new NextResponse("Invalid subscription data", { status: 400 });
    }

    // Upsert subscription
    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        user_id: user.id,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        user_agent: req.headers.get("user-agent") || "Unknown",
      },
      { onConflict: "endpoint" },
    );

    if (error) {
      console.error("Error saving subscription:", error);
      return new NextResponse("Error saving subscription", { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Subscription error:", error);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
