"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Loader2,
  Mail,
  Play,
  Pause,
  BarChart3,
  Users,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  useCampaigns,
  useCreateCampaign,
  useUpdateCampaign,
  useDeleteCampaign,
} from "@/lib/hooks/useColdEmail";
import { formatDateRelative, formatPercent } from "@/lib/utils";
import { useRouter } from "next/navigation";
import type { Campaign, CampaignStatus } from "@/types/cold-email";

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  draft: { color: "var(--text-muted)", label: "Draft" },
  active: { color: "var(--color-finance)", label: "Active" },
  paused: { color: "var(--color-goals)", label: "Paused" },
  completed: { color: "var(--color-crm)", label: "Done" },
  archived: { color: "var(--text-muted)", label: "Archived" },
};

function safeRate(n: number, d: number) {
  return d > 0 ? (n / d) * 100 : 0;
}

// ─── Create Campaign Modal ────────────────────────────────────────────────────
function CreateCampaignModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dailyLimit, setDailyLimit] = useState("50");
  const { mutateAsync, isPending } = useCreateCampaign();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const camp = await mutateAsync({
      name: name.trim(),
      description: description.trim() || null,
      daily_limit: parseInt(dailyLimit),
      status: "draft",
    });
    onCreated(camp.id);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0"
        style={{ background: "rgba(5,8,16,0.75)", backdropFilter: "blur(4px)" }}
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          background: "var(--bg-elevated, #1a2332)",
          border: "1px solid var(--border-active)",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <h2
            className="font-semibold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            New Campaign
          </h2>
          <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleCreate} className="p-5 space-y-4">
          <div>
            <label
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Campaign name *
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Q1 SaaS Outreach"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
              onFocus={(e) =>
                (e.target.style.borderColor = "var(--color-automation)")
              }
              onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
            />
          </div>
          <div>
            <label
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="A brief description..."
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            />
          </div>
          <div>
            <label
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Daily send limit
            </label>
            <input
              type="number"
              min="1"
              max="500"
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
                fontFamily: "var(--font-dm-mono)",
              }}
            />
          </div>
          <button
            type="submit"
            disabled={isPending || !name.trim()}
            className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "var(--color-automation)", color: "#fff" }}
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            <Mail size={14} /> Create Campaign
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Campaign Card ────────────────────────────────────────────────────────────
function CampaignCard({
  campaign,
  onClick,
}: {
  campaign: Campaign;
  onClick: () => void;
}) {
  const { mutate: updateCampaign } = useUpdateCampaign();
  const { mutate: deleteCampaign } = useDeleteCampaign();
  const cfg = STATUS_CONFIG[campaign.status] ?? STATUS_CONFIG.draft;

  const openRate = safeRate(campaign.total_opened, campaign.total_sent);
  const replyRate = safeRate(campaign.total_replied, campaign.total_sent);
  const clickRate = safeRate(campaign.total_clicked, campaign.total_sent);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onClick}
      className="rounded-xl p-5 cursor-pointer transition-all hover:border-opacity-50 group"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.borderColor = "var(--color-automation)")
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.borderColor = "var(--border)")
      }
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <div
            className="text-sm font-semibold truncate"
            style={{ color: "var(--text-primary)" }}
          >
            {campaign.name}
          </div>
          {campaign.description && (
            <div
              className="text-xs mt-0.5 truncate"
              style={{ color: "var(--text-secondary)" }}
            >
              {campaign.description}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: cfg.color }}
          />
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: cfg.color, fontFamily: "var(--font-dm-mono)" }}
          >
            {cfg.label}
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {[
          {
            label: "Contacts",
            value: campaign.total_contacts,
            color: "var(--text-secondary)",
          },
          {
            label: "Sent",
            value: campaign.total_sent,
            color: "var(--color-crm)",
          },
          {
            label: "Opened",
            value: `${openRate.toFixed(0)}%`,
            color: "var(--color-goals)",
          },
          {
            label: "Replied",
            value: `${replyRate.toFixed(0)}%`,
            color: "var(--color-finance)",
          },
        ].map((s) => (
          <div key={s.label} className="text-center">
            <div
              className="text-base font-bold"
              style={{ fontFamily: "var(--font-dm-mono)", color: s.color }}
            >
              {s.value}
            </div>
            <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Actions row */}
      <div
        className="flex items-center justify-between pt-3"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
          {formatDateRelative(campaign.updated_at)}
        </span>
        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {campaign.status === "active" && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateCampaign({ id: campaign.id, status: "paused" });
              }}
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg hover:bg-white/5"
              style={{ color: "var(--color-goals)" }}
            >
              <Pause size={12} /> Pause
            </button>
          )}
          {campaign.status === "paused" && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateCampaign({ id: campaign.id, status: "active" });
              }}
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg hover:bg-white/5"
              style={{ color: "var(--color-finance)" }}
            >
              <Play size={12} /> Resume
            </button>
          )}
          {campaign.status === "draft" && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateCampaign({ id: campaign.id, status: "active" });
              }}
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg hover:bg-white/5"
              style={{ color: "var(--color-finance)" }}
            >
              <Play size={12} /> Launch
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Campaign Dashboard ──────────────────────────────────────────────────
export default function ColdEmailPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    CampaignStatus | undefined
  >();
  const router = useRouter();

  const { data: campaigns = [], isLoading } = useCampaigns(statusFilter);

  // Aggregate stats
  const totalSent = campaigns.reduce((s, c) => s + c.total_sent, 0);
  const totalOpened = campaigns.reduce((s, c) => s + c.total_opened, 0);
  const totalReplied = campaigns.reduce((s, c) => s + c.total_replied, 0);
  const avgOpenRate = safeRate(totalOpened, totalSent);
  const avgReplyRate = safeRate(totalReplied, totalSent);

  const STATUSES: Array<{ value: CampaignStatus | undefined; label: string }> =
    [
      { value: undefined, label: "All" },
      { value: "active", label: "Active" },
      { value: "draft", label: "Draft" },
      { value: "paused", label: "Paused" },
      { value: "completed", label: "Done" },
    ];

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div
        className="px-6 pt-6 pb-4 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1
              className="text-xl font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              Cold Email
            </h1>
            <p
              className="text-sm mt-0.5"
              style={{ color: "var(--text-secondary)" }}
            >
              AI-personalized outreach with voice &amp; video
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push("/cold-email/templates")}
              className="px-3 py-1.5 rounded-lg text-sm"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              Templates
            </button>
            <button
              onClick={() => router.push("/cold-email/inbox")}
              className="px-3 py-1.5 rounded-lg text-sm"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              Inbox
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
              style={{ background: "var(--color-automation)", color: "#fff" }}
            >
              <Plus size={14} /> New Campaign
            </button>
          </div>
        </div>

        {/* KPI strip */}
        {campaigns.length > 0 && (
          <div className="grid grid-cols-5 gap-3 mb-4">
            {[
              {
                icon: <Mail size={14} />,
                label: "Campaigns",
                value: campaigns.length,
                color: "var(--color-automation)",
              },
              {
                icon: <Users size={14} />,
                label: "Total Contacts",
                value: campaigns
                  .reduce((s, c) => s + c.total_contacts, 0)
                  .toLocaleString(),
                color: "var(--color-crm)",
              },
              {
                icon: <TrendingUp size={14} />,
                label: "Emails Sent",
                value: totalSent.toLocaleString(),
                color: "var(--color-tasks)",
              },
              {
                icon: <BarChart3 size={14} />,
                label: "Avg Open Rate",
                value: `${avgOpenRate.toFixed(1)}%`,
                color: "var(--color-goals)",
              },
              {
                icon: <Zap size={14} />,
                label: "Avg Reply Rate",
                value: `${avgReplyRate.toFixed(1)}%`,
                color: "var(--color-finance)",
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl px-3 py-2.5 flex items-center gap-2"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <div style={{ color: kpi.color }}>{kpi.icon}</div>
                <div>
                  <div
                    className="text-sm font-bold"
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      color: kpi.color,
                    }}
                  >
                    {kpi.value}
                  </div>
                  <div
                    className="text-[10px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {kpi.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Status filter */}
        <div className="flex gap-1">
          {STATUSES.map((s) => (
            <button
              key={s.label}
              onClick={() => setStatusFilter(s.value)}
              className="px-3 py-1 rounded-lg text-xs font-medium transition-all"
              style={{
                background:
                  statusFilter === s.value
                    ? "var(--color-automation)"
                    : "transparent",
                color:
                  statusFilter === s.value ? "#fff" : "var(--text-secondary)",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Campaign grid */}
      <div className="flex-1 overflow-auto p-6">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2
              size={24}
              className="animate-spin"
              style={{ color: "var(--text-muted)" }}
            />
          </div>
        ) : campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="text-5xl">✉️</div>
            <div className="text-center">
              <div
                className="text-lg font-semibold"
                style={{
                  fontFamily: "var(--font-syne)",
                  color: "var(--text-primary)",
                }}
              >
                No campaigns yet
              </div>
              <div
                className="text-sm mt-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Create your first AI-powered cold email campaign
              </div>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
              style={{ background: "var(--color-automation)", color: "#fff" }}
            >
              <Plus size={15} /> Create Campaign
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {campaigns.map((c) => (
              <CampaignCard
                key={c.id}
                campaign={c}
                onClick={() => router.push(`/cold-email/${c.id}`)}
              />
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateCampaignModal
          onClose={() => setShowCreate(false)}
          onCreated={(id) => router.push(`/cold-email/${id}`)}
        />
      )}
    </div>
  );
}
