"use client";

import { useRouter } from "next/navigation";
import { DollarSign } from "lucide-react";
import {
  WidgetCard,
  Metric,
  Sparkline,
  WidgetSkeleton,
  Metric as MetricComp,
} from "./WidgetPrimitives";
import { useFinanceSnapshot } from "@/lib/hooks/useCommandCenter";
import { formatCurrency } from "@/lib/utils";

export function FinanceWidget({ index }: { index: number }) {
  const { data, isLoading } = useFinanceSnapshot();
  const router = useRouter();
  const accent = "var(--color-finance)";

  return (
    <WidgetCard
      title="Finances"
      accent={accent}
      icon={<DollarSign size={14} />}
      index={index}
      action={{ label: "View all →", onClick: () => router.push("/finances") }}
    >
      {isLoading ? (
        <WidgetSkeleton lines={4} />
      ) : (
        <div className="space-y-4">
          {/* Sparkline */}
          <Sparkline
            data={data?.sparkline ?? []}
            accent="#10b981"
            height={36}
          />

          {/* Income vs Spend */}
          <div className="grid grid-cols-2 gap-4">
            <Metric
              label="Income (MTD)"
              value={formatCurrency(data?.totalIncome ?? 0)}
              accent={accent}
            />
            <Metric
              label="Personal Spend"
              value={formatCurrency(data?.personalSpend ?? 0)}
              accent="var(--text-primary)"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Metric
              label="Biz Spend"
              value={formatCurrency(data?.businessSpend ?? 0)}
              accent="var(--text-primary)"
            />
            {data?.nextBill && (
              <div>
                <div
                  className="text-sm font-semibold"
                  style={{
                    fontFamily: "var(--font-dm-mono)",
                    color: "var(--color-goals)",
                  }}
                >
                  {formatCurrency((data.nextBill as any).amount)}
                </div>
                <div
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Due: {(data.nextBill as any).name}
                </div>
              </div>
            )}
          </div>

          {/* Profit indicator */}
          <div
            className="flex items-center justify-between text-xs py-2 px-3 rounded-lg"
            style={{
              background: "rgba(16,185,129,0.08)",
              border: "1px solid rgba(16,185,129,0.12)",
            }}
          >
            <span style={{ color: "var(--text-secondary)" }}>
              Net this month
            </span>
            <span
              style={{
                fontFamily: "var(--font-dm-mono)",
                fontWeight: 600,
                color:
                  (data?.totalIncome ?? 0) -
                    (data?.personalSpend ?? 0) -
                    (data?.businessSpend ?? 0) >=
                  0
                    ? "var(--color-finance)"
                    : "var(--color-health)",
              }}
            >
              {formatCurrency(
                (data?.totalIncome ?? 0) -
                  (data?.personalSpend ?? 0) -
                  (data?.businessSpend ?? 0),
              )}
            </span>
          </div>
        </div>
      )}
    </WidgetCard>
  );
}
