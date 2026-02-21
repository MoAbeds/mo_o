import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { format, startOfMonth, endOfMonth } from "date-fns";

export const runtime = "edge";

/**
 * Fetches a compact snapshot of the user's data to inject as context
 * into the AI chat system prompt.
 */
export async function GET() {
  const cookieStore = await cookies();
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const now = new Date();
  const from = format(startOfMonth(now), "yyyy-MM-dd");
  const to = format(endOfMonth(now), "yyyy-MM-dd");

  const [tasks, goals, expenses, income, deals, followUps] = await Promise.all([
    supabase
      .from("tasks")
      .select("title,status,priority,due_date")
      .neq("status", "done")
      .limit(10),
    supabase
      .from("goals")
      .select("title,category,progress_percent,status")
      .eq("status", "active")
      .limit(5),
    supabase
      .from("expenses")
      .select("amount,category,mode")
      .gte("date", from)
      .lte("date", to),
    supabase
      .from("income")
      .select("amount,source,mode")
      .gte("date", from)
      .lte("date", to),
    supabase
      .from("deals")
      .select("title,stage,value")
      .neq("stage", "won")
      .neq("stage", "lost")
      .limit(5),
    supabase
      .from("follow_ups")
      .select("title,due_date")
      .eq("is_completed", false)
      .order("due_date")
      .limit(5),
  ]);

  const totalExpenses = (expenses.data ?? []).reduce(
    (s, e: any) => s + Number(e.amount),
    0,
  );
  const totalIncome = (income.data ?? []).reduce(
    (s, i: any) => s + Number(i.amount),
    0,
  );
  const pipelineValue = (deals.data ?? []).reduce(
    (s, d: any) => s + Number(d.value),
    0,
  );

  const context = {
    date: format(now, "yyyy-MM-dd HH:mm"),
    finance: {
      mtd_income: totalIncome,
      mtd_expenses: totalExpenses,
      mtd_profit: totalIncome - totalExpenses,
      pipeline: pipelineValue,
    },
    open_tasks: (tasks.data ?? []).map((t: any) => ({
      title: t.title,
      priority: t.priority,
      due: t.due_date,
      status: t.status,
    })),
    active_goals: (goals.data ?? []).map((g: any) => ({
      title: g.title,
      category: g.category,
      progress: `${g.progress_percent}%`,
    })),
    pipeline_deals: (deals.data ?? []).map((d: any) => ({
      title: d.title,
      stage: d.stage,
      value: d.value,
    })),
    pending_followups: (followUps.data ?? []).map((f: any) => ({
      title: f.title,
      due: f.due_date,
    })),
  };

  return Response.json(context);
}
