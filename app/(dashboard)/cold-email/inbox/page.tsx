"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Loader2,
  CheckCircle,
  X,
  Inbox,
  Filter,
  RefreshCw,
} from "lucide-react";
import { useEmailReplies, useMarkReplyRead } from "@/lib/hooks/useColdEmail";
import { formatDateRelative } from "@/lib/utils";
import type { EmailReply, SentimentType } from "@/types/cold-email";

const SENTIMENT_CONFIG: Record<
  string,
  { color: string; emoji: string; label: string }
> = {
  positive: { color: "var(--color-finance)", emoji: "🟢", label: "Positive" },
  meeting_request: {
    color: "var(--color-tasks)",
    emoji: "📅",
    label: "Meeting",
  },
  neutral: { color: "var(--text-secondary)", emoji: "⚪", label: "Neutral" },
  negative: {
    color: "var(--color-health)",
    emoji: "🔴",
    label: "Not interested",
  },
  not_interested: {
    color: "var(--color-health)",
    emoji: "🔴",
    label: "Not interested",
  },
};

// ─── Reply detail panel ───────────────────────────────────────────────────────
function ReplyPanel({
  reply,
  onMarkRead,
}: {
  reply: EmailReply;
  onMarkRead: (id: string) => void;
}) {
  const sentCfg =
    SENTIMENT_CONFIG[reply.sentiment ?? "neutral"] ?? SENTIMENT_CONFIG.neutral;
  const contact = reply.campaign_contact;

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div
        className="px-5 py-4 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-base font-bold"
            style={{
              background: "linear-gradient(135deg,#3b82f622,#8b5cf622)",
              color: "var(--color-ai)",
            }}
          >
            {(
              contact?.first_name?.[0] ??
              reply.from_name?.[0] ??
              "?"
            ).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div
              className="text-sm font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              {contact?.first_name} {contact?.last_name ?? ""}
              {contact?.company && (
                <span
                  className="ml-1 font-normal text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  @ {contact.company}
                </span>
              )}
            </div>
            <div
              className="text-xs mt-0.5"
              style={{ color: "var(--text-muted)" }}
            >
              {reply.from_email}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-sm">{sentCfg.emoji}</span>
            <span className="text-xs" style={{ color: sentCfg.color }}>
              {sentCfg.label}
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 pt-4 pb-2 shrink-0">
        <div
          className="text-sm font-semibold mb-1"
          style={{ color: "var(--text-primary)" }}
        >
          {reply.subject}
        </div>
        <div className="text-xs mb-0" style={{ color: "var(--text-muted)" }}>
          Received {formatDateRelative(reply.received_at)}
          {reply.campaign && (
            <>
              {" "}
              · Campaign:{" "}
              <span style={{ color: "var(--color-automation)" }}>
                {(reply.campaign as any).name}
              </span>
            </>
          )}
        </div>
      </div>

      <div
        className="flex-1 mx-5 mb-4 p-4 rounded-xl overflow-auto"
        style={{
          background: "rgba(255,255,255,0.02)",
          border: "1px solid var(--border)",
        }}
      >
        {reply.body_html ? (
          <div
            className="text-sm leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
            dangerouslySetInnerHTML={{ __html: reply.body_html }}
          />
        ) : (
          <pre
            className="text-sm whitespace-pre-wrap font-sans"
            style={{ color: "var(--text-secondary)" }}
          >
            {reply.body_text}
          </pre>
        )}
      </div>

      <div className="px-5 pb-4 shrink-0 flex gap-2">
        {!reply.is_read && (
          <button
            onClick={() => onMarkRead(reply.id)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium"
            style={{ background: "var(--color-finance)", color: "#fff" }}
          >
            <CheckCircle size={14} /> Mark as Read
          </button>
        )}
        <button
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium"
          style={{
            background: "var(--bg-surface)",
            color: "var(--text-secondary)",
            border: "1px solid var(--border)",
          }}
        >
          <Mail size={14} /> Reply
        </button>
      </div>
    </div>
  );
}

// ─── Reply inbox ──────────────────────────────────────────────────────────────
export default function InboxPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sentimentFilter, setSentimentFilter] = useState<string | null>(null);
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  const { data: replies = [], isLoading, refetch } = useEmailReplies();
  const { mutate: markRead } = useMarkReplyRead();

  const filtered = replies.filter(
    (r) =>
      (!showUnreadOnly || !r.is_read) &&
      (!sentimentFilter || r.sentiment === sentimentFilter),
  );

  const selected = replies.find((r) => r.id === selectedId);
  const unreadCount = replies.filter((r) => !r.is_read).length;

  const SENTIMENTS: Array<{ key: string | null; label: string }> = [
    { key: null, label: "All" },
    { key: "positive", label: "🟢 Positive" },
    { key: "meeting_request", label: "📅 Meeting" },
    { key: "neutral", label: "⚪ Neutral" },
    { key: "negative", label: "🔴 Not Int." },
  ];

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left panel: list */}
      <div
        className="w-80 shrink-0 flex flex-col border-r overflow-hidden"
        style={{ borderColor: "var(--border)" }}
      >
        <div
          className="px-4 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Inbox size={16} style={{ color: "var(--color-automation)" }} />
              <span
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Reply Inbox
              </span>
              {unreadCount > 0 && (
                <span
                  className="text-xs px-1.5 py-0.5 rounded-full font-bold"
                  style={{
                    background: "var(--color-automation)",
                    color: "#fff",
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </div>
            <button
              onClick={() => refetch()}
              style={{ color: "var(--text-muted)" }}
            >
              <RefreshCw size={14} />
            </button>
          </div>
          {/* Filters */}
          <div className="flex items-center gap-2 mb-2">
            <button
              onClick={() => setShowUnreadOnly(!showUnreadOnly)}
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg"
              style={{
                background: showUnreadOnly
                  ? "rgba(249,115,22,0.1)"
                  : "transparent",
                color: showUnreadOnly
                  ? "var(--color-automation)"
                  : "var(--text-secondary)",
                border: `1px solid ${showUnreadOnly ? "var(--color-automation)" : "var(--border)"}`,
              }}
            >
              Unread only
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {SENTIMENTS.map((s) => (
              <button
                key={s.key ?? "all"}
                onClick={() => setSentimentFilter(s.key)}
                className="text-[11px] px-2 py-0.5 rounded-full"
                style={{
                  background:
                    sentimentFilter === s.key
                      ? "var(--color-automation)"
                      : "var(--bg-surface)",
                  color:
                    sentimentFilter === s.key ? "#fff" : "var(--text-muted)",
                  border: "1px solid var(--border)",
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2
                size={18}
                className="animate-spin"
                style={{ color: "var(--text-muted)" }}
              />
            </div>
          ) : filtered.length === 0 ? (
            <div
              className="text-center py-12 text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              No replies yet
            </div>
          ) : (
            filtered.map((r) => {
              const sentCfg =
                SENTIMENT_CONFIG[r.sentiment ?? "neutral"] ??
                SENTIMENT_CONFIG.neutral;
              const contact = r.campaign_contact;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className="w-full text-left px-4 py-3 transition-all hover:bg-white/3"
                  style={{
                    background:
                      selectedId === r.id
                        ? "rgba(249,115,22,0.08)"
                        : "transparent",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-0.5">
                    {!r.is_read && (
                      <div
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: "var(--color-automation)" }}
                      />
                    )}
                    <div
                      className="text-xs font-semibold truncate flex-1"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {contact?.first_name} {contact?.last_name ?? ""}
                      {contact?.company && ` · ${contact.company}`}
                    </div>
                    <span className="text-sm shrink-0">{sentCfg.emoji}</span>
                  </div>
                  <div
                    className="text-xs truncate mb-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {r.subject}
                  </div>
                  <div
                    className="text-[11px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {formatDateRelative(r.received_at)}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right panel: reply detail */}
      <div className="flex-1 min-w-0 overflow-hidden">
        {selected ? (
          <ReplyPanel reply={selected} onMarkRead={(id) => markRead(id)} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <Inbox
              size={40}
              style={{ color: "var(--text-muted)", opacity: 0.3 }}
            />
            <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Select a reply to read
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
