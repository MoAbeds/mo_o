"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  SkipForward,
  Square,
  CheckCircle,
  Clock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { useUIStore } from "@/lib/stores/uiStore";

type SessionType = "work" | "break" | "long_break";

// Time definitions in seconds
const WORK_SEC = 25 * 60;
const BREAK_SEC = 5 * 60;
const LONG_BREAK_SEC = 15 * 60;

const supabase = createClient();

export default function FocusPage() {
  const { setSidebarCollapsed } = useUIStore();
  const [timeLeft, setTimeLeft] = useState(WORK_SEC);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<SessionType>("work");
  const [cycles, setCycles] = useState(0); // 1 pomodoro cycle = 1 work

  // Tracking
  const [taskId, setTaskId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [sessionStart, setSessionStart] = useState<Date | null>(null);

  // Audio Ref
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load Tasks
  useEffect(() => {
    const fetchTasks = async () => {
      const { data } = await supabase
        .from("tasks")
        .select("id, title, status")
        .neq("status", "done")
        .order("position", { ascending: true })
        .limit(10);
      if (data) setTasks(data);
    };
    fetchTasks();

    // Auto-collapse sidebar for focus mode
    setSidebarCollapsed(true);
    return () => setSidebarCollapsed(false);
  }, [setSidebarCollapsed]);

  // Timer Logic
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      handleSessionEnd();
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft]);

  const playSound = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio("/sounds/chime.mp3"); // Simple chime if exists
    }
    audioRef.current
      .play()
      .catch((e) => console.log("Audio disabled by browser", e));
  };

  const handleSessionEnd = async () => {
    setIsActive(false);
    playSound();

    // Log telemetry
    if (sessionStart) {
      const durationMin = Math.round(
        (new Date().getTime() - sessionStart.getTime()) / 60000,
      );
      await supabase.from("focus_sessions").insert({
        task_id: taskId,
        type: mode,
        duration_min: durationMin,
        completed: true,
        started_at: sessionStart.toISOString(),
        ended_at: new Date().toISOString(),
      } as any);
      toast.success(`Completed ${mode} session!`);
    }

    setSessionStart(null);

    // Sequence state machine
    if (mode === "work") {
      const newCycles = cycles + 1;
      setCycles(newCycles);
      if (newCycles % 4 === 0) {
        setMode("long_break");
        setTimeLeft(LONG_BREAK_SEC);
      } else {
        setMode("break");
        setTimeLeft(BREAK_SEC);
      }
    } else {
      setMode("work");
      setTimeLeft(WORK_SEC);
    }
  };

  const toggleTimer = () => {
    if (!isActive && !sessionStart) {
      setSessionStart(new Date());
    }
    setIsActive(!isActive);
  };

  const skipSession = () => {
    handleSessionEnd();
  };

  const resetTimer = () => {
    setIsActive(false);
    setSessionStart(null);
    if (mode === "work") setTimeLeft(WORK_SEC);
    if (mode === "break") setTimeLeft(BREAK_SEC);
    if (mode === "long_break") setTimeLeft(LONG_BREAK_SEC);
  };

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const progress =
    1 -
    timeLeft /
      (mode === "work"
        ? WORK_SEC
        : mode === "break"
          ? BREAK_SEC
          : LONG_BREAK_SEC);

  const cycleDots = Array.from({ length: 4 }).map((_, i) => (
    <span
      key={i}
      className={`text-2xl ${i < cycles % 4 ? "text-red-500" : "text-gray-600 opacity-40"}`}
    >
      🍅
    </span>
  ));

  return (
    <div
      className="min-h-full flex flex-col items-center justify-center p-6 relative"
      style={{ background: "var(--bg-base)" }}
    >
      <div className="absolute top-6 left-6 right-6 flex items-center justify-between">
        <div
          className="text-xl font-bold"
          style={{
            fontFamily: "var(--font-syne)",
            color: "var(--text-primary)",
          }}
        >
          Focus Mode
        </div>
        <div className="flex items-center gap-1">{cycleDots}</div>
      </div>

      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md flex flex-col items-center gap-10"
      >
        {/* State Pill */}
        <div
          className="px-4 py-2 rounded-full font-bold uppercase tracking-widest text-sm"
          style={{
            background:
              mode === "work"
                ? "rgba(239,68,68,0.15)"
                : "rgba(16,185,129,0.15)",
            color: mode === "work" ? "#ef4444" : "#10b981",
            border: `1px solid ${mode === "work" ? "rgba(239,68,68,0.3)" : "rgba(16,185,129,0.3)"}`,
          }}
        >
          {mode === "work"
            ? "Deep Work"
            : mode === "break"
              ? "Short Break"
              : "Long Break"}
        </div>

        {/* Circular Timer Display */}
        <div className="relative w-72 h-72 flex items-center justify-center group">
          <svg className="absolute inset-0 w-full h-full -rotate-90">
            <circle
              cx="144"
              cy="144"
              r="136"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="6"
              fill="transparent"
            />
            <motion.circle
              cx="144"
              cy="144"
              r="136"
              stroke={mode === "work" ? "#ef4444" : "#10b981"}
              strokeWidth="8"
              fill="transparent"
              strokeLinecap="round"
              initial={{ strokeDasharray: 854, strokeDashoffset: 854 }}
              animate={{ strokeDashoffset: 854 - 854 * progress }}
              transition={{ duration: 0.5, ease: "linear" }}
            />
          </svg>
          <div
            className="text-7xl font-light tabular-nums tracking-tighter"
            style={{
              fontFamily: "var(--font-dm-mono)",
              color: "var(--text-primary)",
            }}
          >
            {mins.toString().padStart(2, "0")}:
            {secs.toString().padStart(2, "0")}
          </div>
        </div>

        {/* Task Selection */}
        {mode === "work" && (
          <div className="w-full">
            <select
              value={taskId || ""}
              onChange={(e) => setTaskId(e.target.value || null)}
              className="w-full px-4 py-3 rounded-xl text-center outline-none appearance-none cursor-pointer overflow-hidden text-ellipsis"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            >
              <option value="">🎯 What are you focusing on?</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-6">
          <button
            onClick={resetTimer}
            className="p-4 rounded-full transition-all hover:bg-white/5 active:scale-95 text-gray-400"
          >
            <Square size={24} fill="currentColor" />
          </button>

          <button
            onClick={toggleTimer}
            className="w-20 h-20 rounded-full flex items-center justify-center shadow-2xl transition-all active:scale-95"
            style={{
              background: mode === "work" ? "#ef4444" : "#10b981",
              color: "#fff",
            }}
          >
            {isActive ? (
              <Pause size={32} fill="currentColor" />
            ) : (
              <Play size={32} fill="currentColor" className="ml-2" />
            )}
          </button>

          <button
            onClick={skipSession}
            className="p-4 rounded-full transition-all hover:bg-white/5 active:scale-95 text-gray-400"
          >
            <SkipForward size={24} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
