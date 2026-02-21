"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useEvents,
  useCreateEvent,
  useDeleteEvent,
} from "@/lib/hooks/useModules";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  isSameMonth,
  addMonths,
  subMonths,
  parseISO,
  isToday,
} from "date-fns";
import type { CalendarEvent, EventType } from "@/types/database";

const TYPE_COLORS: Record<string, string> = {
  event: "var(--color-tasks)",
  meeting: "var(--color-calendar)",
  reminder: "var(--color-goals)",
  block: "var(--text-muted)",
};

// ─── Add Event Modal ──────────────────────────────────────────────────────────
function AddEventModal({
  onClose,
  defaultDate,
}: {
  onClose: () => void;
  defaultDate: Date;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<EventType>("event");
  const [date, setDate] = useState(format(defaultDate, "yyyy-MM-dd"));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const [allDay, setAllDay] = useState(false);
  const { mutateAsync, isPending } = useCreateEvent();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Use Luxon to parse date + time in the selected timezone and convert to UTC ISO
    const { DateTime } = require("luxon");
    let startISO, endISO;

    if (allDay) {
      startISO = `${date}T00:00:00Z`;
      endISO = `${date}T23:59:59Z`;
    } else {
      const startDt = DateTime.fromFormat(
        `${date} ${startTime}`,
        "yyyy-MM-dd HH:mm",
        { zone: timezone },
      );
      const endDt = DateTime.fromFormat(
        `${date} ${endTime}`,
        "yyyy-MM-dd HH:mm",
        { zone: timezone },
      );
      startISO = startDt.toUTC().toISO();
      endISO = endDt.toUTC().toISO();
    }

    await mutateAsync({
      title: title.trim(),
      type,
      start_time: startISO,
      end_time: endISO,
      all_day: allDay,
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
            New Event
          </h2>
          <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Event title…"
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
            onFocus={(e) =>
              (e.target.style.borderColor = "var(--color-calendar)")
            }
            onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
          />
          <div className="grid grid-cols-4 gap-1">
            {(["event", "meeting", "reminder", "block"] as EventType[]).map(
              (t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className="py-1.5 rounded-lg text-xs font-medium capitalize"
                  style={{
                    background:
                      type === t ? `${TYPE_COLORS[t]}33` : "var(--bg-surface)",
                    color:
                      type === t ? TYPE_COLORS[t] : "var(--text-secondary)",
                    border: `1px solid ${type === t ? TYPE_COLORS[t] : "var(--border)"}`,
                  }}
                >
                  {t}
                </button>
              ),
            )}
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          />
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="accent-blue-500"
            />
            <span
              className="text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              All day
            </span>
          </label>
          {!allDay && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  className="text-xs mb-1 block"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Start
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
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
                  End
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
              <div className="col-span-2">
                <label
                  className="text-xs mb-1 block"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                >
                  {Intl.supportedValuesOf?.("timeZone").map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  )) || (
                    <>
                      <option value="America/New_York">
                        America/New_York (EST/EDT)
                      </option>
                      <option value="America/Chicago">
                        America/Chicago (CST/CDT)
                      </option>
                      <option value="America/Denver">
                        America/Denver (MST/MDT)
                      </option>
                      <option value="America/Los_Angeles">
                        America/Los_Angeles (PST/PDT)
                      </option>
                      <option value="Europe/London">
                        Europe/London (GMT/BST)
                      </option>
                      <option value="Europe/Paris">
                        Europe/Paris (CET/CEST)
                      </option>
                      <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                      <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                      <option value="Australia/Sydney">
                        Australia/Sydney (AEST/AEDT)
                      </option>
                    </>
                  )}
                </select>
              </div>
            </div>
          )}
          <button
            type="submit"
            disabled={isPending || !title.trim()}
            className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "var(--color-calendar)", color: "#fff" }}
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            Add Event
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Calendar grid ────────────────────────────────────────────────────────────
export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddEvent, setShowAddEvent] = useState(false);

  const from = format(startOfMonth(currentMonth), "yyyy-MM-dd") + "T00:00:00Z";
  const to = format(endOfMonth(currentMonth), "yyyy-MM-dd") + "T23:59:59Z";

  const { data: events = [], isLoading } = useEvents(from, to);
  const { mutate: deleteEvent } = useDeleteEvent();

  const weeks = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    const days = eachDayOfInterval({ start, end });
    const ws: Date[][] = [];
    for (let i = 0; i < days.length; i += 7) ws.push(days.slice(i, i + 7));
    return ws;
  }, [currentMonth]);

  const dayEvents = (day: Date) =>
    events.filter((e) => isSameDay(parseISO(e.start_time), day));
  const selectedEvents = dayEvents(selectedDate);

  return (
    <div className="flex h-full overflow-hidden">
      {/* Calendar grid */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Nav */}
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              style={{ color: "var(--text-secondary)" }}
            >
              <ChevronLeft size={20} />
            </button>
            <h1
              className="text-lg font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              {format(currentMonth, "MMMM yyyy")}
            </h1>
            <button
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              style={{ color: "var(--text-secondary)" }}
            >
              <ChevronRight size={20} />
            </button>
            <button
              onClick={() => {
                setCurrentMonth(new Date());
                setSelectedDate(new Date());
              }}
              className="text-xs px-2 py-1 rounded-lg"
              style={{
                background: "var(--color-calendar)22",
                color: "var(--color-calendar)",
              }}
            >
              Today
            </button>
          </div>
          <button
            onClick={() => setShowAddEvent(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: "var(--color-calendar)", color: "#fff" }}
          >
            <Plus size={15} /> Add Event
          </button>
        </div>

        {/* Days of week */}
        <div className="grid grid-cols-7 px-4 pt-3 pb-2 shrink-0">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div
              key={d}
              className="text-center text-xs font-semibold uppercase tracking-wider"
              style={{
                color: "var(--text-muted)",
                fontFamily: "var(--font-dm-mono)",
              }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-auto px-4 pb-4">
          {weeks.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7 gap-1 mb-1">
              {week.map((day) => {
                const evs = dayEvents(day);
                const isSelected = isSameDay(day, selectedDate);
                const inMonth = isSameMonth(day, currentMonth);
                const today = isToday(day);
                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelectedDate(day)}
                    className="relative text-left rounded-xl p-2 min-h-[72px] transition-all hover:bg-white/3"
                    style={{
                      background: isSelected
                        ? "rgba(130,80,255,0.12)"
                        : "transparent",
                      border: `1px solid ${isSelected ? "var(--color-calendar)" : "transparent"}`,
                      opacity: inMonth ? 1 : 0.35,
                    }}
                  >
                    <div
                      className={`text-sm font-semibold w-6 h-6 flex items-center justify-center rounded-full mb-1 ${today ? "text-white" : ""}`}
                      style={{
                        background: today
                          ? "var(--color-calendar)"
                          : "transparent",
                        color: today
                          ? "#fff"
                          : isSelected
                            ? "var(--color-calendar)"
                            : "var(--text-secondary)",
                      }}
                    >
                      {format(day, "d")}
                    </div>
                    <div className="space-y-0.5">
                      {evs.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="text-[10px] truncate px-1 rounded"
                          style={{
                            background: `${TYPE_COLORS[ev.type] ?? "var(--color-tasks)"}22`,
                            color: TYPE_COLORS[ev.type] ?? "var(--color-tasks)",
                          }}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {evs.length > 2 && (
                        <div
                          className="text-[10px]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          +{evs.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Day detail panel */}
      <div
        className="w-72 shrink-0 flex flex-col border-l overflow-auto"
        style={{
          borderColor: "var(--border)",
          background: "var(--bg-surface)",
        }}
      >
        <div
          className="px-4 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div
            className="text-base font-bold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            {format(selectedDate, "EEEE")}
          </div>
          <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {format(selectedDate, "MMMM d, yyyy")}
          </div>
        </div>
        <div className="flex-1 p-4 space-y-2 overflow-auto">
          {selectedEvents.length === 0 ? (
            <div
              className="text-center py-8 text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              No events —{" "}
              <button
                onClick={() => setShowAddEvent(true)}
                style={{ color: "var(--color-calendar)" }}
              >
                add one
              </button>
            </div>
          ) : (
            selectedEvents.map((ev) => (
              <div
                key={ev.id}
                className="group p-3 rounded-xl"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderLeft: `3px solid ${TYPE_COLORS[ev.type] ?? "var(--color-tasks)"}`,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div
                      className="text-sm font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {ev.title}
                    </div>
                    {!ev.all_day && (
                      <div
                        className="text-[11px] mt-0.5"
                        style={{
                          color: "var(--text-muted)",
                          fontFamily: "var(--font-dm-mono)",
                        }}
                      >
                        {format(parseISO(ev.start_time), "h:mm a")} –{" "}
                        {format(parseISO(ev.end_time), "h:mm a")}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => deleteEvent(ev.id)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showAddEvent && (
        <AddEventModal
          onClose={() => setShowAddEvent(false)}
          defaultDate={selectedDate}
        />
      )}
    </div>
  );
}
