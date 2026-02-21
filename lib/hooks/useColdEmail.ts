import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type {
  Campaign,
  CampaignSequence,
  CampaignContact,
  EmailTemplate,
  EmailReply,
  ContactList,
  EmailAccount,
  CampaignStatus,
} from "@/types/cold-email";

const supabase = createClient();

// ─── Email Accounts ───────────────────────────────────────────────────────────
export function useEmailAccounts() {
  return useQuery({
    queryKey: ["email_accounts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_accounts")
        .select("*")
        .order("is_default", { ascending: false });
      if (error) throw error;
      return data as EmailAccount[];
    },
  });
}

// ─── Campaigns ────────────────────────────────────────────────────────────────
export function useCampaigns(status?: CampaignStatus) {
  return useQuery({
    queryKey: ["campaigns", status],
    queryFn: async () => {
      let q = supabase
        .from("campaigns")
        .select("*")
        .order("created_at", { ascending: false });
      if (status) q = q.eq("status", status);
      const { data, error } = await q;
      if (error) throw error;
      return data as Campaign[];
    },
  });
}

export function useCampaign(id: string) {
  return useQuery({
    queryKey: ["campaign", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("*, sequences:campaign_sequences(*)")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as Campaign & { sequences: CampaignSequence[] };
    },
  });
}

export function useCreateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<Campaign>) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("campaigns")
        .insert({ ...payload, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data as Campaign;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campaigns"] }),
  });
}

export function useUpdateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Campaign> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase
        .from("campaigns")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
      qc.invalidateQueries({ queryKey: ["campaign"] });
    },
  });
}

export function useDeleteCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("campaigns").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campaigns"] }),
  });
}

// ─── Campaign Sequences ───────────────────────────────────────────────────────
export function useCampaignSequences(campaignId: string) {
  return useQuery({
    queryKey: ["campaign_sequences", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_sequences")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("step_number");
      if (error) throw error;
      return data as CampaignSequence[];
    },
  });
}

export function useUpsertSequenceStep() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      step: Partial<CampaignSequence> & { campaign_id: string },
    ) => {
      const { data, error } = await supabase
        .from("campaign_sequences")
        .upsert(step as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, step) =>
      qc.invalidateQueries({
        queryKey: ["campaign_sequences", step.campaign_id],
      }),
  });
}

// ─── Campaign Contacts ────────────────────────────────────────────────────────
export function useCampaignContacts(campaignId: string) {
  return useQuery({
    queryKey: ["campaign_contacts", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_contacts")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("enrolled_at", { ascending: false });
      if (error) throw error;
      return data as CampaignContact[];
    },
  });
}

export function useEnrolContacts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      campaignId,
      contacts,
    }: {
      campaignId: string;
      contacts: any[];
    }) => {
      const inserts = contacts.map((c) => ({
        campaign_id: campaignId,
        contact_id: c.id,
        email: c.email,
        first_name: c.first_name,
        last_name: c.last_name,
        company: c.company,
        title: c.title,
        status: "pending",
      }));
      const { error } = await supabase
        .from("campaign_contacts")
        .insert(inserts as any);
      if (error) throw error;
    },
    onSuccess: (_, { campaignId }) =>
      qc.invalidateQueries({ queryKey: ["campaign_contacts", campaignId] }),
  });
}

// ─── Email Templates ──────────────────────────────────────────────────────────
export function useEmailTemplates(category?: string) {
  return useQuery({
    queryKey: ["email_templates", category],
    queryFn: async () => {
      let q = supabase
        .from("email_templates")
        .select("*")
        .order("updated_at", { ascending: false });
      if (category) q = q.eq("category", category);
      const { data, error } = await q;
      if (error) throw error;
      return data as EmailTemplate[];
    },
  });
}

export function useCreateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<EmailTemplate>) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("email_templates")
        .insert({ ...payload, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data as EmailTemplate;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["email_templates"] }),
  });
}

export function useUpdateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...u
    }: Partial<EmailTemplate> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase
        .from("email_templates")
        .update({ ...u, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["email_templates"] }),
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("email_templates")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["email_templates"] }),
  });
}

// ─── Email Replies ────────────────────────────────────────────────────────────
export function useEmailReplies(campaignId?: string) {
  return useQuery({
    queryKey: ["email_replies", campaignId],
    queryFn: async () => {
      let q = supabase
        .from("email_replies")
        .select(
          "*, campaign:campaigns(id,name), campaign_contact:campaign_contacts(email,first_name,last_name,company)",
        )
        .order("received_at", { ascending: false })
        .limit(100);
      if (campaignId) q = q.eq("campaign_id", campaignId);
      const { data, error } = await q;
      if (error) throw error;
      return data as EmailReply[];
    },
  });
}

export function useMarkReplyRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // @ts-ignore
      const { error } = await supabase
        .from("email_replies")
        .update({ is_read: true })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["email_replies"] }),
  });
}

// ─── Contact Lists ────────────────────────────────────────────────────────────
export function useContactLists() {
  return useQuery({
    queryKey: ["contact_lists"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_lists")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ContactList[];
    },
  });
}

export function useCreateContactList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<ContactList>) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("contact_lists")
        .insert({ ...payload, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data as ContactList;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contact_lists"] }),
  });
}

export function useUpdateContactList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<ContactList> & { id: string }) => {
      // @ts-ignore
      const { error } = await supabase
        .from("contact_lists")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contact_lists"] }),
  });
}

export function useDeleteContactList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("contact_lists")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contact_lists"] }),
  });
}

// ─── Contact List Members ─────────────────────────────────────────────────────
export function useContactListMembers(listId: string) {
  return useQuery({
    queryKey: ["contact_list_members", listId],
    enabled: !!listId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_list_members")
        .select(
          "*, contact:contacts(id, first_name, last_name, email, company, title, avatar_url)",
        )
        .eq("list_id", listId)
        .order("added_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });
}

export function useAddContactsToList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      listId,
      contactIds,
    }: {
      listId: string;
      contactIds: string[];
    }) => {
      const inserts = contactIds.map((cid) => ({
        list_id: listId,
        contact_id: cid,
      }));
      const { error } = await supabase
        .from("contact_list_members")
        .insert(inserts as any);
      if (error) throw error;
    },
    onSuccess: (_, { listId }) => {
      qc.invalidateQueries({ queryKey: ["contact_list_members", listId] });
      qc.invalidateQueries({ queryKey: ["contact_lists"] });
    },
  });
}

export function useRemoveContactFromList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      listId,
      contactId,
    }: {
      listId: string;
      contactId: string;
    }) => {
      const { error } = await supabase
        .from("contact_list_members")
        .delete()
        .eq("list_id", listId)
        .eq("contact_id", contactId);
      if (error) throw error;
    },
    onSuccess: (_, { listId }) => {
      qc.invalidateQueries({ queryKey: ["contact_list_members", listId] });
      qc.invalidateQueries({ queryKey: ["contact_lists"] });
    },
  });
}
