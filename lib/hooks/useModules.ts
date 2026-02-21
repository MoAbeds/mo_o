"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { format } from "date-fns";
import type {
  Goal,
  Habit,
  HabitLog,
  HealthLog,
  Workout,
  NutritionLog,
  NotePage,
  CalendarEvent,
  TimeEntry,
} from "@/types/database";

const supabase = createClient();

// ─── Goals ─────────────────────────────────────────────────────────────────
export function useGoals(status?: string) {
  return useQuery({
    queryKey: ["goals", status],
    queryFn: async () => {
      let q = supabase
        .from("goals")
        .select("*, milestones(*), habits(*)")
        .order("created_at", { ascending: false });
      if (status) q = q.eq("status", status);
      const { data, error } = await q;
      if (error) throw error;
      return data as Goal[];
    },
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (g: Omit<Goal, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("goals")
        .insert(g)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
}

export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...u }: Partial<Goal> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase.from("goals").update(u).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
}

// ─── Habits ────────────────────────────────────────────────────────────────
export function useHabits() {
  return useQuery({
    queryKey: ["habits"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("habits")
        .select("*, habit_streaks(*), habit_logs!habit_logs_habit_id_fkey(*)")
        .eq("is_active", true)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as Habit[];
    },
  });
}

export function useCreateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (h: Omit<Habit, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("habits")
        .insert(h)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits"] }),
  });
}

// ─── Health ────────────────────────────────────────────────────────────────
export function useHealthLogs(days = 30) {
  return useQuery({
    queryKey: ["health_logs", days],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("health_logs")
        .select("*")
        .order("log_date", { ascending: false })
        .limit(days);
      if (error) throw error;
      return data as HealthLog[];
    },
  });
}

export function useWorkouts(days = 30) {
  return useQuery({
    queryKey: ["workouts", days],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .order("log_date", { ascending: false })
        .limit(days);
      if (error) throw error;
      return data as Workout[];
    },
  });
}

export function useUpsertHealthLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (log: Partial<HealthLog> & { log_date: string }) => {
      // @ts-ignore
      const { error } = await supabase
        .from("health_logs")
        .upsert(log, { onConflict: "user_id,log_date" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["health_logs"] }),
  });
}

export function useCreateWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (w: Omit<Workout, "id">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("workouts")
        .insert(w)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workouts"] }),
  });
}

// ─── Notes ─────────────────────────────────────────────────────────────────
export function useNotes() {
  return useQuery({
    queryKey: ["notes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("note_pages")
        .select("id, title, icon, updated_at, tags, is_pinned, parent_page_id")
        .eq("is_archived", false)
        .is("parent_page_id", null)
        .order("is_pinned", { ascending: false })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as Partial<NotePage>[];
    },
  });
}

export function useNote(id: string) {
  return useQuery({
    queryKey: ["note", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("note_pages")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as NotePage;
    },
    enabled: !!id,
  });
}

export function useCreateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      note: Omit<NotePage, "id" | "created_at" | "updated_at">,
    ) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("note_pages")
        .insert(note)
        .select()
        .single();
      if (error) throw error;
      return data as NotePage;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notes"] }),
  });
}

export function useUpdateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...u }: Partial<NotePage> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase
        .from("note_pages")
        .update(u)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_: unknown, vars: Partial<NotePage> & { id: string }) => {
      qc.invalidateQueries({ queryKey: ["notes"] });
      qc.invalidateQueries({ queryKey: ["note", vars.id] });
    },
  });
}

// ─── Calendar ──────────────────────────────────────────────────────────────
export function useEvents(from: string, to: string) {
  return useQuery({
    queryKey: ["events", from, to],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .gte("start_time", from)
        .lte("start_time", to)
        .order("start_time", { ascending: true });
      if (error) throw error;
      return data as CalendarEvent[];
    },
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ev: Omit<CalendarEvent, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("events")
        .insert(ev)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...u
    }: Partial<CalendarEvent> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase.from("events").update(u).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useTimeEntries() {
  return useQuery({
    queryKey: ["time_entries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("time_entries")
        .select("*, task:tasks(title), project:projects(name, color)")
        .order("start_time", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as TimeEntry[];
    },
  });
}
