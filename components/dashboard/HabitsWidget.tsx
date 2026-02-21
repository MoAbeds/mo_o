"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Flame, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { WidgetCard, WidgetSkeleton, EmptyState } from "./WidgetPrimitives";
import { useTodayHabits, toggleHabitLog } from "@/lib/hooks/useCommandCenter";

export function HabitsWidget({ index }: { index: number }) {
  const { data: habits = [], isLoading } = useTodayHabits();
  const queryClient = useQueryClient();
  const router = useRouter();
  const accent = "var(--color-goals)";

  const doneCount = habits.filter((h) => h.done).length;
  const total = habits.length;

  async function handleToggle(habitId: string, currently: boolean) {
    queryClient.setQueryData(["habits", "today"], (old: typeof habits) =>
      old.map((h) => (h.id === habitId ? { ...h, done: !currently } : h)),
    );
    await toggleHabitLog(habitId, !currently);
    queryClient.invalidateQueries({ queryKey: ["habits", "today"] });
  }

  return (
    <WidgetCard
      title="Habit Tracker"
      accent={accent}
      icon={<Zap size={14} />}
      index={index}
      action={{ label: "Goals →", onClick: () => router.push("/goals#habits") }}
    >
      {isLoading ? (
        <WidgetSkeleton lines={4} />
      ) : habits.length === 0 ? (
        <EmptyState icon="🔥" message="No habits set — create one in Goals!" />
      ) : (
        <div className="space-y-3">
          {/* Progress summary */}
          <div className="flex items-center justify-between">
            <span
              className="text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              {doneCount}/{total} done today
            </span>
            <div
              className="text-xs font-bold"
              style={{
                fontFamily: "var(--font-dm-mono)",
                color: doneCount === total ? "var(--color-finance)" : accent,
              }}
            >
              {total > 0 ? Math.round((doneCount / total) * 100) : 0}%
            </div>
          </div>

          {/* Habit rows */}
          <ul className="space-y-1.5">
            {habits.map((habit) => (
              <li
                key={habit.id}
                className="flex items-center gap-2 cursor-pointer group"
                onClick={() => handleToggle(habit.id, habit.done)}
              >
                <button
                  className="shrink-0 transition-colors"
                  style={{
                    color: habit.done
                      ? (habit.color ?? accent)
                      : "var(--text-muted)",
                  }}
                >
                  {habit.done ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <Circle size={16} />
                  )}
                </button>

                <span
                  className="text-sm flex-1 truncate transition-colors"
                  style={{
                    color: habit.done
                      ? "var(--text-secondary)"
                      : "var(--text-primary)",
                    textDecoration: habit.done ? "line-through" : "none",
                  }}
                >
                  {habit.icon && <span className="mr-1.5">{habit.icon}</span>}
                  {habit.title}
                </span>

                {habit.streak > 0 && (
                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    style={{
                      color:
                        habit.streak >= 7 ? "#f97316" : "var(--text-muted)",
                      fontFamily: "var(--font-dm-mono)",
                    }}
                  >
                    <Flame size={12} />
                    <span className="text-[11px]">{habit.streak}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>

          {doneCount === total && total > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-2 text-xs rounded-lg"
              style={{
                background: "rgba(16,185,129,0.08)",
                color: "var(--color-finance)",
                border: "1px solid rgba(16,185,129,0.12)",
              }}
            >
              🎉 All habits complete for today!
            </motion.div>
          )}
        </div>
      )}
    </WidgetCard>
  );
}
