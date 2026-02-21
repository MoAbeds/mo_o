"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { useBusinessKPIs } from "@/lib/hooks/useCommandCenter";
import {
  formatCurrency,
  formatCompactCurrency,
  formatPercent,
} from "@/lib/utils";

function KPIStat({
  label,
  value,
  sub,
  trend,
  accent,
  index,
}: {
  label: string;
  value: string;
  sub?: string;
  trend?: number;
  accent: string;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.04, duration: 0.3 }}
      className="flex flex-col gap-0.5 px-4 py-2 border-l first:border-l-0"
      style={{ borderColor: "var(--border)" }}
    >
      <span
        className="text-[11px]"
        style={{
          color: "var(--text-muted)",
          fontFamily: "var(--font-dm-mono)",
        }}
      >
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        <span
          className="text-lg font-bold leading-none"
          style={{ fontFamily: "var(--font-dm-mono)", color: accent }}
        >
          {value}
        </span>
        {trend !== undefined && (
          <span
            className="flex items-center text-[11px] font-medium"
            style={{
              color:
                trend >= 0 ? "var(--color-finance)" : "var(--color-health)",
            }}
          >
            {trend >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      {sub && (
        <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
          {sub}
        </span>
      )}
    </motion.div>
  );
}

export function KPIBar() {
  const { data, isLoading } = useBusinessKPIs();

  const stats = [
    {
      label: "Revenue MTD",
      value: formatCompactCurrency(data?.revenue ?? 0),
      trend: data?.revenueTrend,
      accent: "var(--color-finance)",
    },
    {
      label: "Expenses",
      value: formatCompactCurrency(data?.expenses ?? 0),
      sub: formatPercent(data?.margin ?? 0) + " margin",
      accent: "var(--text-primary)",
    },
    {
      label: "Net Profit",
      value: formatCompactCurrency(data?.profit ?? 0),
      accent:
        (data?.profit ?? 0) >= 0
          ? "var(--color-finance)"
          : "var(--color-health)",
    },
    {
      label: "Pipeline",
      value: formatCompactCurrency(data?.pipeline ?? 0),
      accent: "var(--color-crm)",
    },
    {
      label: "Clients",
      value: String(data?.activeClients ?? "—"),
      sub: "active",
      accent: "var(--color-tasks)",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.6 }}
      className="flex items-stretch rounded-xl overflow-hidden"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      {isLoading ? (
        <div
          className="flex-1 h-16 animate-pulse"
          style={{ background: "rgba(255,255,255,0.03)" }}
        />
      ) : (
        stats.map((stat, i) => <KPIStat key={stat.label} {...stat} index={i} />)
      )}
    </motion.div>
  );
}
