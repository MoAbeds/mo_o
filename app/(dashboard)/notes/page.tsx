"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Loader2,
  FileText,
  Pin,
  Archive,
  Search,
  ChevronRight,
} from "lucide-react";
import {
  useNotes,
  useNote,
  useCreateNote,
  useUpdateNote,
} from "@/lib/hooks/useModules";
import { formatDateRelative, cn } from "@/lib/utils";
import { FileAttachments } from "@/components/files/FileAttachments";
import { VoiceMicButton } from "@/components/voice/VoiceMicButton";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import type { NotePage } from "@/types/database";

// ─── Simple content-editable note editor ─────────────────────────────────────
function NoteEditor({
  note,
  onSave,
}: {
  note: NotePage;
  onSave: (updates: Partial<NotePage>) => void;
}) {
  const [title, setTitle] = useState(note.title ?? "Untitled");
  const [body, setBody] = useState(
    typeof note.content === "object" && note.content
      ? ((note.content as any).text ?? "")
      : "",
  );
  const [saved, setSaved] = useState(true);

  const {
    isListening,
    transcript,
    finalTranscript,
    startListening,
    stopListening,
    isSupported,
  } = useSpeechRecognition();

  // Auto-save debounce
  useEffect(() => {
    setSaved(false);
    const t = setTimeout(() => {
      onSave({
        title,
        content: { text: body } as any,
        word_count: body.split(/\s+/).filter(Boolean).length,
      });
      setSaved(true);
    }, 1200);
    return () => clearTimeout(t);
  }, [title, body]);

  // Append dictation to body
  useEffect(() => {
    if (finalTranscript) {
      setBody(
        (prev: string) =>
          prev +
          (prev.endsWith(" ") || prev.length === 0 ? "" : " ") +
          finalTranscript,
      );
    }
  }, [finalTranscript]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-10 pt-8 pb-4 shrink-0">
        <div className="flex items-center justify-between mb-1">
          <div
            className="flex items-center gap-2"
            style={{ color: "var(--text-muted)" }}
          >
            <span className="text-sm">{saved ? "✓ Saved" : "Saving…"}</span>
          </div>
          {isSupported && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-indigo-400 font-bold uppercase tracking-widest">
                {isListening ? "Listening..." : "Dictate"}
              </span>
              <VoiceMicButton
                size="sm"
                isListening={isListening}
                onClick={isListening ? stopListening : startListening}
              />
            </div>
          )}
        </div>
        {/* Icon & Title */}
        <div className="flex items-start gap-3">
          <span className="text-4xl mt-1">{note.icon ?? "📄"}</span>
          <textarea
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            rows={1}
            className="flex-1 text-3xl font-bold bg-transparent outline-none resize-none leading-tight"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
            placeholder="Untitled"
          />
        </div>
      </div>
      {/* Body */}
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className="flex-1 mx-10 pb-10 text-sm bg-transparent outline-none resize-none leading-relaxed"
        style={{
          color: "var(--text-secondary)",
          fontFamily: "var(--font-dm-sans)",
        }}
        placeholder="Start writing… (markdown supported)"
      />
    </div>
  );
}

// ─── Note sidebar item ────────────────────────────────────────────────────────
function NoteItem({
  note,
  isActive,
  onClick,
}: {
  note: Partial<NotePage>;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left px-3 py-2.5 rounded-xl transition-all group",
        isActive && "bg-white/6",
      )}
      style={{
        border: isActive
          ? "1px solid var(--border-active)"
          : "1px solid transparent",
      }}
    >
      <div className="flex items-center gap-2">
        <span className="text-sm shrink-0">{note.icon ?? "📄"}</span>
        <span
          className="text-sm truncate flex-1"
          style={{
            color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
            fontWeight: isActive ? 500 : 400,
          }}
        >
          {note.title ?? "Untitled"}
        </span>
        {note.is_pinned && (
          <Pin size={11} style={{ color: "var(--color-goals)" }} />
        )}
      </div>
      <div className="flex items-center gap-1.5 mt-0.5 ml-6">
        <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
          {note.updated_at ? formatDateRelative(note.updated_at) : ""}
        </span>
        {(note.tags ?? []).slice(0, 1).map((tag) => (
          <span
            key={tag}
            className="text-[10px] px-1.5 rounded"
            style={{
              background: "rgba(236,72,153,0.12)",
              color: "var(--color-notes)",
            }}
          >
            {tag}
          </span>
        ))}
      </div>
    </button>
  );
}

