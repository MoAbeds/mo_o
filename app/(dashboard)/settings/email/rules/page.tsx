"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  Mail,
  CheckCircle2,
  ArrowRight,
  Save,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function EmailRulesPage() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);

  // New rule state
  const [conditionType, setConditionType] = useState("sender_domain");
  const [conditionValue, setConditionValue] = useState("");
  const [actionType, setActionType] = useState("create_task");
  const [actionConfig, setActionConfig] = useState<any>({
    priority: "high",
    status: "todo",
  });

  const { data: rules, isLoading } = useQuery({
    queryKey: ["email-rules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_rules")
        .select("*")
        .order("priority", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const createRuleMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Unauthenticated");

      const { data, error } = await supabase
        .from("email_rules")
        .insert({
          user_id: user.id,
          name: `Rule for ${conditionValue}`,
          condition_type: conditionType,
          condition_value: conditionValue,
          action_type: actionType,
          action_config: actionConfig,
          is_active: true,
          priority: (rules?.length || 0) + 1,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Rule created");
      setIsAdding(false);
      setConditionValue("");
      queryClient.invalidateQueries({ queryKey: ["email-rules"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("email_rules")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Rule deleted");
      queryClient.invalidateQueries({ queryKey: ["email-rules"] });
    },
  });

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#050810] text-white">
      <div className="p-8 pb-4 shrink-0 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-syne mb-1">
              Email Automation Rules
            </h1>
            <p className="text-sm text-white/50">
              Automatically triage incoming emails to your APEX OS workflow.
            </p>
          </div>
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition"
          >
            <Plus size={16} /> New Rule
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 max-w-5xl mx-auto w-full">
        {isAdding && (
          <div className="mb-8 p-6 bg-[#0a0f1d] border border-blue-500/30 rounded-2xl shadow-[0_0_20px_rgba(59,130,246,0.1)]">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <Mail className="text-blue-400" size={18} /> Define Routing Rule
            </h3>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-11 items-start">
              {/* WHEN */}
              <div className="lg:col-span-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-white/60 uppercase tracking-widest pl-1">
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />{" "}
                  When Email
                </div>
                <div className="space-y-3 p-4 bg-white/5 rounded-xl border border-white/5">
                  <label className="text-xs text-white/50">
                    Condition Type
                  </label>
                  <select
                    value={conditionType}
                    onChange={(e) => setConditionType(e.target.value)}
                    className="w-full bg-[#131b2c] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-indigo-500/50 outline-none"
                  >
                    <option value="sender_domain">
                      Sender Domain contains
                    </option>
                    <option value="sender_email">Sender Email equals</option>
                    <option value="subject_contains">Subject contains</option>
                    <option value="body_contains">Body contains</option>
                  </select>

                  <label className="text-xs text-white/50 pt-2 block">
                    Matches Value
                  </label>
                  <input
                    type="text"
                    value={conditionValue}
                    onChange={(e) => setConditionValue(e.target.value)}
                    placeholder={
                      conditionType.includes("domain")
                        ? "@client.com"
                        : "Urgent"
                    }
                    className="w-full bg-[#131b2c] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-indigo-500/50 outline-none placeholder:text-white/20"
                  />
                </div>
              </div>

              {/* ARROW */}
              <div className="hidden lg:flex lg:col-span-1 justify-center pt-14">
                <ArrowRight className="text-white/20" size={24} />
              </div>

              {/* THEN */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-white/60 uppercase tracking-widest pl-1">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />{" "}
                  Then Do
                </div>
                <div className="space-y-3 p-4 bg-white/5 rounded-xl border border-white/5">
                  <label className="text-xs text-white/50">Action Type</label>
                  <select
                    value={actionType}
                    onChange={(e) => {
                      setActionType(e.target.value);
                      setActionConfig(
                        e.target.value === "create_task"
                          ? { priority: "high", status: "todo" }
                          : { tags: [] },
                      );
                    }}
                    className="w-full bg-[#131b2c] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-emerald-500/50 outline-none"
                  >
                    <option value="create_task">Create Task</option>
                    <option value="create_note">Log as Note</option>
                    <option value="mark_read">Mark as Read (Ignore)</option>
                  </select>

                  {actionType === "create_task" && (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="text-xs text-white/50 block mb-1">
                          Priority
                        </label>
                        <select
                          value={actionConfig.priority}
                          onChange={(e) =>
                            setActionConfig({
                              ...actionConfig,
                              priority: e.target.value,
                            })
                          }
                          className="w-full bg-[#131b2c] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-emerald-500/50 outline-none"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-white/50 block mb-1">
                          Initial Status
                        </label>
                        <select
                          value={actionConfig.status}
                          onChange={(e) =>
                            setActionConfig({
                              ...actionConfig,
                              status: e.target.value,
                            })
                          }
                          className="w-full bg-[#131b2c] border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-emerald-500/50 outline-none"
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-white/5">
              <button
                onClick={() => setIsAdding(false)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white/50 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={() => createRuleMutation.mutate()}
                disabled={
                  !conditionValue.trim() || createRuleMutation.isPending
                }
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-white text-black hover:bg-white/90 disabled:opacity-50 transition"
              >
                {createRuleMutation.isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Save Rule
              </button>
            </div>
          </div>
        )}

        {/* Rules List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-white/30" size={32} />
            </div>
          ) : rules?.length === 0 && !isAdding ? (
            <div className="text-center py-20 border border-white/5 border-dashed rounded-3xl bg-white/5">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4 text-white/30">
                <Mail size={32} />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">
                No Automation Rules
              </h3>
              <p className="text-sm text-white/50 max-w-sm mx-auto mb-6">
                Create rules to automatically create tasks or notes when
                specific emails matching your criteria arrive in your connected
                inbox.
              </p>
              <button
                onClick={() => setIsAdding(true)}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition"
              >
                Create First Rule
              </button>
            </div>
          ) : (
            rules?.map((rule: any) => (
              <div
                key={rule.id}
                className="flex flex-col md:flex-row md:items-center justify-between p-5 bg-[#0a0f1d] border border-white/5 rounded-2xl hover:border-white/10 transition group"
              >
                <div className="flex items-start gap-4 mb-4 md:mb-0">
                  <div className="mt-1">
                    {rule.is_active ? (
                      <CheckCircle2 size={20} className="text-emerald-500" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-white/20" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-sm mb-1">
                      {rule.name}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-white/40">If</span>
                      <span className="px-2 py-1 rounded bg-indigo-500/10 text-indigo-400 font-medium border border-indigo-500/20">
                        {rule.condition_type.replace("_", " ")}: "
                        {rule.condition_value}"
                      </span>
                      <span className="text-white/40">then</span>
                      <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 font-medium border border-emerald-500/20">
                        {rule.action_type.replace("_", " ")}
                        {rule.action_type === "create_task" &&
                          ` (${rule.action_config.priority})`}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => deleteRuleMutation.mutate(rule.id)}
                  className="p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-400/10 transition md:opacity-0 group-hover:opacity-100 self-end md:self-auto"
                  title="Delete Rule"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
