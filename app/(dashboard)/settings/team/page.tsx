"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  MoreVertical,
  Shield,
  User,
  Eye,
  Edit2,
  Key,
  Users,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn, formatDateRelative } from "@/lib/utils";

const ALL_MODULES = [
  { id: "command-center", label: "Command Center" },
  { id: "finances", label: "Finances & Billing" },
  { id: "tasks", label: "Tasks & Projects" },
  { id: "goals", label: "Goals & Habits" },
  { id: "calendar", label: "Calendar" },
  { id: "crm", label: "CRM & Contacts" },
  { id: "inbox", label: "Communications" },
  { id: "files", label: "File Management" },
];

export default function TeamSettingsPage() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "member" | "viewer">(
    "member",
  );
  const [modulePermissions, setModulePermissions] = useState<
    Record<string, any>
  >({});

  const { data: members, isLoading } = useQuery({
    queryKey: ["workspace-members"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];

      // Fetch the workspaces the user belongs to
      const { data: wsData } = await (supabase as any)
        .from("space_mems") // alias for subqueries
        .rpc("get_user_workspaces") // Assume there's a simpler query, let's just query direct
        .select("*");

      const { data, error } = await supabase
        .from("workspace_members")
        .select(
          `
                    id, role, invited_email, invite_accepted, joined_at,
                    module_permissions (*)
                `,
        )
        .order("created_at", { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  const inviteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/workspace/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail,
          role: inviteRole,
          module_permissions: modulePermissions,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to invite");
      return data;
    },
    onSuccess: () => {
      toast.success("Invitation sent!");
      setIsInviteModalOpen(false);
      setInviteEmail("");
      setModulePermissions({});
      queryClient.invalidateQueries({ queryKey: ["workspace-members"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("workspace_members")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Member removed");
      queryClient.invalidateQueries({ queryKey: ["workspace-members"] });
    },
  });

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#050810] text-white">
      <div className="p-8 pb-4 shrink-0 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-syne mb-1">
              Team Collaboration
            </h1>
            <p className="text-sm text-white/50">
              Manage your workspace members and their access thresholds.
            </p>
          </div>
          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition"
          >
            <Plus size={16} /> Invite Member
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 max-w-5xl mx-auto w-full space-y-8">
        {/* Members List */}
        <div className="bg-[#0a0f1d] border border-white/5 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-white/5 text-white/40 uppercase text-[10px] font-semibold tracking-wider">
                <tr>
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Permissions (Modules)</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-white/30"
                    >
                      <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                    </td>
                  </tr>
                ) : members?.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-white/50 border-none"
                    >
                      No team members found. Start by inviting someone!
                    </td>
                  </tr>
                ) : (
                  members?.map((member: any) => (
                    <tr
                      key={member.id}
                      className="hover:bg-white/[0.02] transition group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 font-bold flex items-center justify-center shrink-0">
                            {member.invited_email[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-white/90">
                              {member.invited_email}
                            </p>
                            {member.joined_at && (
                              <p className="text-xs text-white/40">
                                Joined {formatDateRelative(member.joined_at)}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 capitalize font-medium">
                        {member.role === "owner" && (
                          <span className="flex items-center gap-1.5 text-indigo-400">
                            <Shield size={14} /> Owner
                          </span>
                        )}
                        {member.role === "admin" && (
                          <span className="flex items-center gap-1.5 text-blue-400">
                            <Key size={14} /> Admin
                          </span>
                        )}
                        {member.role === "member" && (
                          <span className="flex items-center gap-1.5 text-emerald-400">
                            <User size={14} /> Member
                          </span>
                        )}
                        {member.role === "viewer" && (
                          <span className="flex items-center gap-1.5 text-white/60">
                            <Eye size={14} /> Viewer
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {member.invite_accepted ? (
                          <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded text-xs font-semibold">
                            Active
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-amber-500/10 text-amber-400 rounded text-xs font-semibold">
                            Pending Invite
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {member.role === "owner" || member.role === "admin" ? (
                          <span className="text-white/40">
                            All Core Modules
                          </span>
                        ) : (
                          <div className="flex gap-1">
                            {member.module_permissions?.map((p: any) => (
                              <span
                                key={p.id}
                                className="w-2 h-2 rounded-full bg-blue-500/50"
                                title={p.module}
                              />
                            ))}
                            {(!member.module_permissions ||
                              member.module_permissions.length === 0) && (
                              <span className="text-white/30 text-xs">
                                None
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition">
                          <MoreVertical size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Invite Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0a0f1d] border border-white/10 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-white/10 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Users size={20} />
              </div>
              <div>
                <h3 className="font-bold text-white text-lg">
                  Send Invitation
                </h3>
                <p className="text-xs text-white/50">
                  Invite a collaborator to your APEX OS workspace.
                </p>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-white/50 block mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="w-full bg-[#131b2c] border border-white/10 rounded-lg p-3 text-sm text-white focus:border-blue-500 outline-none placeholder:text-white/20"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-white/50 block mb-2">
                  Role Status
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(["admin", "member", "viewer"] as const).map((role) => (
                    <button
                      key={role}
                      onClick={() => setInviteRole(role)}
                      className={cn(
                        "p-3 rounded-lg border text-sm font-semibold capitalize transition flex flex-col items-center gap-1",
                        inviteRole === role
                          ? "bg-blue-500/20 border-blue-500 text-blue-400"
                          : "bg-[#131b2c] border-white/5 text-white/50 hover:bg-white/5 hover:text-white/80",
                      )}
                    >
                      {role}
                      <span className="text-[10px] font-normal opacity-70">
                        {role === "admin" && "Full logic access"}
                        {role === "member" && "Edit assigned modules"}
                        {role === "viewer" && "Read-only constraints"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {(inviteRole === "member" || inviteRole === "viewer") && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-white/50 block mb-4 flex items-center gap-2">
                    Module Capabilities{" "}
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px]">
                      Optional
                    </span>
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {ALL_MODULES.map((mod) => {
                      const isActive = !!modulePermissions[mod.id];
                      return (
                        <div
                          key={mod.id}
                          className={cn(
                            "border rounded-xl p-3 flex flex-col gap-3 transition",
                            isActive
                              ? "border-blue-500/30 bg-blue-500/5"
                              : "border-white/5 bg-[#131b2c]",
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-white/90">
                              {mod.label}
                            </span>
                            <button
                              onClick={() =>
                                setModulePermissions((prev) => {
                                  const p = { ...prev };
                                  if (p[mod.id]) delete p[mod.id];
                                  else
                                    p[mod.id] = {
                                      can_view: true,
                                      can_create: false,
                                      can_edit: false,
                                      can_delete: false,
                                    };
                                  return p;
                                })
                              }
                              className={cn(
                                "w-10 h-5 rounded-full relative transition",
                                isActive ? "bg-blue-500" : "bg-white/10",
                              )}
                            >
                              <div
                                className={cn(
                                  "absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full transition-transform",
                                  isActive ? "left-[22px]" : "left-1",
                                )}
                              />
                            </button>
                          </div>

                          {isActive && inviteRole === "member" && (
                            <div className="flex items-center gap-4 text-xs mt-1 border-t border-white/5 pt-3">
                              <label className="flex items-center gap-1.5 text-white/60 hover:text-white cursor-pointer transition">
                                <input
                                  type="checkbox"
                                  checked={
                                    modulePermissions[mod.id]?.can_create
                                  }
                                  onChange={(e) =>
                                    setModulePermissions((prev) => ({
                                      ...prev,
                                      [mod.id]: {
                                        ...prev[mod.id],
                                        can_create: e.target.checked,
                                      },
                                    }))
                                  }
                                  className="accent-blue-500"
                                />{" "}
                                Create
                              </label>
                              <label className="flex items-center gap-1.5 text-white/60 hover:text-white cursor-pointer transition">
                                <input
                                  type="checkbox"
                                  checked={modulePermissions[mod.id]?.can_edit}
                                  onChange={(e) =>
                                    setModulePermissions((prev) => ({
                                      ...prev,
                                      [mod.id]: {
                                        ...prev[mod.id],
                                        can_edit: e.target.checked,
                                      },
                                    }))
                                  }
                                  className="accent-blue-500"
                                />{" "}
                                Edit
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-white/10 bg-[#050810] flex items-center justify-end gap-3 shrink-0">
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white/50 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={() => inviteMutation.mutate()}
                disabled={!inviteEmail.trim() || inviteMutation.isPending}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 transition"
              >
                {inviteMutation.isPending && (
                  <Loader2 size={16} className="animate-spin" />
                )}
                Send Invite Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
