"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Mail,
  Loader2,
  Edit3,
  Trash2,
  Sparkles,
  Eye,
  Copy,
  Tag,
} from "lucide-react";
import {
  useEmailTemplates,
  useCreateTemplate,
  useUpdateTemplate,
  useDeleteTemplate,
} from "@/lib/hooks/useColdEmail";
import { formatDateRelative } from "@/lib/utils";
import type {
  EmailTemplate,
  TemplateCategory,
  TemplateTone,
} from "@/types/cold-email";

const CATEGORY_COLORS: Record<string, string> = {
  outbound: "var(--color-automation)",
  follow_up: "var(--color-goals)",
  nurture: "var(--color-crm)",
};

const TONES: TemplateTone[] = ["professional", "casual", "bold", "friendly"];
const CATEGORIES: TemplateCategory[] = ["outbound", "follow_up", "nurture"];

const DEFAULT_TEMPLATES = [
  {
    name: "The Problem-Solution",
    subject: "quick question about {{company}}",
    body_html: `<p>Hi {{first_name}},</p><p>I noticed that {{company}} is {{pain_point}}.</p><p>We help companies like yours {{solution}} — typically within 30 days.</p><p>Worth a 15-min call this week?</p><p>{{sender_name}}</p>`,
    category: "outbound" as TemplateCategory,
    tone: "professional" as TemplateTone,
    tags: ["problem-solution", "short"],
    variables: [
      "first_name",
      "company",
      "pain_point",
      "solution",
      "sender_name",
    ],
  },
  {
    name: "The Icebreaker",
    subject: "{{icebreaker_hook}}",
    body_html: `<p>Hi {{first_name}},</p><p>{{icebreaker}}</p><p>That's why I reached out — we've been helping [similar companies] with {{value_prop}}.</p><p>Open to a quick chat?</p><p>{{sender_name}}</p>`,
    category: "outbound" as TemplateCategory,
    tone: "casual" as TemplateTone,
    tags: ["icebreaker", "personalized"],
    variables: [
      "first_name",
      "icebreaker",
      "icebreaker_hook",
      "value_prop",
      "sender_name",
    ],
  },
  {
    name: "Follow-up #1",
    subject: "Re: {{original_subject}}",
    body_html: `<p>Hi {{first_name}},</p><p>Just circling back on my previous note in case it got buried.</p><p>Still think there could be a fit — happy to share a quick case study if helpful.</p><p>{{sender_name}}</p>`,
    category: "follow_up" as TemplateCategory,
    tone: "professional" as TemplateTone,
    tags: ["follow-up", "short"],
    variables: ["first_name", "original_subject", "sender_name"],
  },
];

