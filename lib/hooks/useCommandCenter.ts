"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
  addDays,
} from "date-fns";
import type {
  Task,
  Expense,
  Deal,
  FollowUp,
  Goal,
  Milestone,
  HabitLog,
  Habit,
  HabitStreak,
  HealthLog,
  NotePage,
  CalendarEvent,
  Bill,
  Income,
  Workout,
} from "@/types/database";

const supabase = createClient();

// ─── Today's tasks ────────────────────────────────────────────────────────────
export function useTodayTasks() {
  return useQuery({
    queryKey: ["tasks", "today"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("tasks")
        .select("*, project:projects(name, color)")
        .in("status", ["todo", "in_progress"])
        .lte("due_date", today)
        .order("priority", { ascending: false })
        .order("due_date", { ascending: true })
        .limit(10);
      if (error) throw error;
      return (data ?? []) as Task[];
    },
    refetchInterval: 60_000,
  });
}

// ─── Finance snapshot ─────────────────────────────────────────────────────────
export function useFinanceSnapshot() {
  return useQuery({
    queryKey: ["finances", "snapshot"],
    queryFn: async () => {
      const from = format(startOfMonth(new Date()), "yyyy-MM-dd");
      const to = format(endOfMonth(new Date()), "yyyy-MM-dd");

      const [expensesRes, budgetsRes, billsRes, incomeRes] = await Promise.all([
        supabase
          .from("expenses")
          .select("amount, mode, category, date")
          .gte("date", from)
          .lte("date", to),
        supabase.from("budgets").select("category, mode, monthly_limit"),
        supabase
          .from("bills")
          .select("name, amount, next_due_date, is_paid_this_month")
          .order("next_due_date", { ascending: true })
          .limit(1),
        supabase
          .from("income")
          .select("amount, mode")
          .gte("date", from)
          .lte("date", to),
      ]);

      const expenses = expensesRes.data ?? [];
      const personalSpend = expenses
        .filter((e: any) => e.mode === "personal")
        .reduce((s, e: any) => s + Number(e.amount), 0);
      const businessSpend = expenses
        .filter((e: any) => e.mode === "business")
        .reduce((s, e: any) => s + Number(e.amount), 0);
      const totalIncome = (incomeRes.data ?? []).reduce(
        (s, e: any) => s + Number(e.amount),
        0,
      );
      const nextBill = (billsRes.data ?? [])[0] ?? null;

      // 7-day sparkline (last 7 days spend)
      const sparkline: number[] = [];
      for (let i = 6; i >= 0; i--) {
        const day = format(addDays(new Date(), -i), "yyyy-MM-dd");
        const dayTotal = expenses
          .filter((e: any) => e.date === day)
          .reduce((s, e: any) => s + Number(e.amount), 0);
        sparkline.push(dayTotal);
      }

      return {
        personalSpend,
        businessSpend,
        totalIncome,
        nextBill,
        sparkline,
        budgets: budgetsRes.data ?? [],
      };
    },
    refetchInterval: 60_000,
  });
}

// ─── Active goals ─────────────────────────────────────────────────────────────
export function useActiveGoals() {
  return useQuery({
    queryKey: ["goals", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("goals")
        .select("*, milestones(*)")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(3);
      if (error) throw error;
      return (data ?? []) as Goal[];
    },
    refetchInterval: 60_000,
  });
}

// ─── Today's schedule ─────────────────────────────────────────────────────────
export function useTodaySchedule() {
  return useQuery({
    queryKey: ["events", "today"],
    queryFn: async () => {
      const start = new Date().toISOString().split("T")[0] + "T00:00:00Z";
      const end = new Date().toISOString().split("T")[0] + "T23:59:59Z";
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .gte("start_time", start)
        .lte("start_time", end)
        .order("start_time", { ascending: true });
      if (error) throw error;
      return (data ?? []) as CalendarEvent[];
    },
    refetchInterval: 60_000,
  });
}

// ─── CRM pipeline snapshot ────────────────────────────────────────────────────
export function useCRMSnapshot() {
  return useQuery({
    queryKey: ["crm", "snapshot"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");

      const [dealsRes, followUpsRes] = await Promise.all([
        supabase
          .from("deals")
          .select("value, stage, contact:contacts(first_name, company)")
          .not("stage", "in", '("won","lost")'),
        supabase
          .from("follow_ups")
          .select("*, contact:contacts(first_name, company)")
          .eq("is_completed", false)
          .lte("due_date", tomorrow)
          .order("due_date", { ascending: true })
          .limit(5),
      ]);

      const deals = dealsRes.data ?? [];
      const pipelineValue = deals.reduce((s, d: any) => s + Number(d.value), 0);
      const openDeals = deals.length;
      const hotLeads = followUpsRes.data ?? [];

      // Won this month
      const from = format(startOfMonth(new Date()), "yyyy-MM-dd");
      const { data: wonDeals } = await supabase
        .from("deals")
        .select("value")
        .eq("stage", "won")
        .gte("actual_close_date", from);
      const wonThisMonth = (wonDeals ?? []).reduce(
        (s, d: any) => s + Number(d.value),
        0,
      );

      return { pipelineValue, openDeals, hotLeads, wonThisMonth };
    },
    refetchInterval: 60_000,
  });
}

