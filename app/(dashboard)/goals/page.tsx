"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Loader2,
  Target,
  Flame,
  CheckCircle2,
  Circle,
  ChevronRight,
} from "lucide-react";
import {
  useGoals,
  useCreateGoal,
  useUpdateGoal,
  useHabits,
  useCreateHabit,
} from "@/lib/hooks/useModules";
import { cn } from "@/lib/utils";
import type { Goal, GoalCategory, Habit, GoalStatus } from "@/types/database";
import { format } from "date-fns";

const formatDate = (dateStr: string, fmt: string = "MMM d, yyyy") =>
  format(new Date(dateStr + (dateStr.includes("T") ? "" : "T12:00:00")), fmt);

const CATEGORY_COLORS: Record<GoalCategory, string> = {
  personal: "var(--color-ai)",
  business: "var(--color-tasks)",
  health: "var(--color-health)",
  financial: "var(--color-finance)",
};
const CATEGORY_ICONS: Record<GoalCategory, string> = {
  personal: "🧠",
  business: "💼",
  health: "🏃",
  financial: "💰",
};

// ─── Add Goal Modal ───────────────────────────────────────────────────────────
function AddGoalModal({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<GoalCategory>("personal");
  const [targetDate, setTargetDate] = useState("");
  const [description, setDescription] = useState("");
  const { mutateAsync, isPending } = useCreateGoal();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await mutateAsync({
      title: title.trim(),
      category,
      target_date: targetDate || null,
      description: description || null,
      status: "active",
      progress_percent: 0,
      color: CATEGORY_COLORS[category],
      icon: CATEGORY_ICONS[category],
    } as any);
    onClose();
  }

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
        className="relative z-10 w-full max-w-md rounded-2xl overflow-hidden"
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
            New Goal
          </h2>
          <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Goal title…"
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
            onFocus={(e) => (e.target.style.borderColor = "var(--color-goals)")}
            onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            rows={2}
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Category
              </label>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    "personal",
                    "business",
                    "health",
                    "financial",
                  ] as GoalCategory[]
                ).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className="py-1.5 rounded-lg text-xs font-medium capitalize transition-all"
                    style={{
                      background:
                        category === c
                          ? `${CATEGORY_COLORS[c]}33`
                          : "var(--bg-surface)",
                      color:
                        category === c
                          ? CATEGORY_COLORS[c]
                          : "var(--text-secondary)",
                      border: `1px solid ${category === c ? CATEGORY_COLORS[c] : "var(--border)"}`,
                    }}
                  >
                    {CATEGORY_ICONS[c]} {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Target Date
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={isPending || !title.trim()}
            className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "var(--color-goals)", color: "#fff" }}
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            Create Goal
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Goal card ────────────────────────────────────────────────────────────────
function GoalCard({
  goal,
  onUpdate,
}: {
  goal: Goal;
  onUpdate: (id: string, u: Partial<Goal>) => void;
}) {
  const color =
    goal.color ??
    CATEGORY_COLORS[goal.category as GoalCategory] ??
    "var(--color-goals)";
  const milestones = (goal as any).milestones ?? [];
  const habits = (goal as any).habits ?? [];
  const done = milestones.filter((m: any) => !!m.completed_at).length;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl p-4"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
          style={{ background: `${color}22` }}
        >
          {goal.icon ?? CATEGORY_ICONS[goal.category as GoalCategory] ?? "🎯"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3
              className="text-sm font-semibold leading-snug"
              style={{ color: "var(--text-primary)" }}
            >
              {goal.title}
            </h3>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() =>
                  onUpdate(goal.id, {
                    status: goal.status === "active" ? "completed" : "active",
                  })
                }
                className="text-xs px-2 py-0.5 rounded-md transition-all"
                style={{
                  background:
                    goal.status === "completed"
                      ? "rgba(16,185,129,0.15)"
                      : "transparent",
                  color:
                    goal.status === "completed"
                      ? "var(--color-finance)"
                      : "var(--text-muted)",
                  border: "1px solid var(--border)",
                }}
              >
                {goal.status === "completed" ? "✓ Done" : "Mark done"}
              </button>
            </div>
          </div>
          {goal.description && (
            <p
              className="text-xs mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              {goal.description}
            </p>
          )}
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {goal.target_date && (
              <span
                className="text-[11px]"
                style={{ color: "var(--text-muted)" }}
              >
                → {formatDate(goal.target_date)}
              </span>
            )}
            {milestones.length > 0 && (
              <span
                className="text-[11px]"
                style={{ color: "var(--text-muted)" }}
              >
                {done}/{milestones.length} milestones
              </span>
            )}
            {habits.length > 0 && (
              <span
                className="text-[11px]"
                style={{ color: "var(--text-muted)" }}
              >
                {habits.length} habits linked
              </span>
            )}
          </div>
        </div>
      </div>
      {/* Progress */}
      <div className="mt-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Progress
          </span>
          <span
            className="text-xs font-bold"
            style={{ fontFamily: "var(--font-dm-mono)", color }}
          >
            {goal.progress_percent}%
          </span>
        </div>
        <div
          className="h-2 rounded-full overflow-hidden"
          style={{ background: "rgba(255,255,255,0.06)" }}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${goal.progress_percent}%` }}
            transition={{ duration: 0.8 }}
            className="h-full rounded-full"
            style={{ background: color }}
          />
        </div>
        {/* Quick progress adjust */}
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={goal.progress_percent}
          onChange={(e) =>
            onUpdate(goal.id, { progress_percent: parseInt(e.target.value) })
          }
          className="w-full mt-2 h-1 rounded-full appearance-none cursor-pointer"
          style={{ accentColor: color }}
        />
      </div>
    </motion.div>
  );
}

// ─── Habit row ────────────────────────────────────────────────────────────────
function HabitRow({
  habit,
}: {
  habit: Habit & { done?: boolean; streak?: number };
}) {
  return (
    <div
      className="flex items-center gap-3 p-3 rounded-xl"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0"
        style={{ background: `${habit.color ?? "var(--color-goals)"}22` }}
      >
        {habit.icon ?? "🎯"}
      </div>
      <div className="flex-1 min-w-0">
        <div
          className="text-sm font-medium"
          style={{ color: "var(--text-primary)" }}
        >
          {habit.title}
        </div>
        <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
          {habit.frequency === "specific_days"
            ? `${habit.specific_days?.length ?? 0} days/week`
            : habit.frequency}
          {" · "}
          {habit.target_count_per_period}× per period
        </div>
      </div>
      {(habit as any).streak > 0 && (
        <div
          className="flex items-center gap-0.5 text-sm"
          style={{ color: "#f97316" }}
        >
          <Flame size={14} />
          <span style={{ fontFamily: "var(--font-dm-mono)" }}>
            {(habit as any).streak}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Main Goals Page ──────────────────────────────────────────────────────────
export default function GoalsPage() {
  const [tab, setTab] = useState<"goals" | "habits">("goals");
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<GoalStatus | "all">(
    "active",
  );

  const { data: goals = [], isLoading: goalsLoading } = useGoals(
    statusFilter === "all" ? undefined : statusFilter,
  );
  const { data: habits = [], isLoading: habitsLoading } = useHabits();
  const { mutate: updateGoal } = useUpdateGoal();

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div
        className="px-6 pt-6 pb-4 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <h1
            className="text-xl font-bold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            Goals & Habits
          </h1>
          <button
            onClick={() => setShowAddGoal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: "var(--color-goals)", color: "#fff" }}
          >
            <Plus size={15} /> New Goal
          </button>
        </div>

        <div className="flex gap-1">
          {(["goals", "habits"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all"
              style={{
                background: tab === t ? "var(--color-goals)" : "transparent",
                color: tab === t ? "#fff" : "var(--text-secondary)",
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {tab === "goals" && (
          <>
            <div className="flex gap-1 mb-5">
              {(["active", "completed", "all"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className="px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all"
                  style={{
                    background:
                      statusFilter === s
                        ? "rgba(245,158,11,0.15)"
                        : "transparent",
                    color:
                      statusFilter === s
                        ? "var(--color-goals)"
                        : "var(--text-secondary)",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            {goalsLoading ? (
              <div className="flex justify-center py-16">
                <Loader2
                  size={24}
                  className="animate-spin"
                  style={{ color: "var(--text-muted)" }}
                />
              </div>
            ) : goals.length === 0 ? (
              <div
                className="text-center py-16 text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                No {statusFilter} goals —{" "}
                {statusFilter === "active" ? "add one above!" : ""}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-4xl">
                {goals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    onUpdate={(id, u) => updateGoal({ id, ...u })}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {tab === "habits" && (
          <>
            {habitsLoading ? (
              <div className="flex justify-center py-16">
                <Loader2
                  size={24}
                  className="animate-spin"
                  style={{ color: "var(--text-muted)" }}
                />
              </div>
            ) : habits.length === 0 ? (
              <div
                className="text-center py-16 text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                No habits yet — create a goal and link habits to it!
              </div>
            ) : (
              <div className="space-y-2 max-w-2xl">
                {habits.map((habit) => (
                  <HabitRow key={habit.id} habit={habit as any} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {showAddGoal && <AddGoalModal onClose={() => setShowAddGoal(false)} />}
    </div>
  );
}
