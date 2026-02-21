"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Contact, Deal, Activity, FollowUp } from "@/types/database";

const supabase = createClient();

export function useContacts(search?: string) {
  return useQuery({
    queryKey: ["contacts", search],
    queryFn: async () => {
      let q = supabase
        .from("contacts")
        .select("*")
        .order("created_at", { ascending: false });
      if (search) q = q.ilike("first_name", `%${search}%`);
      const { data, error } = await q.limit(100);
      if (error) throw error;
      return data as Contact[];
    },
  });
}

export function useContact(id: string) {
  return useQuery({
    queryKey: ["contacts", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contacts")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as Contact;
    },
    enabled: !!id,
  });
}

export function useDeals(contactId?: string) {
  return useQuery({
    queryKey: ["deals", contactId],
    queryFn: async () => {
      let q = supabase
        .from("deals")
        .select("*, contact:contacts(first_name, last_name, company)")
        .order("created_at", { ascending: false });
      if (contactId) q = q.eq("contact_id", contactId);
      const { data, error } = await q;
      if (error) throw error;
      return data as Deal[];
    },
  });
}

export function useFollowUps() {
  return useQuery({
    queryKey: ["follow_ups"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follow_ups")
        .select("*, contact:contacts(first_name, last_name, company)")
        .eq("is_completed", false)
        .order("due_date", { ascending: true })
        .limit(50);
      if (error) throw error;
      return data as FollowUp[];
    },
  });
}

export function useActivities(contactId: string) {
  return useQuery({
    queryKey: ["activities", contactId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activities")
        .select("*")
        .eq("contact_id", contactId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Activity[];
    },
    enabled: !!contactId,
  });
}

export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (c: Omit<Contact, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("contacts")
        .insert(c)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contacts"] }),
  });
}

export function useUpdateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...u }: Partial<Contact> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase.from("contacts").update(u).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_: unknown, vars: Partial<Contact> & { id: string }) => {
      qc.invalidateQueries({ queryKey: ["contacts"] });
      qc.invalidateQueries({ queryKey: ["contacts", vars.id] });
    },
  });
}

export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (deal: Omit<Deal, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("deals")
        .insert(deal)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deals"] }),
  });
}

export function useUpdateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...u }: Partial<Deal> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase.from("deals").update(u).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deals"] }),
  });
}

export function useCreateFollowUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (f: Omit<FollowUp, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("follow_ups")
        .insert(f)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["follow_ups"] }),
  });
}

export function useCreateActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: Omit<Activity, "id" | "created_at">) => {
      // @ts-ignore
      const { data, error } = await supabase
        .from("activities")
        .insert(a)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_: unknown, vars: Omit<Activity, "id" | "created_at">) =>
      qc.invalidateQueries({ queryKey: ["activities", vars.contact_id] }),
  });
}
