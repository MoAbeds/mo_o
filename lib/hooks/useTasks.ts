"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useOfflineQuery, useOfflineMutation } from "@/lib/offline/hooks";
import type { Task, Project } from "@/types/database";

const supabase = createClient();

// ─── Projects ─────────────────────────────────────────────────────────────────
export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .neq("status", "archived")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Project[];
    },
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (proj: Omit<Project, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("projects")
        .insert(proj)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Project> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase
        .from("projects")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });
}

// ─── Tasks ────────────────────────────────────────────────────────────────────
export function useTasks(projectId?: string | null) {
  return useOfflineQuery(["tasks", projectId || "all"], "tasks", async () => {
    let q = supabase
      .from("tasks")
      .select(
        "*, project:projects(name, color), subtasks:tasks!parent_task_id(*)",
      )
      .is("parent_task_id", null)
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });
    if (projectId) q = q.eq("project_id", projectId);
    const { data, error } = await q;
    if (error) throw error;
    return data as Task[];
  });
}

export function useInboxTasks() {
  return useQuery({
    queryKey: ["tasks", "inbox"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*, project:projects(name, color)")
        .is("project_id", null)
        .is("parent_task_id", null)
        .neq("status", "done")
        .neq("status", "cancelled")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Task[];
    },
  });
}

export function useCreateTask() {
  return useOfflineMutation(
    "tasks",
    "INSERT",
    async (task: Omit<Task, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("tasks")
        .insert(task)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
  );
}

export function useUpdateTask() {
  return useOfflineMutation(
    "tasks",
    "UPDATE",
    async (
      { id, ...updates }: Partial<Task> & { id: string },
      customId?: string,
    ) => {
      const targetId = customId || id;
      // @ts-ignore
      const { error } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", targetId);
      if (error) throw error;
    },
  );
}

export function useDeleteTask() {
  return useOfflineMutation(
    "tasks",
    "DELETE",
    async (payload: any, customId?: string) => {
      // For delete, the ID is in payload.id if we stick to the pattern
      const targetId = customId || payload.id;
      const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", targetId);
      if (error) throw error;
    },
  );
}
