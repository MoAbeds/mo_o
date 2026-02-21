"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { format, startOfMonth, endOfMonth } from "date-fns";
import type { Expense, Budget, Bill, Income } from "@/types/database";

const supabase = createClient();

export function useExpenses(month?: Date) {
  const m = month ?? new Date();
  const from = format(startOfMonth(m), "yyyy-MM-dd");
  const to = format(endOfMonth(m), "yyyy-MM-dd");
  return useQuery({
    queryKey: ["expenses", from],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .gte("date", from)
        .lte("date", to)
        .order("date", { ascending: false });
      if (error) throw error;
      return data as Expense[];
    },
  });
}

export function useAllExpenses() {
  return useQuery({
    queryKey: ["expenses", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .order("date", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data as Expense[];
    },
  });
}

export function useBudgets() {
  return useQuery({
    queryKey: ["budgets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("budgets").select("*");
      if (error) throw error;
      return data as Budget[];
    },
  });
}

export function useBills() {
  return useQuery({
    queryKey: ["bills"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bills")
        .select("*")
        .order("next_due_date", { ascending: true });
      if (error) throw error;
      return data as Bill[];
    },
  });
}

export function useIncome(month?: Date) {
  const m = month ?? new Date();
  const from = format(startOfMonth(m), "yyyy-MM-dd");
  const to = format(endOfMonth(m), "yyyy-MM-dd");
  return useQuery({
    queryKey: ["income", from],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("income")
        .select("*")
        .gte("date", from)
        .lte("date", to)
        .order("date", { ascending: false });
      if (error) throw error;
      return data as Income[];
    },
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (expense: Omit<Expense, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("expenses")
        .insert(expense)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["finances"] });
    },
  });
}

export function useUpdateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Expense> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase
        .from("expenses")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("expenses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useCreateIncome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (income: Omit<Income, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("income")
        .insert(income)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["income"] });
      qc.invalidateQueries({ queryKey: ["finances"] });
    },
  });
}

export function useUpsertBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (budget: Omit<Budget, "id" | "created_at">) => {
      // @ts-ignore
      const { error } = await supabase
        .from("budgets")
        .upsert(budget, { onConflict: "user_id,mode,category" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["budgets"] }),
  });
}
