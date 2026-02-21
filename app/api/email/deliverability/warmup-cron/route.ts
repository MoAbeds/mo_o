import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { Resend } from "resend";

export const runtime = "edge";

// Edge function intended to be triggered via Cron every 5 minutes
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (
      authHeader !== `Bearer ${process.env.CRON_SECRET}` &&
      process.env.NODE_ENV === "production"
    ) {
      return new Response("Unauthorized", { status: 401 });
    }

    const supabase = await createClient();

    // Find active warmup accounts that haven't hit their daily limit
    // Simplification for edge: pulling max 5 accounts per batch
    const { data: warmupAccounts, error } = await supabase
      .from("email_warmup_accounts")
      .select("*, email_accounts(*)")
      .eq("is_active", true)
      .limit(5);

    if (error) throw error;
    if (!warmupAccounts || warmupAccounts.length === 0) {
      return NextResponse.json({
        message: "No active warmup accounts needing sends currently.",
      });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const resend = resendApiKey ? new Resend(resendApiKey) : null;
    let sentCount = 0;

    // Perform mock or actual sends between these accounts
    for (const account of warmupAccounts) {
      // Check if account hits daily limit. In a real scenario we'd query sent messages today.
      // But we'll omit full limit architecture to focus on the structure.

      const fromEmail = (account as any).email_accounts.from_email;

      // Generate neutral "human-like" text
      const subjects = [
        "Question regarding your recent post",
        "Follow-up",
        "Quick thought",
        "Hello there",
        "Checking in",
      ];
      const subject = subjects[Math.floor(Math.random() * subjects.length)];
      const bodyText =
        "Hi,\\n\\nI Hope you are having a wonderful week. Just wanted to check in quickly regarding the previous thread. Let me know when you have a moment.\\n\\nBest regards";

      if (resend) {
        // We send to an internal inbox or other warmup peers
        // In a mature system, they email each other specifically.
        await resend.emails.send({
          from: fromEmail,
          to: ["warmup+peer-network@apex-os.internal"], // Mock receiving network pool
          subject: subject,
          text: bodyText,
        });
      } else {
        console.log(`[Warmup Daemon] Simulating send from ${fromEmail}...`);
      }

      sentCount++;
    }

    return NextResponse.json({
      message: `Warmup cron executed successfully. Scheduled ${sentCount} emails.`,
    });
  } catch (err: any) {
    console.error("Warmup Cron Error:", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}
