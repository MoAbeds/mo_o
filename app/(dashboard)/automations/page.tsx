"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Loader2,
  Zap,
  Play,
  Pause,
  Trash2,
  ChevronRight,
  Settings,
  CheckCircle,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { formatDateRelative, cn } from "@/lib/utils";
import type { Automation, AutomationLog } from "@/types/database";

const supabase = createClient();

// ─── Hooks ────────────────────────────────────────────────────────────────────
function useAutomations() {
  return useQuery({
    queryKey: ["automations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("automations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Automation[];
    },
  });
}

function useAutomationLogs(automationId?: string) {
  return useQuery({
    queryKey: ["automation_logs", automationId],
    queryFn: async () => {
      let q = supabase
        .from("automation_logs")
        .select("*, automation:automations(name)")
        .order("created_at", { ascending: false })
        .limit(50);
      if (automationId) q = q.eq("automation_id", automationId);
      const { data, error } = await q;
      if (error) throw error;
      return data as AutomationLog[];
    },
  });
}

// ─── Trigger / Action templates ───────────────────────────────────────────────
const TRIGGERS = [
  {
    id: "task_completed",
    label: "Task completed",
    icon: "✅",
    module: "tasks",
  },
  {
    id: "goal_progress",
    label: "Goal progress updated",
    icon: "🎯",
    module: "goals",
  },
  {
    id: "expense_logged",
    label: "Expense logged",
    icon: "💰",
    module: "finances",
  },
  {
    id: "deal_stage_change",
    label: "Deal stage changes",
    icon: "📈",
    module: "crm",
  },
  {
    id: "follow_up_due",
    label: "Follow-up due today",
    icon: "🔔",
    module: "crm",
  },
  {
    id: "habit_missed",
    label: "Habit missed for 2 days",
    icon: "🏃",
    module: "goals",
  },
  {
    id: "health_not_logged",
    label: "Health not logged",
    icon: "❤️",
    module: "health",
  },
  {
    id: "daily_schedule",
    label: "Daily at a set time",
    icon: "⏰",
    module: "system",
  },
  {
    id: "weekly_summary",
    label: "Weekly on Monday",
    icon: "📅",
    module: "system",
  },
];

const ACTIONS = [
  { id: "create_task", label: "Create a task", icon: "✅" },
  { id: "send_notification", label: "Send notification", icon: "🔔" },
  { id: "log_journal", label: "Log to journal note", icon: "📝" },
  { id: "create_followup", label: "Create follow-up", icon: "📞" },
  { id: "update_goal", label: "Update goal progress", icon: "🎯" },
  { id: "ai_summary", label: "Ask AI for a summary", icon: "🤖" },
  { id: "webhook", label: "Call a webhook endpoint", icon: "🔗" },
];

const STATUS_COLORS: Record<string, string> = {
  active: "var(--color-finance)",
  inactive: "var(--text-muted)",
  error: "var(--color-health)",
};

