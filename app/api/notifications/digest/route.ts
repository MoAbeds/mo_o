import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { DailyDigestEmail } from "@/emails/DailyDigestEmail";

const resend = new Resend(process.env.RESEND_API_KEY || "re_stub");
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

export async function POST(req: Request) {
  // Basic CRON security (in a real app, use a secret token from upstash or vercel cron)
  const authHeader = req.headers.get("authorization");
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // 1. Find all users who have email digests enabled
    const { data: prefs, error: prefsError } = await supabaseAdmin
      .from("notification_preferences")
      .select(
        `
                user_id,
                email_digest_enabled,
                users:user_id (email, raw_user_meta_data)
            `,
      )
      .eq("email_digest_enabled", true);

    if (prefsError || !prefs) {
      console.error("Error fetching preferences:", prefsError);
      return new NextResponse("Failed to fetch preferences", { status: 500 });
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const sinceString = yesterday.toISOString();
    const dateFormatted = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    }).format(new Date());

    const batchPromises = prefs.map(async (pref: any) => {
      const userId = pref.user_id;
      // NOTE: auth.users join via Supabase Admin might need explicit handling or we fetch users directly.
      // For safety, let's fetch the email directly if the join failed due to schema isolation
      let userEmail = pref.users?.[0]?.email;
      let userName = pref.users?.[0]?.raw_user_meta_data?.full_name || "User";

      if (!userEmail) {
        // Fetch directly from auth API since we are admin
        const {
          data: { user },
          error,
        } = await supabaseAdmin.auth.admin.getUserById(userId);
        if (user) {
          userEmail = user.email;
          userName = user.user_metadata?.full_name || "User";
        } else {
          return; // Skip if no user found
        }
      }

      // 2. Aggregate Data for this user
      // Tasks completed
      const { count: tasksCount } = await supabaseAdmin
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("status", "completed")
        .gte("updated_at", sinceString);

      // Emails received (simulated query against cold_email_replies or similar)
      // Just a placeholder metric as an example
      const { count: emailsCount } = await supabaseAdmin
        .from("cold_email_replies")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("received_at", sinceString);

      // Revenue Collected
      const { data: payments } = await supabaseAdmin
        .from("expenses")
        .select("amount")
        .eq("user_id", userId)
        .eq("mode", "income")
        .gte("date", sinceString.split("T")[0]);

      const revenueCollected = (payments || []).reduce(
        (acc, curr) => acc + Number(curr.amount),
        0,
      );

      // If absolutely nothing happened, we might optionally skip sending, but we'll send anyway for the digest

      // 3. Send Email
      if (process.env.RESEND_API_KEY) {
        await resend.emails.send({
          from: "Apex OS <notifications@yourdomain.com>",
          to: userEmail,
          subject: `Your Daily Digest - ${dateFormatted}`,
          react: DailyDigestEmail({
            userName,
            newTasks: tasksCount || 0,
            newEmails: emailsCount || 0,
            collectedRevenue: revenueCollected,
            date: dateFormatted,
          }),
        });
      } else {
        console.log(
          `[Digest Stub] Would send to ${userEmail}: ${tasksCount} tasks, ${revenueCollected} revenue`,
        );
      }
    });

    await Promise.allSettled(batchPromises);

    return NextResponse.json({
      success: true,
      processed: batchPromises.length,
    });
  } catch (error: any) {
    console.error("Digest CRON Error:", error);
    return new NextResponse(`Internal Error: ${error.message}`, {
      status: 500,
    });
  }
}
