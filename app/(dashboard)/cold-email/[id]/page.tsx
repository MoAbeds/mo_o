"use client";

import { useState, use } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Users,
  Mail,
  Sparkles,
  Settings,
  Mic,
  Video,
  Play,
  Trash2,
} from "lucide-react";
import {
  useCampaign,
  useCampaignSequences,
  useCampaignContacts,
  useUpdateCampaign,
  useUpsertSequenceStep,
  useEnrolContacts,
} from "@/lib/hooks/useColdEmail";
import { useRouter } from "next/navigation";
import { formatDateRelative } from "@/lib/utils";
import type { CampaignContact } from "@/types/cold-email";
import { CRMContactPicker } from "@/components/cold-email/CRMContactPicker";
import { useContacts } from "@/lib/hooks/useCRM";

const CONTACT_STATUS_COLORS: Record<string, string> = {
  pending: "var(--text-muted)",
  active: "var(--color-tasks)",
  completed: "var(--color-finance)",
  unsubscribed: "var(--color-health)",
  bounced: "var(--color-health)",
};

// ─── Sequence Step Card ───────────────────────────────────────────────────────
function SequenceStepCard({
  step,
  index,
  isLast,
  onClick,
}: {
  step: {
    id: string;
    step_number: number;
    subject: string;
    delay_days: number;
    delay_hours: number;
    condition: string;
  };
  index: number;
  isLast: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex items-stretch gap-0">
      <div className="flex flex-col items-center">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold"
          style={{
            background: "rgba(249,115,22,0.15)",
            color: "var(--color-automation)",
            border: "1px solid rgba(249,115,22,0.3)",
          }}
        >
          {step.step_number}
        </div>
        {!isLast && (
          <div
            className="w-px flex-1 mt-1"
            style={{ background: "var(--border)" }}
          />
        )}
      </div>
      <div className="flex-1 ml-3 mb-3">
        <div
          onClick={onClick}
          className="p-3 rounded-xl cursor-pointer transition-all hover:border-opacity-50 group"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div
                className="text-xs font-semibold truncate"
                style={{ color: "var(--text-primary)" }}
              >
                {step.subject}
              </div>
              <div
                className="text-[11px] mt-0.5"
                style={{ color: "var(--text-muted)" }}
              >
                {step.delay_days > 0 ? `+${step.delay_days}d ` : ""}
                {step.delay_hours > 0 ? `+${step.delay_hours}h ` : ""}
                {step.step_number === 1 ? "Immediately" : "after previous"}
                {" · "}
                <span className="capitalize">
                  {step.condition.replace("_", " ")}
                </span>
              </div>
            </div>
            <Mail size={14} style={{ color: "var(--color-automation)" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── AI Personalize Panel ─────────────────────────────────────────────────────
function AIPersonalizePanel({ contact }: { contact: CampaignContact }) {
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<{
    subject: string;
    body: string;
    icebreaker: string;
  } | null>(null);

  async function personalize() {
    setGenerating(true);
    try {
      const res = await fetch("/api/email/personalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact,
          template: {
            subject: "{{icebreaker_hook}}",
            body_html:
              "<p>Hi {{first_name}},</p><p>{{icebreaker}}</p><p>{{value_prop}}</p>",
          },
          senderName: "Ben",
          companyName: "APEX OS",
        }),
      });
      const data = await res.json();
      setResult(data);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div
      className="p-3 rounded-xl"
      style={{
        background: "rgba(167,139,250,0.06)",
        border: "1px solid rgba(167,139,250,0.15)",
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <span
          className="text-xs font-semibold"
          style={{ color: "var(--color-ai)" }}
        >
          AI Personalization
        </span>
        <button
          onClick={personalize}
          disabled={generating}
          className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg"
          style={{
            background: "rgba(167,139,250,0.15)",
            color: "var(--color-ai)",
          }}
        >
          {generating ? (
            <Loader2 size={11} className="animate-spin" />
          ) : (
            <Sparkles size={11} />
          )}
          {generating ? "Generating…" : "Personalize"}
        </button>
      </div>
      {result && (
        <div className="space-y-1.5 mt-2">
          <div
            className="text-[11px]"
            style={{ color: "var(--text-secondary)" }}
          >
            <span style={{ color: "var(--text-muted)" }}>Subject: </span>
            {result.subject}
          </div>
          <div
            className="text-[11px] leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            <span style={{ color: "var(--text-muted)" }}>Icebreaker: </span>
            {result.icebreaker}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Campaign Builder Page ────────────────────────────────────────────────────
export default function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [tab, setTab] = useState<"sequence" | "contacts" | "settings">(
    "sequence",
  );
  const [selectedContact, setSelectedContact] =
    useState<CampaignContact | null>(null);

  const { data: campaign, isLoading: campaignLoading } = useCampaign(id);
  const { data: sequences = [] } = useCampaignSequences(id);
  const { data: contacts = [] } = useCampaignContacts(id);
  const { mutate: updateCampaign } = useUpdateCampaign();
  const { mutateAsync: upsertStep } = useUpsertSequenceStep();
  const enrolContacts = useEnrolContacts();
  const { data: allCRMContacts } = useContacts("");
  const [showPicker, setShowPicker] = useState(false);

  if (campaignLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2
          size={24}
          className="animate-spin"
          style={{ color: "var(--text-muted)" }}
        />
      </div>
    );
  }
  if (!campaign) {
    return (
      <div className="p-6 text-sm" style={{ color: "var(--text-secondary)" }}>
        Campaign not found
      </div>
    );
  }

  const statusColor =
    campaign.status === "active"
      ? "var(--color-finance)"
      : campaign.status === "paused"
        ? "var(--color-goals)"
        : "var(--text-muted)";

  async function addSequenceStep() {
    const nextStep = sequences.length + 1;
    await upsertStep({
      campaign_id: id,
      step_number: nextStep,
      subject:
        nextStep === 1
          ? "quick question about {{company}}"
          : `Re: quick question about {{company}}`,
      body_html:
        nextStep === 1
          ? `<p>Hi {{first_name}},</p><p>{{icebreaker}}</p><p>{{value_prop}}</p><p>Worth a chat?</p>`
          : `<p>Hi {{first_name}},</p><p>Just following up on my previous note.</p><p>{{sender_name}}</p>`,
      delay_days: nextStep === 1 ? 0 : 3,
      delay_hours: 0,
      condition: nextStep === 1 ? "always" : "not_replied",
    });
  }

  return (
    <>
      <div className="flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/cold-email")}
              style={{ color: "var(--text-secondary)" }}
            >
              <ChevronLeft size={20} />
            </button>
            <div>
              <h1
                className="text-base font-bold"
                style={{
                  fontFamily: "var(--font-syne)",
                  color: "var(--text-primary)",
                }}
              >
                {campaign.name}
              </h1>
              <div className="flex items-center gap-2 text-xs mt-0.5">
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: statusColor }}
                />
                <span className="capitalize" style={{ color: statusColor }}>
                  {campaign.status}
                </span>
                <span style={{ color: "var(--text-muted)" }}>·</span>
                <span style={{ color: "var(--text-muted)" }}>
                  {campaign.total_contacts} contacts · {campaign.total_sent}{" "}
                  sent
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {campaign.status === "draft" && (
              <button
                onClick={() =>
                  updateCampaign({ id: campaign.id, status: "active" })
                }
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold"
                style={{ background: "var(--color-finance)", color: "#fff" }}
              >
                <Play size={14} /> Launch Campaign
              </button>
            )}
            {campaign.status === "active" && (
              <button
                onClick={() =>
                  updateCampaign({ id: campaign.id, status: "paused" })
                }
                className="px-4 py-2 rounded-xl text-sm font-medium"
                style={{
                  background: "var(--bg-surface)",
                  color: "var(--color-goals)",
                  border: "1px solid var(--border)",
                }}
              >
                Pause
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div
          className="flex gap-1 px-6 py-2 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          {(["sequence", "contacts", "settings"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all"
              style={{
                background:
                  tab === t ? "var(--color-automation)" : "transparent",
                color: tab === t ? "#fff" : "var(--text-secondary)",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {/* ─ Sequence tab ─ */}
          {tab === "sequence" && (
            <div className="p-6 max-w-xl">
              <div className="flex items-center justify-between mb-4">
                <div
                  className="text-sm font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Email Sequence ({sequences.length} steps)
                </div>
                <button
                  onClick={addSequenceStep}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
                  style={{
                    background: "rgba(249,115,22,0.1)",
                    color: "var(--color-automation)",
                    border: "1px solid rgba(249,115,22,0.2)",
                  }}
                >
                  <Plus size={12} /> Add Step
                </button>
              </div>
              {sequences.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-3xl mb-2">📨</div>
                  <div
                    className="text-sm mb-3"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    No email steps yet
                  </div>
                  <button
                    onClick={addSequenceStep}
                    className="px-4 py-2 rounded-xl text-sm font-medium"
                    style={{
                      background: "var(--color-automation)",
                      color: "#fff",
                    }}
                  >
                    Add First Email
                  </button>
                </div>
              ) : (
                <div>
                  {sequences.map((step, i) => (
                    <SequenceStepCard
                      key={step.id}
                      step={step}
                      index={i}
                      isLast={i === sequences.length - 1}
                      onClick={() => { }}
                    />
                  ))}
                  <button
                    onClick={addSequenceStep}
                    className="flex items-center gap-2 text-sm px-4 py-2 rounded-xl mt-2 w-full justify-center"
                    style={{
                      background: "rgba(249,115,22,0.06)",
                      color: "var(--color-automation)",
                      border: "1px dashed rgba(249,115,22,0.3)",
                    }}
                  >
                    <Plus size={14} /> Add Follow-up Step
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ─ Contacts tab ─ */}
          {tab === "contacts" && (
            <div className="flex h-full overflow-hidden">
              <div className="flex-1 p-6 overflow-auto">
                <div className="flex items-center justify-between mb-4">
                  <div
                    className="text-sm font-semibold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {contacts.length} contacts enrolled
                  </div>
                  <button
                    onClick={() => setShowPicker(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
                    style={{
                      background: "var(--bg-surface)",
                      color: "var(--text-secondary)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <Plus size={12} /> Add Contacts
                  </button>
                </div>
                <div className="space-y-1.5">
                  {contacts.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="text-3xl mb-2">👥</div>
                      <div
                        className="text-sm"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        No contacts enrolled
                      </div>
                    </div>
                  ) : (
                    contacts.map((c) => (
                      <div
                        key={c.id}
                        onClick={() =>
                          setSelectedContact(
                            selectedContact?.id === c.id ? null : c,
                          )
                        }
                        className="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all"
                        style={{
                          background:
                            selectedContact?.id === c.id
                              ? "rgba(249,115,22,0.06)"
                              : "var(--bg-card)",
                          border: `1px solid ${selectedContact?.id === c.id ? "var(--color-automation)" : "var(--border)"}`,
                        }}
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                          style={{
                            background: "rgba(249,115,22,0.1)",
                            color: "var(--color-automation)",
                          }}
                        >
                          {(c.first_name?.[0] ?? c.email[0]).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div
                            className="text-sm font-medium truncate"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {c.first_name} {c.last_name ?? ""}
                          </div>
                          <div
                            className="text-xs"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {c.company ? `${c.company} · ` : ""}
                            {c.email}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full capitalize"
                            style={{
                              background: `${CONTACT_STATUS_COLORS[c.status] ?? "var(--text-muted)"}15`,
                              color:
                                CONTACT_STATUS_COLORS[c.status] ??
                                "var(--text-muted)",
                            }}
                          >
                            {c.status}
                          </span>
                          <span
                            className="text-[11px]"
                            style={{
                              fontFamily: "var(--font-dm-mono)",
                              color: "var(--text-muted)",
                            }}
                          >
                            Step {c.current_step}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Contact detail sidebar */}
              {selectedContact && (
                <div
                  className="w-72 shrink-0 border-l p-4 overflow-auto"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div
                    className="text-sm font-semibold mb-1"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {selectedContact.first_name} {selectedContact.last_name}
                  </div>
                  {selectedContact.company && (
                    <div
                      className="text-xs mb-3"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {selectedContact.company}
                    </div>
                  )}
                  <AIPersonalizePanel contact={selectedContact} />
                  <div className="mt-3 flex gap-2">
                    <button
                      className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg flex-1 justify-center"
                      style={{
                        background: "rgba(249,115,22,0.1)",
                        color: "var(--color-automation)",
                        border: "1px solid rgba(249,115,22,0.2)",
                      }}
                    >
                      <Mic size={12} /> Voice
                    </button>
                    <button
                      className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg flex-1 justify-center"
                      style={{
                        background: "rgba(249,115,22,0.1)",
                        color: "var(--color-automation)",
                        border: "1px solid rgba(249,115,22,0.2)",
                      }}
                    >
                      <Video size={12} /> Video
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─ Settings tab ─ */}
          {tab === "settings" && (
            <div className="p-6 max-w-lg space-y-4">
              <div
                className="p-4 rounded-xl"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <div
                  className="text-xs font-semibold uppercase tracking-wider mb-4"
                  style={{
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-dm-mono)",
                  }}
                >
                  Send Schedule
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      className="text-xs mb-1 block"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Daily send limit
                    </label>
                    <input
                      type="number"
                      defaultValue={campaign.daily_limit}
                      className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                      style={{
                        background: "var(--bg-surface)",
                        border: "1px solid var(--border)",
                        color: "var(--text-primary)",
                        fontFamily: "var(--font-dm-mono)",
                      }}
                    />
                  </div>
                  <div>
                    <label
                      className="text-xs mb-1 block"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Timezone
                    </label>
                    <input
                      defaultValue={campaign.timezone}
                      className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                      style={{
                        background: "var(--bg-surface)",
                        border: "1px solid var(--border)",
                        color: "var(--text-primary)",
                      }}
                    />
                  </div>
                </div>
              </div>
              <div
                className="p-4 rounded-xl"
                style={{
                  background: "rgba(239,68,68,0.06)",
                  border: "1px solid rgba(239,68,68,0.2)",
                }}
              >
                <div
                  className="text-sm font-semibold mb-1"
                  style={{ color: "var(--color-health)" }}
                >
                  Danger Zone
                </div>
                <div
                  className="text-xs mb-3"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Delete this campaign and all its data.
                </div>
                <button
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg"
                  style={{ background: "var(--color-health)", color: "#fff" }}
                >
                  <Trash2 size={12} /> Delete Campaign
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showPicker && (
        <CRMContactPicker
          onClose={() => setShowPicker(false)}
          existingContactIds={contacts.map((c) => c.contact_id || "")}
          onSelect={(ids) => {
            const selectedCRMContacts =
              allCRMContacts?.filter((c) => ids.includes(c.id)) || [];
            enrolContacts.mutate({
              campaignId: id,
              contacts: selectedCRMContacts,
            });
          }}
        />
      )}
    </>
  );
}
