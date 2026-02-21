"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Inbox,
  FolderKanban,
  X,
  Loader2,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
} from "lucide-react";
import {
  useProjects,
  useTasks,
  useInboxTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useCreateProject,
} from "@/lib/hooks/useTasks";
import { cn, formatDateRelative } from "@/lib/utils";
import { VoiceMicButton } from "@/components/voice/VoiceMicButton";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { toast } from "sonner";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { Capacitor } from "@capacitor/core";
import type { Task, Project, TaskStatus, TaskPriority } from "@/types/database";

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_COLUMNS: { key: TaskStatus; label: string; color: string }[] = [
  { key: "todo", label: "To Do", color: "var(--text-secondary)" },
  { key: "in_progress", label: "In Progress", color: "var(--color-tasks)" },
  { key: "in_review", label: "In Review", color: "var(--color-goals)" },
  { key: "done", label: "Done", color: "var(--color-finance)" },
];

const PRIORITY_STYLES: Record<TaskPriority, { bg: string; text: string }> = {
  urgent: { bg: "rgba(239,68,68,0.12)", text: "#ef4444" },
  high: { bg: "rgba(249,115,22,0.12)", text: "#f97316" },
  medium: { bg: "rgba(59,130,246,0.12)", text: "#3b82f6" },
  low: { bg: "rgba(100,116,139,0.12)", text: "#64748b" },
};