// ─── Create Automation Modal ──────────────────────────────────────────────────
function CreateAutomationModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("");
  const [action, setAction] = useState("");
  const [description, setDescription] = useState("");
  const qc = useQueryClient();

  const { mutateAsync, isPending } = useMutation({
    mutationFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase.from("automations").insert({
        name: name.trim(),
        description: description.trim() || null,
        status: "active",
        trigger_type: trigger,
        trigger_config: {},
        actions: [{ type: action, config: {} }],
        run_count: 0,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["automations"] });
      onClose();
    },
  });

  const canSubmit = name.trim() && trigger && action;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0"
        style={{ background: "rgba(5,8,16,0.7)", backdropFilter: "blur(4px)" }}
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 w-full max-w-lg rounded-2xl overflow-hidden"
        style={{
          background: "var(--bg-elevated, #1a2332)",
          border: "1px solid var(--border-active)",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <h2
            className="font-semibold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            New Automation
          </h2>
          <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Name */}
          <div>
            <label
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Automation name *
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Weekly task cleanup"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
              onFocus={(e) =>
                (e.target.style.borderColor = "var(--color-automation)")
              }
              onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
            />
          </div>

          {/* Trigger */}
          <div>
            <label
              className="text-xs mb-2 block"
              style={{ color: "var(--text-secondary)" }}
            >
              When this happens (trigger) *
            </label>
            <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-auto">
              {TRIGGERS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTrigger(t.id)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-left transition-all"
                  style={{
                    background:
                      trigger === t.id
                        ? "rgba(249,115,22,0.12)"
                        : "var(--bg-surface)",
                    border: `1px solid ${trigger === t.id ? "var(--color-automation)" : "var(--border)"}`,
                    color:
                      trigger === t.id
                        ? "var(--color-automation)"
                        : "var(--text-secondary)",
                  }}
                >
                  <span>{t.icon}</span>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action */}
          <div>
            <label
              className="text-xs mb-2 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Do this (action) *
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ACTIONS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAction(a.id)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-left transition-all"
                  style={{
                    background:
                      action === a.id
                        ? "rgba(167,139,250,0.12)"
                        : "var(--bg-surface)",
                    border: `1px solid ${action === a.id ? "var(--color-ai)" : "var(--border)"}`,
                    color:
                      action === a.id
                        ? "var(--color-ai)"
                        : "var(--text-secondary)",
                  }}
                >
                  <span>{a.icon}</span>
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Description (optional)
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this automation do?"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <button
            onClick={() => mutateAsync()}
            disabled={isPending || !canSubmit}
            className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-all active:scale-[0.98]"
            style={{ background: "var(--color-automation)", color: "#fff" }}
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            <Zap size={14} /> Create Automation
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Automation card ──────────────────────────────────────────────────────────
function AutomationCard({
  automation,
  isSelected,
  onClick,
  onToggle,
  onDelete,
}: {
  automation: Automation;
  isSelected: boolean;
  onClick: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const trigger = TRIGGERS.find((t) => t.id === automation.trigger_type);
  const action = ACTIONS.find(
    (a) => a.id === (automation.actions as any)?.[0]?.type,
  );
  const statusColor =
    STATUS_COLORS[automation.status ?? "inactive"] ?? "var(--text-muted)";

  return (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClick}
      className={cn(
        "group p-4 rounded-xl cursor-pointer transition-all",
        isSelected && "ring-1",
      )}
      style={{
        background: isSelected ? "rgba(249,115,22,0.06)" : "var(--bg-card)",
        border: `1px solid ${isSelected ? "var(--color-automation)" : "var(--border)"}`,
        ...(isSelected ? { "--tw-ring-color": "var(--color-automation)" } : {}),
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-lg"
            style={{ background: "rgba(249,115,22,0.1)" }}
          >
            {trigger?.icon ?? "⚡"}
          </div>
          <div className="flex-1 min-w-0">
            <div
              className="text-sm font-semibold truncate"
              style={{ color: "var(--text-primary)" }}
            >
              {automation.name}
            </div>
            {trigger && action && (
              <div
                className="flex items-center gap-1 mt-0.5 text-[11px]"
                style={{ color: "var(--text-secondary)" }}
              >
                <span>{trigger.label}</span>
                <ChevronRight
                  size={10}
                  style={{ color: "var(--text-muted)" }}
                />
                <span>{action.label}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: statusColor }}
          />
          <span
            className="text-[10px] capitalize"
            style={{ color: statusColor, fontFamily: "var(--font-dm-mono)" }}
          >
            {automation.status}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3">
        <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
          Ran {automation.run_count ?? 0}× ·{" "}
          {automation.last_run_at
            ? `last ${formatDateRelative(automation.last_run_at)}`
            : "never run"}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg transition-all hover:bg-white/5"
            style={{
              color:
                automation.status === "active"
                  ? "var(--text-secondary)"
                  : "var(--color-finance)",
            }}
          >
            {automation.status === "active" ? (
              <Pause size={11} />
            ) : (
              <Play size={11} />
            )}
            {automation.status === "active" ? "Pause" : "Enable"}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="text-[11px] px-2 py-0.5 rounded-lg transition-all hover:bg-white/5"
            style={{ color: "var(--color-health)" }}
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Automations Page ────────────────────────────────────────────────────
export default function AutomationsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data: automations = [], isLoading } = useAutomations();
  const { data: logs = [] } = useAutomationLogs(selectedId ?? undefined);

  const { mutate: toggleStatus } = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const next = status === "active" ? "inactive" : "active";
      // @ts-ignore
      const { error } = await supabase
        .from("automations")
        .update({ status: next })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["automations"] }),
  });

  const { mutate: deleteAutomation } = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("automations")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setSelectedId(null);
      qc.invalidateQueries({ queryKey: ["automations"] });
    },
  });

  const activeCount = automations.filter((a) => a.status === "active").length;

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left panel */}
      <div
        className="flex flex-col w-[420px] shrink-0 border-r overflow-hidden"
        style={{ borderColor: "var(--border)" }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center justify-between mb-1">
            <h1
              className="text-lg font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              Automations
            </h1>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
              style={{ background: "var(--color-automation)", color: "#fff" }}
            >
              <Plus size={14} /> New
            </button>
          </div>
          <div
            className="flex items-center gap-3 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            <span>{automations.length} total</span>
            <span className="w-1 h-1 rounded-full bg-current" />
            <span style={{ color: "var(--color-finance)" }}>
              {activeCount} active
            </span>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-auto p-4 space-y-2">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2
                size={20}
                className="animate-spin"
                style={{ color: "var(--text-muted)" }}
              />
            </div>
          ) : automations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
              <div className="text-4xl">⚡</div>
              <div>
                <div
                  className="text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  No automations yet
                </div>
                <div
                  className="text-xs mt-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Create your first automation to connect your workflow
                </div>
              </div>
              <button
                onClick={() => setShowCreate(true)}
                className="px-4 py-2 rounded-xl text-sm font-medium"
                style={{ background: "var(--color-automation)", color: "#fff" }}
              >
                Create Automation
              </button>
            </div>
          ) : (
            automations.map((a) => (
              <AutomationCard
                key={a.id}
                automation={a}
                isSelected={selectedId === a.id}
                onClick={() => setSelectedId(selectedId === a.id ? null : a.id)}
                onToggle={() =>
                  toggleStatus({ id: a.id, status: a.status ?? "inactive" })
                }
                onDelete={() => deleteAutomation(a.id)}
              />
            ))
          )}
        </div>
      </div>

      {/* Right panel: execution logs */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!selectedId ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center p-8">
            <div className="text-5xl">📋</div>
            <div>
              <div
                className="text-base font-semibold"
                style={{
                  fontFamily: "var(--font-syne)",
                  color: "var(--text-primary)",
                }}
              >
                Select an automation
              </div>
              <div
                className="text-sm mt-1"
                style={{ color: "var(--text-secondary)" }}
              >
                View execution history and configure triggers
              </div>
            </div>
          </div>
        ) : (
          <>
            <div
              className="px-6 py-4 shrink-0"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <div
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Execution Log
              </div>
              <div
                className="text-xs mt-0.5"
                style={{ color: "var(--text-secondary)" }}
              >
                {automations.find((a) => a.id === selectedId)?.name}
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6 space-y-2">
              {logs.length === 0 ? (
                <div
                  className="text-center py-12 text-sm"
                  style={{ color: "var(--text-muted)" }}
                >
                  No executions yet — this automation hasn&apos;t run.
                </div>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 p-3 rounded-xl"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="mt-0.5 shrink-0">
                      {log.status === "success" ? (
                        <CheckCircle
                          size={15}
                          style={{ color: "var(--color-finance)" }}
                        />
                      ) : (
                        <X size={15} style={{ color: "var(--color-health)" }} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className="text-xs font-medium"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {log.status === "success"
                          ? "Executed successfully"
                          : "Execution failed"}
                      </div>
                      {log.error_message && (
                        <div
                          className="text-xs mt-1 font-mono"
                          style={{ color: "var(--color-health)" }}
                        >
                          {log.error_message}
                        </div>
                      )}
                      {log.execution_time_ms && (
                        <div
                          className="text-[11px] mt-0.5"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {log.execution_time_ms}ms
                        </div>
                      )}
                    </div>
                    <div
                      className="text-[11px] shrink-0"
                      style={{
                        fontFamily: "var(--font-dm-mono)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {formatDateRelative(log.created_at)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {showCreate && (
        <CreateAutomationModal onClose={() => setShowCreate(false)} />
      )}
    </div>
  );
}
