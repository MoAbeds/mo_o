"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Target,
  Zap,
} from "lucide-react";
import { useBusinessKPIs } from "@/lib/hooks/useCommandCenter";
import { useExpenses, useIncome } from "@/lib/hooks/useFinances";
import { useGoals } from "@/lib/hooks/useModules";
import { useContacts } from "@/lib/hooks/useCRM";
import {
  formatCurrency,
  formatPercent,
  formatCompactCurrency,
} from "@/lib/utils";
import { format, subMonths, addDays, startOfMonth, endOfMonth } from "date-fns";

// ─── KPI tile ─────────────────────────────────────────────────────────────────
function KPITile({
  icon,
  label,
  value,
  sub,
  trend,
  color,
  index,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  trend?: number;
  color: string;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      className="rounded-xl p-5"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: `${color}22`, color }}
        >
          {icon}
        </div>
        {trend !== undefined && (
          <div
            className="flex items-center gap-1 text-xs font-semibold"
            style={{
              color:
                trend >= 0 ? "var(--color-finance)" : "var(--color-health)",
            }}
          >
            {trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            {Math.abs(trend).toFixed(1)}%
          </div>
        )}
      </div>
      <div
        className="text-2xl font-bold"
        style={{ fontFamily: "var(--font-dm-mono)", color }}
      >
        {value}
      </div>
      <div
        className="text-xs mt-0.5"
        style={{ color: "var(--text-secondary)" }}
      >
        {label}
      </div>
      {sub && (
        <div
          className="text-[11px] mt-0.5"
          style={{ color: "var(--text-muted)" }}
        >
          {sub}
        </div>
      )}
    </motion.div>
  );
}

// ─── Mini bar chart ───────────────────────────────────────────────────────────
function BarChart({
  data,
  color,
  label,
}: {
  data: { label: string; value: number }[];
  color: string;
  label: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div
      className="rounded-xl p-5"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      <div
        className="text-xs font-semibold uppercase tracking-wider mb-4"
        style={{ color, fontFamily: "var(--font-dm-mono)" }}
      >
        {label}
      </div>
      <div className="flex items-end gap-2 h-24">
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${(d.value / max) * 100}%` }}
              transition={{ delay: 0.2 + i * 0.05, duration: 0.6 }}
              className="w-full rounded-t-sm min-h-[2px]"
              style={{
                background: d.value > 0 ? color : "rgba(255,255,255,0.04)",
              }}
            />
            <span
              className="text-[9px]"
              style={{
                color: "var(--text-muted)",
                fontFamily: "var(--font-dm-mono)",
              }}
            >
              {d.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Business Intel Page ─────────────────────────────────────────────────
export default function BusinessIntelPage() {
  const { data: kpis, isLoading } = useBusinessKPIs();
  const { data: expenses = [] } = useExpenses();
  const { data: income = [] } = useIncome();
  const { data: goals = [] } = useGoals("active");
  const { data: contacts = [] } = useContacts();

  // 6-month revenue trend
  const monthlyRevenue = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const m = subMonths(new Date(), 5 - i);
      const from = format(startOfMonth(m), "yyyy-MM-dd");
      const to = format(endOfMonth(m), "yyyy-MM-dd");
      // We already have current month income; estimate others from expenses ratio
      return {
        label: format(m, "MMM"),
        value: i === 5 ? (kpis?.revenue ?? 0) : 0, // Real data only for current month (placeholder for others)
      };
    });
  }, [kpis]);

  // Expense breakdown by category (current month)
  const categoryData = useMemo(() => {
    const biz = expenses.filter((e) => e.mode === "business");
    const map: Record<string, number> = {};
    biz.forEach((e) => {
      map[e.category] = (map[e.category] ?? 0) + Number(e.amount);
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label: label.split(" ")[0], value }));
  }, [expenses]);

  const activeClients = contacts.filter((c) => c.status === "client").length;
  const activeGoalsCount = goals.length;
  const avgGoalProgress =
    goals.length > 0
      ? Math.round(
          goals.reduce((s, g) => s + g.progress_percent, 0) / goals.length,
        )
      : 0;

  const kpiTiles = [
    {
      icon: <DollarSign size={18} />,
      label: "Revenue MTD",
      value: formatCompactCurrency(kpis?.revenue ?? 0),
      trend: kpis?.revenueTrend,
      color: "var(--color-finance)",
      sub: "vs last month",
    },
    {
      icon: <TrendingDown size={18} />,
      label: "Expenses MTD",
      value: formatCompactCurrency(kpis?.expenses ?? 0),
      color: "var(--color-health)",
      sub: `${formatPercent(kpis?.margin ?? 0)} margin`,
    },
    {
      icon: <DollarSign size={18} />,
      label: "Net Profit",
      value: formatCompactCurrency(kpis?.profit ?? 0),
      color:
        (kpis?.profit ?? 0) >= 0
          ? "var(--color-finance)"
          : "var(--color-health)",
      sub: "Income − Expenses",
    },
    {
      icon: <Zap size={18} />,
      label: "Pipeline",
      value: formatCompactCurrency(kpis?.pipeline ?? 0),
      color: "var(--color-crm)",
      sub: "Open deals",
    },
    {
      icon: <Users size={18} />,
      label: "Active Clients",
      value: String(activeClients),
      color: "var(--color-tasks)",
      sub: `${contacts.length} total contacts`,
    },
    {
      icon: <Target size={18} />,
      label: "Goals Progress",
      value: `${avgGoalProgress}%`,
      color: "var(--color-goals)",
      sub: `${activeGoalsCount} active goals`,
    },
  ];

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div
        className="px-6 pt-6 pb-3 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <h1
          className="text-xl font-bold"
          style={{
            fontFamily: "var(--font-syne)",
            color: "var(--text-primary)",
          }}
        >
          Business Intelligence
        </h1>
        <p
          className="text-sm mt-0.5"
          style={{ color: "var(--text-secondary)" }}
        >
          {format(new Date(), "MMMM yyyy")} — real-time snapshot
        </p>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {/* KPI grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {kpiTiles.map((tile, i) => (
            <KPITile key={tile.label} {...tile} index={i} />
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-4xl">
          <BarChart
            data={monthlyRevenue}
            color="var(--color-finance)"
            label="Revenue Trend (6 months)"
          />
          {categoryData.length > 0 && (
            <BarChart
              data={categoryData}
              color="var(--color-tasks)"
              label="Business Expenses by Category"
            />
          )}

          {/* Goal progress breakdown */}
          <div
            className="lg:col-span-2 rounded-xl p-5"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
            }}
          >
            <div
              className="text-xs font-semibold uppercase tracking-wider mb-4"
              style={{
                color: "var(--color-goals)",
                fontFamily: "var(--font-dm-mono)",
              }}
            >
              Goal Progress
            </div>
            {goals.length === 0 ? (
              <div
                className="text-sm text-center py-4"
                style={{ color: "var(--text-muted)" }}
              >
                No active goals
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {goals.map((goal, i) => (
                  <div key={goal.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span
                        className="truncate"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {goal.title}
                      </span>
                      <span
                        style={{
                          fontFamily: "var(--font-dm-mono)",
                          color: goal.color ?? "var(--color-goals)",
                        }}
                      >
                        {goal.progress_percent}%
                      </span>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ background: "rgba(255,255,255,0.06)" }}
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${goal.progress_percent}%` }}
                        transition={{ delay: 0.5 + i * 0.1, duration: 0.8 }}
                        className="h-full rounded-full"
                        style={{
                          background: goal.color ?? "var(--color-goals)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
