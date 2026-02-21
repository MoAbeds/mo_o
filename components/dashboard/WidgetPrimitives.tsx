"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// ─── Skeleton loader ───────────────────────────────────────────────────────────
export function WidgetSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3 p-1">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-4 rounded-md animate-pulse"
          style={{
            background: "rgba(255,255,255,0.05)",
            width: `${70 + Math.random() * 30}%`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Widget container ──────────────────────────────────────────────────────────
interface WidgetCardProps {
  title: string;
  accent: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  action?: { label: string; onClick: () => void };
  index?: number;
}

export function WidgetCard({
  title,
  accent,
  icon,
  children,
  className,
  action,
  index = 0,
}: WidgetCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: "easeOut" }}
      className={cn(
        "flex flex-col min-h-0 overflow-hidden rounded-xl",
        className,
      )}
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 shrink-0"
        style={{
          borderBottom:
            "1px solid var(--border-subtle, rgba(255,255,255,0.03))",
        }}
      >
        <div className="flex items-center gap-2">
          <span style={{ color: accent }}>{icon}</span>
          <span
            className="text-xs font-semibold uppercase tracking-widest"
            style={{
              color: "var(--text-secondary)",
              fontFamily: "var(--font-dm-mono)",
            }}
          >
            {title}
          </span>
        </div>
        {action && (
          <button
            onClick={action.onClick}
            className="text-xs transition-colors hover:opacity-80"
            style={{ color: accent, fontFamily: "var(--font-dm-mono)" }}
          >
            {action.label}
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-auto px-4 py-3">{children}</div>
    </motion.div>
  );
}

// ─── Metric display ────────────────────────────────────────────────────────────
export function Metric({
  label,
  value,
  sub,
  trend,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  trend?: number;
  accent: string;
}) {
  return (
    <div>
      <div
        className="text-2xl font-bold tracking-tight"
        style={{ fontFamily: "var(--font-dm-mono)", color: accent }}
      >
        {value}
      </div>
      <div className="flex items-center gap-2 mt-0.5">
        <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
          {label}
        </span>
        {trend !== undefined && (
          <span
            className="text-xs font-medium"
            style={{
              color:
                trend >= 0 ? "var(--color-finance)" : "var(--color-health)",
            }}
          >
            {trend >= 0 ? "↑" : "↓"} {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      {sub && (
        <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
          {sub}
        </div>
      )}
    </div>
  );
}

// ─── Progress bar ─────────────────────────────────────────────────────────────
export function ProgressBar({
  value,
  max = 100,
  accent,
  className,
}: {
  value: number;
  max?: number;
  accent: string;
  className?: string;
}) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div
      className={cn("h-1.5 rounded-full overflow-hidden", className)}
      style={{ background: "rgba(255,255,255,0.06)" }}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="h-full rounded-full"
        style={{ background: accent }}
      />
    </div>
  );
}

// ─── Sparkline (inline mini-chart) ────────────────────────────────────────────
export function Sparkline({
  data,
  accent,
  height = 36,
}: {
  data: number[];
  accent: string;
  height?: number;
}) {
  if (!data.length) return null;
  const max = Math.max(...data, 1);
  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * 100;
      const y = height - (v / max) * (height * 0.85) - 2;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 100 ${height}`}
      preserveAspectRatio="none"
      className="overflow-visible"
    >
      <defs>
        <linearGradient id={`sg-${accent}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.3" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      {data.length > 1 && (
        <>
          <polyline
            points={`${points.split(" ").join(" ")} 100,${height} 0,${height}`}
            fill={`url(#sg-${accent})`}
          />
          <polyline
            points={points}
            fill="none"
            stroke={accent}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

// ─── Status dot ───────────────────────────────────────────────────────────────
export function StatusDot({ running }: { running: boolean }) {
  return (
    <span
      className="inline-block w-1.5 h-1.5 rounded-full shrink-0 mt-0.5"
      style={{
        background: running ? "var(--color-finance)" : "var(--text-muted)",
        boxShadow: running ? "0 0 6px var(--color-finance)" : "none",
        ...(running
          ? { animation: "pulse-dot 1.5s ease-in-out infinite" }
          : {}),
      }}
    />
  );
}

// ─── Priority chip ────────────────────────────────────────────────────────────
const PRIORITY_COLORS: Record<string, string> = {
  urgent: "#ef4444",
  high: "#f97316",
  medium: "#3b82f6",
  low: "#64748b",
};

export function PriorityChip({ priority }: { priority: string }) {
  return (
    <span
      className="text-[10px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wide shrink-0"
      style={{
        background: `${PRIORITY_COLORS[priority] ?? "#64748b"}22`,
        color: PRIORITY_COLORS[priority] ?? "#64748b",
        fontFamily: "var(--font-dm-mono)",
      }}
    >
      {priority}
    </span>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
export function EmptyState({
  icon,
  message,
}: {
  icon: string;
  message: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-6 gap-2 text-center">
      <span className="text-2xl">{icon}</span>
      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
        {message}
      </span>
    </div>
  );
}
