"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { CheckSquare, Circle, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  WidgetCard,
  WidgetSkeleton,
  PriorityChip,
  EmptyState,
} from "./WidgetPrimitives";
import { useTodayTasks, toggleTaskDone } from "@/lib/hooks/useCommandCenter";
import { formatDateRelative } from "@/lib/utils";
import type { Task } from "@/types/database";

export function TasksWidget({ index }: { index: number }) {
  const { data: tasks = [], isLoading } = useTodayTasks();
  const queryClient = useQueryClient();
  const router = useRouter();
  const accent = "var(--color-tasks)";

  async function handleToggle(task: Task) {
    const done = task.status !== "done";
    queryClient.setQueryData(["tasks", "today"], (old: Task[] = []) =>
      old.map((t) =>
        t.id === task.id ? { ...t, status: done ? "done" : "todo" } : t,
      ),
    );
    await toggleTaskDone(task.id, done);
    queryClient.invalidateQueries({ queryKey: ["tasks", "today"] });
  }

  return (
    <WidgetCard
      title="Today's Focus"
      accent={accent}
      icon={<CheckSquare size={14} />}
      index={index}
      action={{ label: "All tasks →", onClick: () => router.push("/tasks") }}
    >
      {isLoading ? (
        <WidgetSkeleton lines={5} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon="🎯"
          message="No tasks due today — you're ahead of schedule!"
        />
      ) : (
        <ul className="space-y-1">
          <AnimatePresence initial={false}>
            {tasks.slice(0, 7).map((task) => (
              <motion.li
                key={task.id}
                layout
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8, height: 0 }}
                className="flex items-start gap-2 py-1.5 group cursor-pointer rounded-lg px-1 -mx-1 transition-colors hover:bg-white/3"
                onClick={() => handleToggle(task)}
              >
                <button
                  className="mt-0.5 shrink-0 transition-colors"
                  style={{
                    color:
                      task.status === "done"
                        ? "var(--color-tasks)"
                        : "var(--text-muted)",
                  }}
                >
                  {task.status === "done" ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <Circle size={15} />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div
                    className="text-sm leading-snug truncate"
                    style={{
                      color:
                        task.status === "done"
                          ? "var(--text-muted)"
                          : "var(--text-primary)",
                      textDecoration:
                        task.status === "done" ? "line-through" : "none",
                    }}
                  >
                    {task.title}
                  </div>
                  {task.due_date && (
                    <div
                      className="text-[11px] mt-0.5"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {task.updated_at
                        ? formatDateRelative(task.updated_at)
                        : ""}
                      {(task as any).project?.name && (
                        <span
                          style={{
                            color:
                              (task as any).project.color ??
                              "var(--color-tasks)",
                          }}
                        >
                          {" "}
                          · {(task as any).project.name}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <PriorityChip priority={task.priority} />
              </motion.li>
            ))}
          </AnimatePresence>
          {tasks.length > 7 && (
            <div
              className="text-xs pt-1"
              style={{ color: "var(--text-muted)" }}
            >
              +{tasks.length - 7} more tasks
            </div>
          )}
        </ul>
      )}
    </WidgetCard>
  );
}
