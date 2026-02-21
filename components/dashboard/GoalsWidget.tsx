"use client";

import { useRouter } from "next/navigation";
import { Target } from "lucide-react";
import {
  WidgetCard,
  ProgressBar,
  WidgetSkeleton,
  EmptyState,
} from "./WidgetPrimitives";
import { useActiveGoals } from "@/lib/hooks/useCommandCenter";
import { formatDateRelative } from "@/lib/utils";
import type { Goal } from "@/types/database";

const CATEGORY_ICONS: Record<string, string> = {
  personal: "🧠",
  business: "💼",
  health: "🏃",
  financial: "💰",
};

export function GoalsWidget({ index }: { index: number }) {
  const { data: goals = [], isLoading } = useActiveGoals();
  const router = useRouter();
  const accent = "var(--color-goals)";

  return (
    <WidgetCard
      title="Active Goals"
      accent={accent}
      icon={<Target size={14} />}
      index={index}
      action={{ label: "All goals →", onClick: () => router.push("/goals") }}
    >
      {isLoading ? (
        <WidgetSkeleton lines={6} />
      ) : goals.length === 0 ? (
        <EmptyState
          icon="🎯"
          message="No active goals — set one to get started!"
        />
      ) : (
        <ul className="space-y-4">
          {goals.map((goal) => {
            const milestones = (goal as any).milestones ?? [];
            const completedMs = milestones.filter(
              (m: any) => !!m.completed_at,
            ).length;
            return (
              <li
                key={goal.id}
                className="cursor-pointer group"
                onClick={() => router.push(`/goals?id=${goal.id}`)}
              >
                <div className="flex items-start gap-2 mb-2">
                  <span className="text-base shrink-0 mt-0.5">
                    {CATEGORY_ICONS[goal.category] ?? "🎯"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div
                      className="text-sm font-medium leading-snug truncate group-hover:opacity-80 transition-opacity"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {goal.title}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span
                        className="text-xs"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {goal.progress_percent}% complete
                      </span>
                      {goal.target_date && (
                        <span
                          className="text-xs"
                          style={{ color: "var(--text-muted)" }}
                        >
                          → {formatDateRelative(goal.target_date)}
                        </span>
                      )}
                      {milestones.length > 0 && (
                        <span
                          className="text-xs"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {completedMs}/{milestones.length} milestones
                        </span>
                      )}
                    </div>
                  </div>
                  <div
                    className="text-xs font-bold shrink-0"
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      color: goal.color ?? accent,
                    }}
                  >
                    {goal.progress_percent}%
                  </div>
                </div>
                <ProgressBar
                  value={goal.progress_percent}
                  accent={goal.color ?? accent}
                />
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
