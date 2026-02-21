"use client";

import { useRouter } from "next/navigation";
import { Heart, Moon, Zap, Smile } from "lucide-react";
import { WidgetCard, WidgetSkeleton } from "./WidgetPrimitives";
import { useHealthToday } from "@/lib/hooks/useCommandCenter";

const SCALE_LABELS: Record<number, string> = {
  1: "😞",
  2: "😕",
  3: "😐",
  4: "🙂",
  5: "😄",
};
const ENERGY_LABELS: Record<number, string> = {
  1: "💤",
  2: "🥱",
  3: "😐",
  4: "⚡",
  5: "🚀",
};

function ScaleBar({
  value,
  max = 5,
  color,
}: {
  value: number | null;
  max?: number;
  color: string;
}) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: max }).map((_, i) => (
        <div
          key={i}
          className="flex-1 h-1.5 rounded-full transition-all duration-500"
          style={{
            background:
              value !== null && i < value ? color : "rgba(255,255,255,0.06)",
          }}
        />
      ))}
    </div>
  );
}

export function HealthWidget({ index }: { index: number }) {
  const { data, isLoading } = useHealthToday();
  const router = useRouter();
  const accent = "var(--color-health)";

  const log = data?.log;
  const workouts = data?.workouts ?? [];
  const isLogged = !!log;

  return (
    <WidgetCard
      title="Health Today"
      accent={accent}
      icon={<Heart size={14} />}
      index={index}
      action={{ label: "Log →", onClick: () => router.push("/health") }}
    >
      {isLoading ? (
        <WidgetSkeleton lines={4} />
      ) : !isLogged ? (
        <button
          onClick={() => router.push("/health")}
          className="w-full py-4 rounded-xl text-sm transition-all hover:bg-white/5 border border-dashed text-center"
          style={{
            borderColor: "var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          📊 Log today&apos;s health data
        </button>
      ) : (
        <div className="space-y-3">
          {/* Sleep */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Moon size={14} style={{ color: "var(--color-calendar)" }} />
              <span
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Sleep
              </span>
            </div>
            <span
              className="text-sm font-semibold"
              style={{
                fontFamily: "var(--font-dm-mono)",
                color: "var(--color-calendar)",
              }}
            >
              {log.sleep_hours ?? "—"}h
            </span>
          </div>

          {/* Mood */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Smile size={14} style={{ color: "var(--color-goals)" }} />
                <span
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Mood
                </span>
              </div>
              <span className="text-base">
                {SCALE_LABELS[log.mood ?? 0] ?? "—"}
              </span>
            </div>
            <ScaleBar value={log.mood} color="var(--color-goals)" />
          </div>

          {/* Energy */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Zap size={14} style={{ color: "var(--color-automation)" }} />
                <span
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Energy
                </span>
              </div>
              <span className="text-base">
                {ENERGY_LABELS[log.energy ?? 0] ?? "—"}
              </span>
            </div>
            <ScaleBar value={log.energy} color="var(--color-automation)" />
          </div>

          {/* Workouts */}
          {workouts.length > 0 && (
            <div
              className="text-xs px-3 py-2 rounded-lg flex items-center gap-2"
              style={{ background: `${accent}12`, color: accent }}
            >
              🏃{" "}
              {workouts
                .map((w) => `${w.type} ${w.duration_minutes}m`)
                .join(", ")}
            </div>
          )}

          {/* Weight */}
          {log.weight_kg && (
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: "var(--text-secondary)" }}>Weight</span>
              <span
                style={{
                  fontFamily: "var(--font-dm-mono)",
                  color: "var(--text-primary)",
                }}
              >
                {log.weight_kg} kg
              </span>
            </div>
          )}
        </div>
      )}
    </WidgetCard>
  );
}