// ─── Task card ────────────────────────────────────────────────────────────────
function TaskCard({
  task,
  onUpdate,
  onDelete,
}: {
  task: Task;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onDelete: (id: string) => void;
}) {
  const p =
    PRIORITY_STYLES[task.priority as TaskPriority] ?? PRIORITY_STYLES.medium;
  const isDone = task.status === "done";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={(e, info) => {
        const threshold = 100;
        if (info.offset.x > threshold) {
          onUpdate(task.id, { status: "done" });
        } else if (info.offset.x < -threshold) {
          onDelete(task.id);
        }
      }}
      className="group relative rounded-xl p-3 cursor-pointer transition-all hover:border-opacity-30 touch-pan-y"
      style={{
        background: "var(--bg-elevated, #1a2332)",
        border: "1px solid var(--border)",
      }}
    >
      <div className="flex items-start gap-2">
        <button
          onClick={() =>
            onUpdate(task.id, { status: isDone ? "todo" : "done" })
          }
          className="mt-0.5 shrink-0 transition-colors"
          style={{
            color: isDone ? "var(--color-finance)" : "var(--text-muted)",
          }}
        >
          {isDone ? <CheckCircle2 size={16} /> : <Circle size={16} />}
        </button>

        <div className="flex-1 min-w-0">
          <div
            className="text-sm font-medium leading-snug"
            style={{
              color: isDone ? "var(--text-muted)" : "var(--text-primary)",
              textDecoration: isDone ? "line-through" : "none",
            }}
          >
            {task.title}
          </div>

          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span
              className="text-[10px] px-1.5 py-px rounded-md font-semibold uppercase"
              style={{
                background: p.bg,
                color: p.text,
                fontFamily: "var(--font-dm-mono)",
              }}
            >
              {task.priority}
            </span>
            {task.due_date && (
              <span
                className="flex items-center gap-1 text-[11px]"
                style={{
                  color:
                    new Date(task.due_date) < new Date() && !isDone
                      ? "var(--color-health)"
                      : "var(--text-muted)",
                }}
              >
                <Clock size={11} />
                {formatDateRelative(task.due_date)}
              </span>
            )}
            {(task as any).project && (
              <span
                className="text-[10px] px-1.5 py-px rounded-md"
                style={{
                  background: `${(task as any).project.color}22`,
                  color: (task as any).project.color ?? "var(--color-tasks)",
                  fontFamily: "var(--font-dm-mono)",
                }}
              >
                {(task as any).project.name}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => onDelete(task.id)}
          className="opacity-0 group-hover:opacity-100 shrink-0 transition-opacity"
          style={{ color: "var(--text-muted)" }}
        >
          <X size={14} />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Kanban column ────────────────────────────────────────────────────────────
function KanbanColumn({
  status,
  label,
  color,
  tasks,
  onUpdate,
  onDelete,
}: {
  status: TaskStatus;
  label: string;
  color: string;
  tasks: Task[];
  onUpdate: (id: string, u: Partial<Task>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="flex flex-col min-w-[260px] w-[260px] shrink-0">
      <div className="flex items-center gap-2 mb-3 px-1">
        <div className="w-2 h-2 rounded-full" style={{ background: color }} />
        <span
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color, fontFamily: "var(--font-dm-mono)" }}
        >
          {label}
        </span>
        <span
          className="text-xs px-1.5 rounded-full ml-auto"
          style={{
            background: "rgba(255,255,255,0.06)",
            color: "var(--text-muted)",
          }}
        >
          {tasks.length}
        </span>
      </div>
      <div
        className="flex-1 rounded-xl p-2 space-y-2 min-h-[400px]"
        style={{
          background: "rgba(255,255,255,0.02)",
          border: "1px solid var(--border-subtle, rgba(255,255,255,0.03))",
        }}
      >
        <AnimatePresence initial={false}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </AnimatePresence>
        {tasks.length === 0 && (
          <div
            className="flex items-center justify-center h-24 text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            No {label.toLowerCase()} tasks
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Add Task Modal ───────────────────────────────────────────────────────────
function AddTaskModal({
  onClose,
  projects,
  defaultProjectId,
}: {
  onClose: () => void;
  projects: Project[];
  defaultProjectId?: string;
}) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [projectId, setProjectId] = useState(defaultProjectId ?? "");
  const { mutateAsync, isPending } = useCreateTask();

  const {
    isListening,
    transcript,
    finalTranscript,
    startListening,
    stopListening,
    resetTranscript,
    isSupported,
  } = useSpeechRecognition();
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);

  // Process Voice final transcript via Claude
  useEffect(() => {
    if (!isListening && finalTranscript && !isProcessingVoice) {
      processVoice(finalTranscript);
    }
  }, [isListening, finalTranscript]);

  const processVoice = async (text: string) => {
    setIsProcessingVoice(true);
    try {
      const res = await fetch("/api/voice/parse-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });
      const action = await res.json();

      if (action && action.type === "create_task" && !action.error) {
        if (action.title) setTitle(action.title);
        if (action.priority) setPriority(action.priority as TaskPriority);
        if (action.due_date) setDueDate(action.due_date.split("T")[0]);
        toast.success("Voice successfully parsed into task fields");
      } else {
        toast.error("Could not parse task details from voice.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessingVoice(false);
      resetTranscript();
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await mutateAsync({
      title: title.trim(),
      priority,
      due_date: dueDate || null,
      project_id: projectId || null,
      status: "todo",
      tags: [],
      position: 0,
      parent_task_id: null,
      description: null,
      due_time: null,
      estimated_minutes: null,
      actual_minutes: null,
      assignee_note: null,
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
        initial={{ opacity: 0, scale: 0.95, y: -16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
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
          <div className="flex items-center gap-3">
            <h2
              className="font-semibold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              New Task
            </h2>
            {isSupported && (
              <VoiceMicButton
                size="sm"
                isListening={isListening}
                isProcessing={isProcessingVoice}
                onClick={isListening ? stopListening : startListening}
              />
            )}
            {transcript && (
              <span className="text-[10px] text-white/40 max-w-[150px] truncate">
                {transcript}
              </span>
            )}
          </div>
          <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title…"
            required
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
            onFocus={(e) => (e.target.style.borderColor = "var(--color-tasks)")}
            onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                {["urgent", "high", "medium", "low"].map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Due date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </div>

          {projects.length > 0 && (
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Project
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                <option value="">No project (Inbox)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={isPending || !title.trim()}
            className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
            style={{ background: "var(--color-tasks)", color: "#fff" }}
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            Add Task
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Main Tasks Page ──────────────────────────────────────────────────────────
export default function TasksPage() {
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [showAddTask, setShowAddTask] = useState(false);

  const { data: projects = [] } = useProjects();
  const { data: tasks = [], isLoading } = useTasks(selectedProject);
  const { data: inboxTasks = [] } = useInboxTasks();
  const { mutate: updateTask } = useUpdateTask();
  const { mutate: deleteTask } = useDeleteTask();

  const displayTasks = selectedProject === null ? inboxTasks : tasks;

  function handleUpdate(id: string, updates: Partial<Task>) {
    updateTask({ id, ...updates });
    if (Capacitor.isNativePlatform()) {
      if (updates.status === "done") {
        Haptics.impact({ style: ImpactStyle.Medium });
      } else {
        Haptics.impact({ style: ImpactStyle.Light });
      }
    }
  }
  function handleDelete(id: string) {
    deleteTask(id);
    if (Capacitor.isNativePlatform()) {
      Haptics.vibrate();
    }
  }

  const tasksByStatus = STATUS_COLUMNS.reduce(
    (acc, col) => {
      acc[col.key] = displayTasks.filter((t) => t.status === col.key);
      return acc;
    },
    {} as Record<string, Task[]>,
  );

  return (
    <div className="flex h-full min-h-0">
      {/* Sidebar: project list */}
      <div
        className="w-56 shrink-0 flex flex-col border-r py-4"
        style={{
          borderColor: "var(--border)",
          background: "var(--bg-surface)",
        }}
      >
        <div className="px-4 mb-3">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-dm-mono)",
            }}
          >
            Workspaces
          </span>
        </div>

        <button
          onClick={() => setSelectedProject(null)}
          className={cn(
            "flex items-center gap-2.5 px-4 py-2 text-sm transition-colors",
            selectedProject === null && "bg-white/5",
          )}
          style={{
            color:
              selectedProject === null
                ? "var(--text-primary)"
                : "var(--text-secondary)",
          }}
        >
          <Inbox size={15} />
          Inbox
          {inboxTasks.length > 0 && (
            <span
              className="ml-auto text-xs px-1.5 rounded-full"
              style={{
                background: "var(--color-tasks)22",
                color: "var(--color-tasks)",
              }}
            >
              {inboxTasks.length}
            </span>
          )}
        </button>

        <div className="mt-3 px-4 mb-2">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-dm-mono)",
            }}
          >
            Projects
          </span>
        </div>

        {projects.map((proj) => (
          <button
            key={proj.id}
            onClick={() => setSelectedProject(proj.id)}
            className={cn(
              "flex items-center gap-2.5 px-4 py-2 text-sm transition-colors",
              selectedProject === proj.id && "bg-white/5",
            )}
            style={{
              color:
                selectedProject === proj.id
                  ? "var(--text-primary)"
                  : "var(--text-secondary)",
            }}
          >
            <div
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ background: proj.color }}
            />
            <span className="truncate">{proj.name}</span>
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-3">
            <h1
              className="text-lg font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              {selectedProject === null
                ? "Inbox"
                : (projects.find((p) => p.id === selectedProject)?.name ??
                  "Tasks")}
            </h1>
            <span
              className="text-xs px-2 py-1 rounded-lg"
              style={{
                background: "rgba(59,130,246,0.1)",
                color: "var(--color-tasks)",
              }}
            >
              {displayTasks.length} tasks
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* View toggle */}
            <div
              className="flex rounded-lg overflow-hidden"
              style={{ border: "1px solid var(--border)" }}
            >
              {(["kanban", "list"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className="px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    background:
                      view === v ? "var(--color-tasks)" : "transparent",
                    color: view === v ? "#fff" : "var(--text-secondary)",
                  }}
                >
                  {v === "kanban" ? "⊞ Kanban" : "☰ List"}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowAddTask(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
              style={{ background: "var(--color-tasks)", color: "#fff" }}
            >
              <Plus size={15} />
              Add Task
            </button>
          </div>
        </div>

        {/* Kanban / List view */}
        {isLoading ? (
          <div className="flex items-center justify-center flex-1">
            <Loader2
              size={24}
              className="animate-spin"
              style={{ color: "var(--text-muted)" }}
            />
          </div>
        ) : view === "kanban" ? (
          <div className="flex gap-4 p-6 overflow-x-auto flex-1">
            {STATUS_COLUMNS.map((col) => (
              <KanbanColumn
                key={col.key}
                status={col.key}
                label={col.label}
                color={col.color}
                tasks={tasksByStatus[col.key] ?? []}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-auto p-6">
            <div className="space-y-2 max-w-3xl">
              <AnimatePresence initial={false}>
                {displayTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onUpdate={handleUpdate}
                    onDelete={handleDelete}
                  />
                ))}
              </AnimatePresence>
              {displayTasks.length === 0 && (
                <div
                  className="text-center py-16"
                  style={{ color: "var(--text-muted)" }}
                >
                  No tasks here — add one above!
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showAddTask && (
        <AddTaskModal
          onClose={() => setShowAddTask(false)}
          projects={projects}
          defaultProjectId={selectedProject ?? undefined}
        />
      )}
    </div>
  );
}
