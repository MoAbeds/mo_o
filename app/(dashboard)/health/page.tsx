"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  X,
  Loader2,
  Moon,
  Smile,
  Zap,
  Activity,
  Dumbbell,
} from "lucide-react";
import {
  useHealthLogs,
  useWorkouts,
  useUpsertHealthLog,
  useCreateWorkout,
} from "@/lib/hooks/useModules";

import { format } from "date-fns";
import type { HealthLog, Workout } from "@/types/database";

const formatDate = (dateStr: string, fmt: string) =>
  format(new Date(dateStr + (dateStr.includes("T") ? "" : "T12:00:00")), fmt);

const MOOD_EMOJIS = ["", "😞", "😕", "😐", "🙂", "😄"];
const ENERGY_EMOJIS = ["", "💤", "🥱", "😐", "⚡", "🚀"];
const SLEEP_COLOR = "var(--color-calendar)";
const MOOD_COLOR = "var(--color-goals)";
const ENERGY_COLOR = "var(--color-automation)";
const HEALTH_RED = "var(--color-health)";

// ─── Scale button row ─────────────────────────────────────────────────────────
function ScaleInput({
  value,
  onChange,
  emojis,
  color,
}: {
  value: number;
  onChange: (v: number) => void;
  emojis: string[];
  color: string;
}) {
  return (
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className="flex-1 py-2 rounded-xl text-lg transition-all"
          style={{
            background: value >= n ? `${color}22` : "var(--bg-surface)",
            border: `1px solid ${value >= n ? color : "var(--border)"}`,
          }}
        >
          {emojis[n]}
        </button>
      ))}
    </div>
  );
}

// ─── Log Today Modal ──────────────────────────────────────────────────────────
function LogTodayModal({ onClose }: { onClose: () => void }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const [sleepHours, setSleepHours] = useState("");
  const [mood, setMood] = useState(0);
  const [energy, setEnergy] = useState(0);
  const [stress, setStress] = useState(0);
  const [weight, setWeight] = useState("");
  const [notes, setNotes] = useState("");
  const { mutateAsync, isPending } = useUpsertHealthLog();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await mutateAsync({
      log_date: today,
      sleep_hours: sleepHours ? parseFloat(sleepHours) : undefined,
      mood: mood || undefined,
      energy: energy || undefined,
      stress: stress || undefined,
      weight_kg: weight ? parseFloat(weight) : undefined,
      notes: notes || undefined,
    } as any);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0"
        style={{ background: "rgba(5,8,16,0.7)", backdropFilter: "blur(4px)" }}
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
            Log Health — {format(new Date(), "MMM d")}
          </h2>
          <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-5 max-h-[80vh] overflow-auto"
        >
          <div>
            <label
              className="text-xs mb-1.5 block flex items-center gap-1.5"
              style={{ color: "var(--text-secondary)" }}
            >
              <Moon size={12} /> Sleep Hours
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="24"
              value={sleepHours}
              onChange={(e) => setSleepHours(e.target.value)}
              placeholder="8.0"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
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
              className="text-xs mb-1.5 block flex items-center gap-1.5"
              style={{ color: "var(--text-secondary)" }}
            >
              <Smile size={12} /> Mood
            </label>
            <ScaleInput
              value={mood}
              onChange={setMood}
              emojis={MOOD_EMOJIS}
              color={MOOD_COLOR}
            />
          </div>
          <div>
            <label
              className="text-xs mb-1.5 block flex items-center gap-1.5"
              style={{ color: "var(--text-secondary)" }}
            >
              <Zap size={12} /> Energy
            </label>
            <ScaleInput
              value={energy}
              onChange={setEnergy}
              emojis={ENERGY_EMOJIS}
              color={ENERGY_COLOR}
            />
          </div>
          <div>
            <label
              className="text-xs mb-1.5 block flex items-center gap-1.5"
              style={{ color: "var(--text-secondary)" }}
            >
              <Activity size={12} /> Stress (1 = relaxed, 5 = very stressed)
            </label>
            <ScaleInput
              value={stress}
              onChange={setStress}
              emojis={["", "😌", "🙂", "😐", "😟", "😰"]}
              color={HEALTH_RED}
            />
          </div>
          <div>
            <label
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Weight (kg)
            </label>
            <input
              type="number"
              step="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="75.0"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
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
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="How are you feeling today?"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: HEALTH_RED, color: "#fff" }}
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            Save Log
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Metric history bar chart ──────────────────────────────────────────────
function MiniChart({
  logs,
  field,
  color,
  label,
}: {
  logs: HealthLog[];
  field: keyof HealthLog;
  color: string;
  label: string;
}) {
  const values = logs
    .slice(0, 14)
    .reverse()
    .map((l) => Number(l[field] ?? 0));
  const max = Math.max(...values, 1);
  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      <div
        className="text-xs font-semibold uppercase tracking-wider mb-3"
        style={{ color, fontFamily: "var(--font-dm-mono)" }}
      >
        {label}
      </div>
      <div className="flex items-end gap-1 h-16">
        {values.map((v, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-sm transition-all"
            style={{
              height: `${(v / max) * 100}%`,
              background: v > 0 ? color : "rgba(255,255,255,0.04)",
              minHeight: v > 0 ? 4 : 0,
            }}
          />
        ))}
      </div>
      <div className="flex items-center justify-between mt-2">
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
          14 days
        </span>
        <span
          className="text-xs font-bold"
          style={{ fontFamily: "var(--font-dm-mono)", color }}
        >
          avg{" "}
          {values.length > 0
            ? (
                values.filter(Boolean).reduce((a, b) => a + b, 0) /
                Math.max(values.filter(Boolean).length, 1)
              ).toFixed(1)
            : "—"}
        </span>
      </div>
    </div>
  );
}

