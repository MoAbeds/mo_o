"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Bot,
  User,
  Loader2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Role = "user" | "assistant";

interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: Date;
  streaming?: boolean;
}

interface ChatContext {
  date?: string;
  finance?: {
    mtd_income: number;
    mtd_expenses: number;
    mtd_profit: number;
    pipeline: number;
  };
  open_tasks?: Array<{
    title: string;
    priority: string;
    due: string | null;
    status: string;
  }>;
  active_goals?: Array<{ title: string; category: string; progress: string }>;
  pipeline_deals?: Array<{ title: string; stage: string; value: number }>;
  pending_followups?: Array<{ title: string; due: string }>;
}

// ─── Suggested prompts ────────────────────────────────────────────────────────
const SUGGESTED_PROMPTS = [
  {
    emoji: "📊",
    text: "Analyze my finances this month and suggest improvements",
  },
  {
    emoji: "🎯",
    text: "Review my active goals and tell me what to focus on this week",
  },
  { emoji: "📋", text: "What are my most urgent tasks right now?" },
  { emoji: "💼", text: "Summarize my CRM pipeline and identify opportunities" },
  { emoji: "🧠", text: "Give me a daily briefing of everything important" },
  {
    emoji: "⚡",
    text: "What automations would make my workflow more efficient?",
  },
];

// ─── Markdown-lite renderer ───────────────────────────────────────────────────
function renderContent(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    // Bold
    line = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    // Italic
    line = line.replace(/\*(.+?)\*/g, "<em>$1</em>");
    // Code
    line = line.replace(
      /`(.+?)`/g,
      '<code style="background:rgba(255,255,255,0.08);padding:2px 5px;border-radius:4px;font-family:var(--font-dm-mono);font-size:0.85em">$1</code>',
    );
    // Bullet
    if (line.startsWith("- ") || line.startsWith("• ")) {
      line = `<span style="padding-left:12px;display:block">${line.slice(2)}</span>`;
    }
    // Numbered
    if (/^\d+\. /.test(line)) {
      line = `<span style="padding-left:12px;display:block">${line}</span>`;
    }
    // H3
    if (line.startsWith("### ")) {
      line = `<strong style="font-size:1.05em;color:var(--text-primary)">${line.slice(4)}</strong>`;
    }
    // H2
    if (line.startsWith("## ")) {
      line = `<strong style="font-size:1.1em;color:var(--text-primary)">${line.slice(3)}</strong>`;
    }
    return (
      <p
        key={i}
        dangerouslySetInnerHTML={{ __html: line || "&nbsp;" }}
        style={{ marginBottom: line ? "2px" : "0px" }}
      />
    );
  });
}

// ─── Message bubble ───────────────────────────────────────────────────────────
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}
    >
      {/* Avatar */}
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1"
        style={{
          background: isUser
            ? "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)"
            : "linear-gradient(135deg, #a78bfa22 0%, #3b82f622 100%)",
          border: isUser ? "none" : "1px solid rgba(167,139,250,0.25)",
          color: isUser ? "#fff" : "var(--color-ai)",
        }}
      >
        {isUser ? <User size={15} /> : <Bot size={15} />}
      </div>

      {/* Bubble */}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isUser && "rounded-tr-sm",
          !isUser && "rounded-tl-sm",
        )}
        style={{
          background: isUser
            ? "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)"
            : "var(--bg-elevated, #1a2332)",
          border: isUser ? "none" : "1px solid var(--border)",
          color: isUser ? "#fff" : "var(--text-primary)",
        }}
      >
        {message.streaming && !message.content ? (
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: "var(--color-ai)" }}
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-0.5">{renderContent(message.content)}</div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Context indicator ────────────────────────────────────────────────────────
function ContextBadge({ context }: { context: ChatContext | null }) {
  if (!context) return null;
  const items = [
    context.open_tasks?.length && `${context.open_tasks.length} tasks`,
    context.active_goals?.length && `${context.active_goals.length} goals`,
    context.finance?.mtd_profit != null && "finances",
    context.pipeline_deals?.length && "pipeline",
    context.pending_followups?.length && "follow-ups",
  ].filter(Boolean);

  return (
    <div
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
      style={{
        background: "rgba(167,139,250,0.08)",
        border: "1px solid rgba(167,139,250,0.15)",
        color: "var(--color-ai)",
      }}
    >
      <Sparkles size={11} />
      Context loaded: {items.join(" · ")}
    </div>
  );
}

