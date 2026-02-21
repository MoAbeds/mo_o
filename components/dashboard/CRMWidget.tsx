"use client";

import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import {
  WidgetCard,
  WidgetSkeleton,
  EmptyState,
  Metric,
} from "./WidgetPrimitives";
import { useCRMSnapshot } from "@/lib/hooks/useCommandCenter";
import { formatCurrency, formatDateRelative } from "@/lib/utils";

export function CRMWidget({ index }: { index: number }) {
  const { data, isLoading } = useCRMSnapshot();
  const router = useRouter();
  const accent = "var(--color-crm)";

  return (
    <WidgetCard
      title="CRM Pipeline"
      accent={accent}
      icon={<Users size={14} />}
      index={index}
      action={{ label: "CRM →", onClick: () => router.push("/crm") }}
    >
      {isLoading ? (
        <WidgetSkeleton lines={5} />
      ) : (
        <div className="space-y-4">
          {/* Summary metrics */}
          <div className="grid grid-cols-2 gap-3">
            <Metric
              label="Pipeline value"
              value={formatCurrency(data?.pipelineValue ?? 0)}
              sub={`${data?.openDeals ?? 0} open deals`}
              accent={accent}
            />
            <Metric
              label="Won this month"
              value={formatCurrency(data?.wonThisMonth ?? 0)}
              accent="var(--color-finance)"
            />
          </div>

          {/* Hot follow-ups */}
          {(data?.hotLeads?.length ?? 0) > 0 ? (
            <div>
              <div
                className="text-[10px] font-semibold uppercase tracking-wider mb-2"
                style={{
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-dm-mono)",
                }}
              >
                Hot follow-ups
              </div>
              <ul className="space-y-2">
                {data!.hotLeads.slice(0, 3).map((fu: any) => (
                  <li
                    key={fu.id}
                    className="flex items-center gap-2 text-sm cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() =>
                      router.push(`/crm/contacts/${(fu as any).contact_id}`)
                    }
                  >
                    <div
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: accent }}
                    />
                    <div className="flex-1 min-w-0">
                      <span
                        className="truncate"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {(fu as any).contact?.first_name ?? "Contact"}
                        {(fu as any).contact?.company && (
                          <span style={{ color: "var(--text-secondary)" }}>
                            {" "}
                            · {(fu as any).contact.company}
                          </span>
                        )}
                      </span>
                      <div
                        className="text-[11px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {fu.title}
                      </div>
                    </div>
                    <span
                      className="text-[11px] shrink-0"
                      style={{
                        color:
                          new Date(fu.due_date) < new Date()
                            ? "var(--color-health)"
                            : "var(--text-muted)",
                        fontFamily: "var(--font-dm-mono)",
                      }}
                    >
                      {formatDateRelative(fu.due_date)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EmptyState icon="🤝" message="No follow-ups due today" />
          )}
        </div>
      )}
    </WidgetCard>
  );
}
