"use client";

import { useRouter } from "next/navigation";
import { Calendar, Clock } from "lucide-react";
import { format, parseISO } from "date-fns";
import {
  WidgetCard,
  WidgetSkeleton,
  EmptyState,
  StatusDot,
} from "./WidgetPrimitives";
import { useTodaySchedule } from "@/lib/hooks/useCommandCenter";
import type { CalendarEvent } from "@/types/database";

const TYPE_COLORS: Record<string, string> = {
  meeting: "var(--color-calendar)",
  event: "var(--color-tasks)",
  reminder: "var(--color-goals)",
  block: "var(--text-muted)",
};

function formatTime(iso: string) {
  return format(parseISO(iso), "h:mm a");
}

function isNowBetween(start: string, end: string) {
  const now = Date.now();
  return now >= new Date(start).getTime() && now <= new Date(end).getTime();
}

export function ScheduleWidget({ index }: { index: number }) {
  const { data: events = [], isLoading } = useTodaySchedule();
  const router = useRouter();
  const accent = "var(--color-calendar)";

  const now = new Date();
  const upcoming = events.filter((e) => new Date(e.end_time) >= now);

  return (
    <WidgetCard
      title="Today's Schedule"
      accent={accent}
      icon={<Calendar size={14} />}
      index={index}
      action={{ label: "Calendar →", onClick: () => router.push("/calendar") }}
    >
      {isLoading ? (
        <WidgetSkeleton lines={4} />
      ) : upcoming.length === 0 ? (
        <EmptyState icon="📅" message="Clear schedule — make it count!" />
      ) : (
        <ol className="space-y-2 relative">
          {/* Timeline line */}
          <div
            className="absolute left-[5px] top-2 bottom-2 w-px"
            style={{ background: "var(--border)" }}
          />
          {upcoming.slice(0, 5).map((ev) => {
            const isActive = isNowBetween(ev.start_time, ev.end_time);
            const color = TYPE_COLORS[ev.type] ?? "var(--text-secondary)";
            return (
              <li key={ev.id} className="flex gap-3 pl-4 relative">
                {/* Timeline dot */}
                <div
                  className="absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full border-2 shrink-0"
                  style={{
                    borderColor: isActive ? color : "var(--border)",
                    background: isActive ? color : "var(--bg-card)",
                    boxShadow: isActive ? `0 0 8px ${color}` : "none",
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {isActive && <StatusDot running={true} />}
                    <span
                      className="text-sm font-medium truncate"
                      style={{
                        color: isActive
                          ? "var(--text-primary)"
                          : "var(--text-secondary)",
                      }}
                    >
                      {ev.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Clock size={11} style={{ color: "var(--text-muted)" }} />
                    <span
                      className="text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {formatTime(ev.start_time)}
                      {!ev.all_day && ` – ${formatTime(ev.end_time)}`}
                    </span>
                    <span
                      className="text-[10px] px-1.5 py-px rounded"
                      style={{
                        background: `${color}18`,
                        color,
                        fontFamily: "var(--font-dm-mono)",
                      }}
                    >
                      {ev.type}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </WidgetCard>
  );
}