// ─── Template Editor Modal ────────────────────────────────────────────────────
function TemplateModal({
  template,
  onClose,
}: {
  template?: EmailTemplate | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(template?.name ?? "");
  const [subject, setSubject] = useState(template?.subject ?? "");
  const [body, setBody] = useState(template?.body_html ?? "");
  const [category, setCategory] = useState<TemplateCategory>(
    template?.category ?? "outbound",
  );
  const [tone, setTone] = useState<TemplateTone>(
    template?.tone ?? "professional",
  );
  const [tags, setTags] = useState(template?.tags?.join(", ") ?? "");
  const [generating, setGenerating] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const { mutateAsync: create, isPending: creating } = useCreateTemplate();
  const { mutateAsync: update, isPending: updating } = useUpdateTemplate();

  const saving = creating || updating;

  // Detect variables in body
  const detectedVars = [
    ...new Set(
      [...subject.matchAll(/{{(\w+)}}/g), ...body.matchAll(/{{(\w+)}}/g)].map(
        (m) => m[1],
      ),
    ),
  ];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: Partial<EmailTemplate> = {
      name: name.trim(),
      subject: subject.trim(),
      body_html: body,
      category,
      tone,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      variables: detectedVars,
    };
    if (template?.id) await update({ id: template.id, ...payload });
    else await create(payload);
    onClose();
  }

  async function handleAIGenerate() {
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `Write a ${tone} cold email template for ${category} with subject and HTML body. Include personalization variables like {{first_name}}, {{company}}, {{pain_point}}, {{icebreaker}}. Return JSON with keys: subject, body_html`,
            },
          ],
        }),
      });
      const raw = await res.text();
      const match = raw.match(/\{[\s\S]*"subject"[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        if (parsed.subject) setSubject(parsed.subject);
        if (parsed.body_html) setBody(parsed.body_html);
      }
    } finally {
      setGenerating(false);
    }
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
        className="relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden"
        style={{
          background: "var(--bg-elevated, #1a2332)",
          border: "1px solid var(--border-active)",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <h2
            className="font-semibold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            {template ? "Edit Template" : "New Template"}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPreviewMode(!previewMode)}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg"
              style={{
                background: previewMode
                  ? "var(--color-automation)"
                  : "var(--bg-surface)",
                color: previewMode ? "#fff" : "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              <Eye size={12} /> Preview
            </button>
            <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
              <X size={18} />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="flex-1 overflow-auto p-5 space-y-4"
        >
          {!previewMode ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    className="text-xs mb-1 block"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Template name *
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="The Icebreaker"
                    className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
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
                    Tags (comma separated)
                  </label>
                  <input
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="personalized, short"
                    className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                    style={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              </div>

              {/* Category + Tone */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    className="text-xs mb-1.5 block"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Category
                  </label>
                  <div className="flex gap-1">
                    {CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        className="flex-1 py-1.5 text-xs rounded-lg capitalize"
                        style={{
                          background:
                            category === c
                              ? `${CATEGORY_COLORS[c]}22`
                              : "var(--bg-surface)",
                          color:
                            category === c
                              ? CATEGORY_COLORS[c]
                              : "var(--text-secondary)",
                          border: `1px solid ${category === c ? CATEGORY_COLORS[c] : "var(--border)"}`,
                        }}
                      >
                        {c.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    className="text-xs mb-1.5 block"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Tone
                  </label>
                  <div className="flex gap-1">
                    {TONES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTone(t)}
                        className="flex-1 py-1.5 text-xs rounded-lg capitalize"
                        style={{
                          background:
                            tone === t
                              ? "rgba(167,139,250,0.12)"
                              : "var(--bg-surface)",
                          color:
                            tone === t
                              ? "var(--color-ai)"
                              : "var(--text-secondary)",
                          border: `1px solid ${tone === t ? "var(--color-ai)" : "var(--border)"}`,
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Subject */}
              <div>
                <label
                  className="text-xs mb-1 block"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Subject Line *
                </label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  placeholder="quick question about {{company}}"
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none font-mono"
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                    fontFamily: "var(--font-dm-mono)",
                  }}
                />
              </div>

              {/* Body */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Email Body (HTML)
                  </label>
                  <button
                    type="button"
                    onClick={handleAIGenerate}
                    disabled={generating}
                    className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg"
                    style={{
                      background: "rgba(167,139,250,0.1)",
                      color: "var(--color-ai)",
                      border: "1px solid rgba(167,139,250,0.2)",
                    }}
                  >
                    {generating ? (
                      <Loader2 size={11} className="animate-spin" />
                    ) : (
                      <Sparkles size={11} />
                    )}
                    Generate with AI
                  </button>
                </div>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={10}
                  required
                  className="w-full px-4 py-3 rounded-xl text-xs outline-none resize-none font-mono"
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                    fontFamily: "var(--font-dm-mono)",
                  }}
                />
              </div>

              {/* Detected variables */}
              {detectedVars.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className="text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Variables:
                  </span>
                  {detectedVars.map((v) => (
                    <span
                      key={v}
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: "rgba(249,115,22,0.12)",
                        color: "var(--color-automation)",
                        fontFamily: "var(--font-dm-mono)",
                      }}
                    >
                      {`{{${v}}}`}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div
              className="rounded-xl p-5"
              style={{ background: "#fff", minHeight: 300 }}
            >
              <div
                className="text-sm font-semibold mb-3"
                style={{ color: "#1a1a1a" }}
              >
                Subject: {subject || "—"}
              </div>
              <div
                className="text-sm"
                style={{ color: "#333" }}
                dangerouslySetInnerHTML={{
                  __html: body || "<p>No body content</p>",
                }}
              />
            </div>
          )}
        </form>

        <div
          className="px-5 py-4 shrink-0 flex gap-2"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm"
            style={{
              background: "var(--bg-surface)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border)",
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            form=""
            onClick={handleSave}
            disabled={saving || !name.trim() || !subject.trim()}
            className="flex-1 py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "var(--color-automation)", color: "#fff" }}
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {template ? "Save Changes" : "Create Template"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Templates Page ───────────────────────────────────────────────────────────
export default function TemplatesPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [editTemplate, setEditTemplate] = useState<EmailTemplate | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>();

  const { data: templates = [], isLoading } = useEmailTemplates(categoryFilter);
  const { mutate: deleteTemplate } = useDeleteTemplate();
  const { mutateAsync: create } = useCreateTemplate();

  async function seedDefaults() {
    for (const t of DEFAULT_TEMPLATES) {
      await create(t as any);
    }
  }

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div
        className="px-6 pt-6 pb-4 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <h1
            className="text-xl font-bold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            Email Templates
          </h1>
          <div className="flex items-center gap-2">
            {templates.length === 0 && (
              <button
                onClick={seedDefaults}
                className="text-xs px-3 py-1.5 rounded-lg"
                style={{
                  background: "rgba(167,139,250,0.1)",
                  color: "var(--color-ai)",
                  border: "1px solid rgba(167,139,250,0.2)",
                }}
              >
                ✨ Load starter templates
              </button>
            )}
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
              style={{ background: "var(--color-automation)", color: "#fff" }}
            >
              <Plus size={14} /> New Template
            </button>
          </div>
        </div>
        <div className="flex gap-1">
          {[undefined, "outbound", "follow_up", "nurture"].map((c, i) => (
            <button
              key={i}
              onClick={() => setCategoryFilter(c)}
              className="px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all"
              style={{
                background:
                  categoryFilter === c
                    ? "var(--color-automation)"
                    : "transparent",
                color: categoryFilter === c ? "#fff" : "var(--text-secondary)",
              }}
            >
              {c ? c.replace("_", " ") : "All"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2
              size={24}
              className="animate-spin"
              style={{ color: "var(--text-muted)" }}
            />
          </div>
        ) : templates.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-4xl mb-3">📧</div>
            <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
              No templates yet
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {templates.map((t) => {
              const catColor =
                CATEGORY_COLORS[t.category] ?? "var(--text-muted)";
              return (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded-xl p-4 group cursor-pointer"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                  }}
                  onClick={() => setEditTemplate(t)}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div
                        className="text-sm font-semibold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {t.name}
                      </div>
                      <div
                        className="text-xs mt-0.5 font-mono truncate"
                        style={{
                          color: "var(--text-muted)",
                          fontFamily: "var(--font-dm-mono)",
                        }}
                      >
                        {t.subject}
                      </div>
                    </div>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full capitalize shrink-0"
                      style={{ background: `${catColor}18`, color: catColor }}
                    >
                      {t.category.replace("_", " ")}
                    </span>
                  </div>
                  <div
                    className="text-xs line-clamp-2 mb-3"
                    style={{ color: "var(--text-secondary)" }}
                    dangerouslySetInnerHTML={{
                      __html:
                        t.body_html.replace(/<[^>]+>/g, " ").slice(0, 120) +
                        "…",
                    }}
                  />

                  {/* Stats and metadata */}
                  <div className="flex items-center justify-between">
                    <div
                      className="flex items-center gap-2 text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {t.open_rate != null && (
                        <span>↗ {t.open_rate}% open</span>
                      )}
                      {t.reply_rate != null && (
                        <span>💬 {t.reply_rate}% reply</span>
                      )}
                      {t.is_ai_generated && (
                        <span className="text-purple-400">✨ AI</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteTemplate(t.id);
                        }}
                        style={{ color: "var(--color-health)" }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {(showCreate || editTemplate) && (
        <TemplateModal
          template={editTemplate}
          onClose={() => {
            setShowCreate(false);
            setEditTemplate(null);
          }}
        />
      )}
    </div>
  );
}