// ─── Main Notes Page ──────────────────────────────────────────────────────────
export default function NotesPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const { data: notes = [], isLoading } = useNotes();
  const { data: selectedNote, isLoading: noteLoading } = useNote(
    selectedId ?? "",
  );
  const { mutateAsync: createNote, isPending: creating } = useCreateNote();
  const { mutate: updateNote } = useUpdateNote();

  const filtered = notes.filter(
    (n) =>
      !search || (n.title ?? "").toLowerCase().includes(search.toLowerCase()),
  );

  async function handleCreateNote() {
    const n = await createNote({
      title: "Untitled",
      icon: "📄",
      is_pinned: false,
      is_archived: false,
      tags: [],
      word_count: 0,
    } as any);
    setSelectedId(n.id);
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left sidebar */}
      <div
        className="w-64 shrink-0 flex flex-col border-r"
        style={{
          borderColor: "var(--border)",
          background: "var(--bg-surface)",
        }}
      >
        <div className="px-3 pt-4 pb-3 shrink-0">
          <div className="flex items-center justify-between mb-3 px-1">
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{
                color: "var(--text-muted)",
                fontFamily: "var(--font-dm-mono)",
              }}
            >
              Notes
            </span>
            <button
              onClick={handleCreateNote}
              disabled={creating}
              className="w-6 h-6 rounded-lg flex items-center justify-center transition-all hover:bg-white/8"
              style={{ color: "var(--color-notes)" }}
            >
              {creating ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Plus size={13} />
              )}
            </button>
          </div>
          {/* Search */}
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl mb-2"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
            }}
          >
            <Search size={13} style={{ color: "var(--text-muted)" }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes…"
              className="bg-transparent text-xs outline-none flex-1"
              style={{ color: "var(--text-primary)" }}
            />
          </div>
        </div>

        {/* Pinned */}
        {filtered.some((n) => n.is_pinned) && (
          <>
            <div className="px-4 mb-1">
              <span
                className="text-[10px] uppercase tracking-wider"
                style={{
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-dm-mono)",
                }}
              >
                Pinned
              </span>
            </div>
            <div className="px-3 space-y-0.5 mb-2">
              {filtered
                .filter((n) => n.is_pinned)
                .map((n) => (
                  <NoteItem
                    key={n.id}
                    note={n}
                    isActive={selectedId === n.id}
                    onClick={() => setSelectedId(n.id!)}
                  />
                ))}
            </div>
          </>
        )}

        {/* All notes */}
        <div className="px-4 mb-1">
          <span
            className="text-[10px] uppercase tracking-wider"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-dm-mono)",
            }}
          >
            Recent
          </span>
        </div>
        <div className="flex-1 overflow-auto px-3 pb-4 space-y-0.5">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2
                size={18}
                className="animate-spin"
                style={{ color: "var(--text-muted)" }}
              />
            </div>
          ) : filtered.filter((n) => !n.is_pinned).length === 0 ? (
            <div
              className="text-center py-8 text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              No notes yet —<br />
              <button
                onClick={handleCreateNote}
                style={{ color: "var(--color-notes)" }}
              >
                create one
              </button>
            </div>
          ) : (
            filtered
              .filter((n) => !n.is_pinned)
              .map((n) => (
                <NoteItem
                  key={n.id}
                  note={n}
                  isActive={selectedId === n.id}
                  onClick={() => setSelectedId(n.id!)}
                />
              ))
          )}
        </div>
      </div>

      {/* Editor area */}
      {!selectedId ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <div className="text-5xl">📝</div>
          <div className="text-center">
            <div
              className="text-lg font-semibold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              Select a note
            </div>
            <div
              className="text-sm mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Or create a new one with the + button
            </div>
          </div>
          <button
            onClick={handleCreateNote}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
            style={{ background: "var(--color-notes)", color: "#fff" }}
          >
            <Plus size={15} /> New Note
          </button>
        </div>
      ) : noteLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2
            size={24}
            className="animate-spin"
            style={{ color: "var(--text-muted)" }}
          />
        </div>
      ) : selectedNote ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Toolbar */}
          <div
            className="flex items-center gap-2 px-6 py-3 shrink-0"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            <button
              onClick={() =>
                updateNote({
                  id: selectedNote.id,
                  is_pinned: !selectedNote.is_pinned,
                })
              }
              className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg transition-all"
              style={{
                background: selectedNote.is_pinned
                  ? "rgba(245,158,11,0.12)"
                  : "transparent",
                color: selectedNote.is_pinned
                  ? "var(--color-goals)"
                  : "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              <Pin size={12} /> {selectedNote.is_pinned ? "Pinned" : "Pin"}
            </button>
            <button
              onClick={() => {
                updateNote({ id: selectedNote.id, is_archived: true });
                setSelectedId(null);
              }}
              className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg transition-all"
              style={{
                background: "transparent",
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              <Archive size={12} /> Archive
            </button>
            <div
              className="ml-auto text-xs"
              style={{
                fontFamily: "var(--font-dm-mono)",
                color: "var(--text-muted)",
              }}
            >
              {selectedNote.word_count ?? 0} words
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <NoteEditor
              note={selectedNote}
              onSave={(updates) =>
                updateNote({ id: selectedNote.id, ...updates })
              }
            />
            <div className="px-10 pb-10">
              <FileAttachments moduleType="note" linkedId={selectedNote.id} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
