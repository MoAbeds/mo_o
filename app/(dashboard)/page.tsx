"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { Plus, X, Bot, Target } from "lucide-react";
import { useRouter } from "next/navigation";
import { useUIStore } from "@/lib/stores/uiStore";

// Widgets
import { FinanceWidget } from "@/components/dashboard/FinanceWidget";
import { TasksWidget } from "@/components/dashboard/TasksWidget";
import { GoalsWidget } from "@/components/dashboard/GoalsWidget";
import { ScheduleWidget } from "@/components/dashboard/ScheduleWidget";
import { CRMWidget } from "@/components/dashboard/CRMWidget";
import { HabitsWidget } from "@/components/dashboard/HabitsWidget";
import { HealthWidget } from "@/components/dashboard/HealthWidget";
import { NotesWidget } from "@/components/dashboard/NotesWidget";
import { KPIBar } from "@/components/dashboard/KPIBar";
import { createClient } from "@/lib/supabase/client";

// ─── Focus Stats Pill ────────────────────────────────────────────────────────
function FocusStatsPill() {
  const [stats, setStats] = useState({ sessions: 0, minutes: 0 });

  useEffect(() => {
    const supabase = createClient();
    const fetchStats = async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data } = await supabase
        .from("focus_sessions")
        .select("duration_min")
        .eq("type", "work")
        .eq("completed", true)
        .gte("started_at", today.toISOString());

      if (data) {
        const typedData = data as any[];
        setStats({
          sessions: typedData.length,
          minutes: typedData.reduce((acc, curr) => acc + curr.duration_min, 0),
        });
      }
    };
    fetchStats();
  }, []);

  if (stats.sessions === 0) return null;

  return (
    <div
      className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all"
      style={{
        background: "rgba(239,68,68,0.1)",
        border: "1px solid rgba(239,68,68,0.2)",
        color: "#ef4444",
      }}
      title="Focus Today"
    >
      🍅 {stats.sessions} sessions ({stats.minutes}m)
    </div>
  );
}

// ─── North Star Metric Pill ──────────────────────────────────────────────────
function NorthStarMetric() {
  const [ns, setNs] = useState<{
    title: string;
    current: number;
    target: number;
  } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const fetchNS = async () => {
      // Find highest-confidence Key Result to act as local North Star MVP
      const { data } = await supabase
        .from("key_results")
        .select("*")
        .order("confidence", { ascending: false })
        .limit(1);

      if (data && data.length > 0) {
        const kr = data[0] as any;
        setNs({
          title: kr.title,
          current: kr.current_value || 0,
          target: kr.target_value || 100,
        });
      }
    };
    fetchNS();
  }, []);

  if (!ns) return null;

  const progress =
    Math.min(100, Math.round((ns.current / ns.target) * 100)) || 0;

  return (
    <div
      className="hidden md:flex items-center gap-3 px-3 py-2 rounded-xl transition-all"
      style={{
        background: "rgba(139,92,246,0.1)",
        border: "1px solid rgba(139,92,246,0.2)",
        color: "#a78bfa",
      }}
      title="North Star Metric"
    >
      <Target size={14} />
      <span className="text-sm font-bold truncate max-w-[150px]">
        {ns.title}
      </span>
      <div className="w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-current rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>
      <span className="text-xs font-semibold tabular-nums">{progress}%</span>
    </div>
  );
}

// ─── Quick Add Tray ───────────────────────────────────────────────────────────
const QUICK_ADD_ITEMS = [
  { label: "Task", emoji: "✅", href: "/tasks?new=1" },
  { label: "Expense", emoji: "💰", href: "/finances?new=expense" },
  { label: "Note", emoji: "📝", href: "/notes?new=1" },
  { label: "Event", emoji: "📅", href: "/calendar?new=1" },
  { label: "Contact", emoji: "🤝", href: "/crm/contacts?new=1" },
  { label: "Goal", emoji: "🎯", href: "/goals?new=1" },
];