// ─── Main Health Page ─────────────────────────────────────────────────────────
export default function HealthPage() {
  const [showLogModal, setShowLogModal] = useState(false);
  const [tab, setTab] = useState<"overview" | "workouts">("overview");

  const { data: logs = [], isLoading } = useHealthLogs(30);
  const { data: workouts = [] } = useWorkouts(30);
  const todayLog = logs.find(
    (l) => l.log_date === format(new Date(), "yyyy-MM-dd"),
  );

  const WORKOUT_ICONS: Record<string, string> = {
    gym: "🏋️",
    run: "🏃",
    walk: "🚶",
    yoga: "🧘",
    sport: "⚽",
    other: "💪",
  };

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
            Health & Body
          </h1>
          <button
            onClick={() => setShowLogModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: HEALTH_RED, color: "#fff" }}
          >
            <Plus size={15} /> {todayLog ? "Update Today" : "Log Today"}
          </button>
        </div>

        {/* Today's status */}
        {todayLog && (
          <div className="flex gap-3 mb-4">
            {[
              {
                icon: <Moon size={14} />,
                label: "Sleep",
                value: `${todayLog.sleep_hours ?? "—"}h`,
                color: SLEEP_COLOR,
              },
              {
                icon: <Smile size={14} />,
                label: "Mood",
                value: MOOD_EMOJIS[todayLog.mood ?? 0] || "—",
                color: MOOD_COLOR,
              },
              {
                icon: <Zap size={14} />,
                label: "Energy",
                value: ENERGY_EMOJIS[todayLog.energy ?? 0] || "—",
                color: ENERGY_COLOR,
              },
              {
                icon: <Activity size={14} />,
                label: "Stress",
                value: todayLog.stress ? `${todayLog.stress}/5` : "—",
                color: HEALTH_RED,
              },
              ...(todayLog.weight_kg
                ? [
                    {
                      icon: <span className="text-sm">⚖️</span>,
                      label: "Weight",
                      value: `${todayLog.weight_kg}kg`,
                      color: "var(--text-secondary)",
                    },
                  ]
                : []),
            ].map((s) => (
              <div
                key={s.label}
                className="flex-1 rounded-xl px-3 py-2.5 text-center"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <div
                  className="flex items-center justify-center gap-1 mb-1"
                  style={{ color: s.color }}
                >
                  {s.icon}
                </div>
                <div className="text-base font-bold">{s.value}</div>
                <div
                  className="text-[10px]"
                  style={{
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-dm-mono)",
                  }}
                >
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-1">
          {(["overview", "workouts"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all"
              style={{
                background: tab === t ? HEALTH_RED : "transparent",
                color: tab === t ? "#fff" : "var(--text-secondary)",
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {tab === "overview" && (
          <>
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Loader2
                  size={24}
                  className="animate-spin"
                  style={{ color: "var(--text-muted)" }}
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 max-w-4xl">
                <MiniChart
                  logs={logs}
                  field="sleep_hours"
                  color={SLEEP_COLOR}
                  label="Sleep hrs"
                />
                <MiniChart
                  logs={logs}
                  field="mood"
                  color={MOOD_COLOR}
                  label="Mood score"
                />
                <MiniChart
                  logs={logs}
                  field="energy"
                  color={ENERGY_COLOR}
                  label="Energy"
                />
                <MiniChart
                  logs={logs}
                  field="stress"
                  color={HEALTH_RED}
                  label="Stress"
                />
              </div>
            )}
            {/* Log history */}
            <div className="max-w-2xl space-y-1">
              {logs.slice(0, 7).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center gap-3 px-4 py-2.5 rounded-xl"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <span
                    className="text-xs shrink-0"
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      color: "var(--text-muted)",
                    }}
                  >
                    {formatDate(log.log_date, "MMM d")}
                  </span>
                  <div className="flex items-center gap-3 flex-1">
                    {log.sleep_hours && (
                      <span className="text-xs" style={{ color: SLEEP_COLOR }}>
                        <Moon size={11} className="inline mr-0.5" />
                        {log.sleep_hours}h
                      </span>
                    )}
                    {log.mood && (
                      <span className="text-sm">{MOOD_EMOJIS[log.mood]}</span>
                    )}
                    {log.energy && (
                      <span className="text-sm">
                        {ENERGY_EMOJIS[log.energy]}
                      </span>
                    )}
                    {log.weight_kg && (
                      <span
                        className="text-xs"
                        style={{
                          color: "var(--text-secondary)",
                          fontFamily: "var(--font-dm-mono)",
                        }}
                      >
                        {log.weight_kg}kg
                      </span>
                    )}
                  </div>
                  {log.notes && (
                    <span
                      className="text-xs truncate max-w-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {log.notes}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {tab === "workouts" && (
          <div className="space-y-2 max-w-2xl">
            {workouts.length === 0 ? (
              <div
                className="text-center py-16 text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                No workouts logged yet
              </div>
            ) : (
              workouts.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center gap-3 p-3 rounded-xl"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <span className="text-xl">
                    {WORKOUT_ICONS[w.type] ?? "💪"}
                  </span>
                  <div className="flex-1">
                    <div
                      className="text-sm font-medium capitalize"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {w.type}
                    </div>
                    <div
                      className="text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {w.duration_minutes} min · Intensity {w.intensity}/5
                    </div>
                  </div>
                  <span
                    className="text-xs"
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      color: "var(--text-muted)",
                    }}
                  >
                    {formatDate(w.log_date, "MMM d")}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {showLogModal && <LogTodayModal onClose={() => setShowLogModal(false)} />}
    </div>
  );
}