// ─── Habits today ─────────────────────────────────────────────────────────────
export function useTodayHabits() {
  return useQuery({
    queryKey: ["habits", "today"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const [habitsRes, logsRes, streaksRes] = await Promise.all([
        supabase
          .from("habits")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: true }),
        supabase.from("habit_logs").select("habit_id").eq("logged_date", today),
        supabase.from("habit_streaks").select("*"),
      ]);

      const habits = (habitsRes.data ?? []) as Habit[];
      const loggedIds = new Set(
        (logsRes.data ?? []).map((l: any) => l.habit_id),
      );
      const streaks = (streaksRes.data ?? []) as HabitStreak[];

      return habits.map((h: any) => ({
        ...h,
        done: loggedIds.has(h.id),
        streak:
          streaks.find((s: any) => s.habit_id === h.id)?.current_streak ?? 0,
      }));
    },
    refetchInterval: 30_000,
  });
}

// ─── Health today ─────────────────────────────────────────────────────────────
export function useHealthToday() {
  return useQuery({
    queryKey: ["health", "today"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const [logRes, workoutRes] = await Promise.all([
        supabase.from("health_logs").select("*").eq("log_date", today).single(),
        supabase.from("workouts").select("*").eq("log_date", today),
      ]);
      return {
        log: logRes.data as HealthLog | null,
        workouts: workoutRes.data ?? ([] as Workout[]),
      };
    },
    refetchInterval: 60_000,
  });
}

// ─── Recent notes ─────────────────────────────────────────────────────────────
export function useRecentNotes() {
  return useQuery({
    queryKey: ["notes", "recent"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("note_pages")
        .select("id, title, icon, updated_at, tags")
        .eq("is_archived", false)
        .order("updated_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data ?? []) as Partial<NotePage>[];
    },
    refetchInterval: 60_000,
  });
}

// ─── Business KPIs ────────────────────────────────────────────────────────────
export function useBusinessKPIs() {
  return useQuery({
    queryKey: ["business", "kpis"],
    queryFn: async () => {
      const from = format(startOfMonth(new Date()), "yyyy-MM-dd");
      const prevFrom = format(
        startOfMonth(addDays(new Date(), -30)),
        "yyyy-MM-dd",
      );
      const prevTo = format(endOfMonth(addDays(new Date(), -30)), "yyyy-MM-dd");

      const [incomeRes, expenseRes, prevIncomeRes, dealsRes, contactsRes] =
        await Promise.all([
          supabase
            .from("income")
            .select("amount")
            .eq("mode", "business")
            .gte("date", from),
          supabase
            .from("expenses")
            .select("amount")
            .eq("mode", "business")
            .gte("date", from),
          supabase
            .from("income")
            .select("amount")
            .eq("mode", "business")
            .gte("date", prevFrom)
            .lte("date", prevTo),
          supabase
            .from("deals")
            .select("value")
            .not("stage", "in", '("won","lost")'),
          supabase.from("contacts").select("id").eq("status", "client"),
        ]);

      const revenue = (incomeRes.data ?? []).reduce(
        (s, e: any) => s + Number(e.amount),
        0,
      );
      const expenses = (expenseRes.data ?? []).reduce(
        (s, e: any) => s + Number(e.amount),
        0,
      );
      const prevRevenue = (prevIncomeRes.data ?? []).reduce(
        (s, e: any) => s + Number(e.amount),
        0,
      );
      const pipeline = (dealsRes.data ?? []).reduce(
        (s, d: any) => s + Number(d.value),
        0,
      );
      const activeClients = (contactsRes.data ?? []).length;
      const profit = revenue - expenses;
      const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
      const revenueTrend =
        prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;

      return {
        revenue,
        expenses,
        profit,
        margin,
        pipeline,
        activeClients,
        revenueTrend,
      };
    },
    refetchInterval: 120_000,
  });
}

// ─── Mutation: toggle task done ───────────────────────────────────────────────
export async function toggleTaskDone(id: string, done: boolean) {
  // @ts-ignore
  return supabase
    .from("tasks")
    .update({ status: done ? "done" : "todo" })
    .eq("id", id);
}

// ─── Mutation: toggle habit log ───────────────────────────────────────────────
export async function toggleHabitLog(habitId: string, done: boolean) {
  const today = format(new Date(), "yyyy-MM-dd");
  if (done) {
    // @ts-ignore
    return supabase
      .from("habit_logs")
      .upsert({ habit_id: habitId, logged_date: today, count: 1 });
  } else {
    return supabase
      .from("habit_logs")
      .delete()
      .eq("habit_id", habitId)
      .eq("logged_date", today);
  }
}

// ─── Mutation: update health metric ──────────────────────────────────────────
export async function upsertHealthLog(updates: Record<string, unknown>) {
  const today = format(new Date(), "yyyy-MM-dd");
  // @ts-ignore
  return supabase
    .from("health_logs")
    .upsert(
      { log_date: today, ...updates },
      { onConflict: "user_id,log_date" },
    );
}