function QuickAddTray({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="fixed bottom-6 right-6 z-[51] rounded-2xl overflow-hidden"
            style={{
              background: "var(--bg-elevated, #1a2332)",
              border: "1px solid var(--border-active)",
              boxShadow: "var(--shadow-lg)",
              width: 240,
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-3"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <span
                className="text-xs font-semibold uppercase tracking-widest"
                style={{
                  color: "var(--text-secondary)",
                  fontFamily: "var(--font-dm-mono)",
                }}
              >
                Quick Add
              </span>
              <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
                <X size={14} />
              </button>
            </div>
            <div className="p-2">
              {QUICK_ADD_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    onClose();
                    router.push(item.href);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-white/5"
                  style={{ color: "var(--text-primary)" }}
                >
                  <span className="text-base">{item.emoji}</span>
                  {item.label}
                </button>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function CommandCenterPage() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const router = useRouter();

  const { language } = useUIStore();
  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12
      ? language === "ar"
        ? "صباح الخير"
        : "Good morning"
      : hour < 17
        ? language === "ar"
          ? "مساء الخير"
          : "Good afternoon"
        : language === "ar"
          ? "مساء الخير"
          : "Good evening";

  const dayLabel = format(now, "EEEE, MMMM d");

  // Compute native Hijri date display
  const hijriFormatter = new Intl.DateTimeFormat(
    language === "ar" ? "ar-SA" : "en-US",
    {
      calendar: "islamic-umalqura",
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );
  const hijriLabel = hijriFormatter.format(now);

  return (
    <div className="flex flex-col h-full min-h-0 overflow-auto">
      {/* ── KPI Bar ── */}
      <div className="px-6 pt-5 pb-0 shrink-0">
        <KPIBar />
      </div>

      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 pt-5 pb-2 shrink-0"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1
              className="text-2xl font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              {greeting} 👋
            </h1>
            <p
              className="text-sm mt-0.5"
              style={{ color: "var(--text-secondary)" }}
            >
              {dayLabel} <span className="opacity-50 mx-1">•</span> {hijriLabel}{" "}
              <span className="opacity-50 mx-1">•</span>{" "}
              {language === "ar"
                ? "موجزك اليومي"
                : "Here's your daily briefing"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <NorthStarMetric />
            <FocusStatsPill />
            <button
              onClick={() => router.push("/ai-assistant")}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all hover:opacity-80"
              style={{
                background:
                  "linear-gradient(135deg, #a78bfa22 0%, #3b82f622 100%)",
                border: "1px solid rgba(167,139,250,0.2)",
                color: "var(--color-ai)",
              }}
            >
              <Bot size={15} />
              Ask AI
            </button>
          </div>
        </div>
      </motion.div>

      {/* ── Bento Grid ── */}
      <div
        className="flex-1 px-6 pb-6 pt-4 min-h-0"
        style={{
          display: "grid",
          gap: "16px",
          gridTemplateColumns: "repeat(12, 1fr)",
          gridTemplateRows: "auto auto auto",
          alignContent: "start",
        }}
      >
        {/* Row 1 — 4 equal columns */}
        <div style={{ gridColumn: "span 3" }}>
          <FinanceWidget index={0} />
        </div>
        <div style={{ gridColumn: "span 3" }}>
          <TasksWidget index={1} />
        </div>
        <div style={{ gridColumn: "span 3" }}>
          <GoalsWidget index={2} />
        </div>
        <div style={{ gridColumn: "span 3" }}>
          <ScheduleWidget index={3} />
        </div>

        {/* Row 2 — CRM wide + Habits + Health */}
        <div style={{ gridColumn: "span 4" }}>
          <CRMWidget index={4} />
        </div>
        <div style={{ gridColumn: "span 4" }}>
          <HabitsWidget index={5} />
        </div>
        <div style={{ gridColumn: "span 4" }}>
          <HealthWidget index={6} />
        </div>

        {/* Row 3 — Notes wide */}
        <div style={{ gridColumn: "span 12" }}>
          <NotesWidget index={7} />
        </div>
      </div>

      {/* ── Floating Quick Add ── */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setQuickAddOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full flex items-center justify-center shadow-xl"
        style={{
          background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)",
          color: "#fff",
          boxShadow: "0 8px 32px rgba(59,130,246,0.4)",
        }}
        aria-label="Quick add"
      >
        <Plus size={22} />
      </motion.button>

      <QuickAddTray
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </div>
  );
}
