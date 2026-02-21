import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Edge runtime recommended for cron
export const runtime = "edge";

export async function POST(req: Request) {
  try {
    // Enforce basic Bearer token for CRON security
    const authHeader = req.headers.get("Authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Connect using Service Role to bypass RLS for background polling
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient<Database>(supabaseUrl, supabaseKey);

    const now = new Date().toISOString();

    // Find applicable reminders: remind_at is past, not done, and not currently snoozed
    const { data, error } = await supabase
      .from("smart_reminders")
      .select("*")
      .eq("is_done", false)
      .lte("remind_at", now)
      .or(`snooze_until.is.null,snooze_until.lte.${now}`);

    const reminders = data as any[] | null;

    if (error) {
      console.error("Failed to query reminders:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!reminders || reminders.length === 0) {
      return NextResponse.json({ success: true, processed: 0 });
    }

    const notificationsToInsert = [];
    const remindersToUpdate = [];

    for (const reminder of reminders) {
      // Determine Notification Routing Link based on linked_module
      let linkUrl = "/";
      if (reminder.linked_module === "crm" && reminder.linked_id)
        linkUrl = `/crm/contacts?highlight=${reminder.linked_id}`;
      if (reminder.linked_module === "tasks" && reminder.linked_id)
        linkUrl = `/tasks?highlight=${reminder.linked_id}`;
      if (reminder.linked_module === "habits") linkUrl = `/habits`;
      if (reminder.linked_module === "finances") linkUrl = `/finances`;

      // 1. Queue Push Notification entry
      notificationsToInsert.push({
        user_id: reminder.user_id,
        type: reminder.type,
        title:
          reminder.priority === "high"
            ? `🔴 ${reminder.title}`
            : `🔔 ${reminder.title}`,
        body: "This is a smart reminder scheduled by the APEX OS engine.",
        link_url: linkUrl,
        is_read: false,
      });

      // 2. Handle Escalation logic (stale deals, unanswered emails)
      let newPriority = reminder.priority;
      let escalationRules = reminder.escalation_rules as any;
      if (escalationRules && escalationRules.escalate_to) {
        // Determine if we should escalate based on time elapsed
        const remindAtTime = new Date(reminder.remind_at).getTime();
        const nowTime = new Date().getTime();
        const diffDays = Math.floor(
          (nowTime - remindAtTime) / (1000 * 60 * 60 * 24),
        );

        if (diffDays >= (escalationRules.after_days || 3)) {
          newPriority = escalationRules.escalate_to;
        }
      }

      // 3. Queue Reminder Update (mark done unless recurring/escalating wait)
      // For simple reminders, we mark them done. If they recur, we would ideally branch here.
      // For MVP cron step, we mark it done after pushing the notification to avoid spam.
      if (!reminder.recur_pattern) {
        remindersToUpdate.push({
          id: reminder.id,
          is_done: true,
          priority: newPriority,
        });
      } else {
        // Basic recurrence increment handling could go here (e.g., bump remind_at +1 day)
        // We'll mark done for now so the cron doesn't infinite-loop spam.
        remindersToUpdate.push({
          id: reminder.id,
          is_done: true,
        });
      }
    }

    // Execute batch dispatches
    if (notificationsToInsert.length > 0) {
      await supabase.from("notifications").insert(notificationsToInsert as any);
    }

    if (remindersToUpdate.length > 0) {
      // Upsert the updated reminder flags
      await supabase.from("smart_reminders").upsert(remindersToUpdate as any);
    }

    return NextResponse.json({ success: true, processed: reminders.length });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