// ─── Main AI Assistant Page ───────────────────────────────────────────────────
export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [context, setContext] = useState<ChatContext | null>(null);
  const [contextError, setContextError] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Load context on mount
  useEffect(() => {
    fetch("/api/ai/context")
      .then((r) => r.json())
      .then(setContext)
      .catch(() => setContextError(true));
  }, []);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Textarea auto-resize
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 160) + "px";
    }
  }, [input]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isStreaming) return;

      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: text.trim(),
        timestamp: new Date(),
      };
      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "",
        timestamp: new Date(),
        streaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setInput("");
      setIsStreaming(true);

      const history = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      try {
        abortRef.current = new AbortController();
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, context }),
          signal: abortRef.current.signal,
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          const finalText = accumulated;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, content: finalText, streaming: false }
                : m,
            ),
          );
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? {
                    ...m,
                    content:
                      "⚠️ Something went wrong. Please check your ANTHROPIC_API_KEY and try again.",
                    streaming: false,
                  }
                : m,
            ),
          );
        }
      } finally {
        setIsStreaming(false);
      }
    },
    [messages, context, isStreaming],
  );

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  function clearChat() {
    abortRef.current?.abort();
    setMessages([]);
    setIsStreaming(false);
  }

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-4 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{
              background:
                "linear-gradient(135deg, #a78bfa22 0%, #3b82f622 100%)",
              border: "1px solid rgba(167,139,250,0.25)",
              color: "var(--color-ai)",
            }}
          >
            <Bot size={18} />
          </div>
          <div>
            <h1
              className="text-base font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              APEX AI
            </h1>
            <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Powered by Claude · Context-aware
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ContextBadge context={context} />
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs hover:bg-white/5 transition-all"
              style={{
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              <Trash2 size={12} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
        {/* Empty state with suggested prompts */}
        {isEmpty && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full gap-6"
          >
            <div className="text-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{
                  background:
                    "linear-gradient(135deg, #a78bfa22 0%, #3b82f622 100%)",
                  border: "1px solid rgba(167,139,250,0.2)",
                }}
              >
                <Sparkles size={28} style={{ color: "var(--color-ai)" }} />
              </div>
              <h2
                className="text-xl font-bold"
                style={{
                  fontFamily: "var(--font-syne)",
                  color: "var(--text-primary)",
                }}
              >
                Good morning, I&apos;m APEX AI
              </h2>
              <p
                className="text-sm mt-1 max-w-md"
                style={{ color: "var(--text-secondary)" }}
              >
                I have full context of your tasks, finances, goals, deals, and
                more. Ask me anything.
              </p>
              {contextError && (
                <div
                  className="flex items-center gap-2 mt-3 text-xs px-3 py-2 rounded-lg"
                  style={{
                    background: "rgba(239,68,68,0.08)",
                    color: "var(--color-health)",
                    border: "1px solid rgba(239,68,68,0.2)",
                  }}
                >
                  <AlertCircle size={12} />
                  Context unavailable — connect Supabase to enable data-aware
                  responses
                </div>
              )}
            </div>

            {/* Suggestions */}
            <div className="grid grid-cols-2 gap-2 w-full max-w-2xl">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p.text}
                  onClick={() => sendMessage(p.text)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-left transition-all hover:border-opacity-50 active:scale-[0.98]"
                  style={{
                    background: "var(--bg-elevated, #1a2332)",
                    border: "1px solid var(--border)",
                    color: "var(--text-secondary)",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.borderColor =
                      "rgba(167,139,250,0.3)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.borderColor = "var(--border)")
                  }
                >
                  <span className="text-lg shrink-0">{p.emoji}</span>
                  <span className="leading-snug">{p.text}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Messages */}
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div
        className="shrink-0 px-6 py-4"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        <div
          className="flex items-end gap-3 rounded-2xl overflow-hidden px-4 py-3 transition-all"
          style={{
            background: "var(--bg-elevated, #1a2332)",
            border: "1px solid var(--border)",
          }}
          onFocus={() => {}}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask APEX AI anything…  (Enter to send, Shift+Enter for newline)"
            rows={1}
            className="flex-1 bg-transparent text-sm outline-none resize-none leading-relaxed"
            style={{
              color: "var(--text-primary)",
              fontFamily: "var(--font-dm-sans)",
              maxHeight: 160,
            }}
            disabled={isStreaming}
          />

          {isStreaming ? (
            <button
              onClick={() => abortRef.current?.abort()}
              className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all"
              style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444" }}
              title="Stop generation"
            >
              <div className="w-3 h-3 rounded-sm bg-red-500" />
            </button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => sendMessage(input)}
              disabled={!input.trim()}
              className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all disabled:opacity-30"
              style={{
                background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)",
                color: "#fff",
              }}
            >
              <Send size={15} />
            </motion.button>
          )}
        </div>

        <div className="text-center mt-2">
          <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            APEX AI can make mistakes. Verify important information.
          </span>
        </div>
      </div>
    </div>
  );
}
