"use client";

import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { WidgetCard, WidgetSkeleton, EmptyState } from "./WidgetPrimitives";
import { useRecentNotes } from "@/lib/hooks/useCommandCenter";
import { formatDateRelative } from "@/lib/utils";
import type { NotePage } from "@/types/database";

export function NotesWidget({ index }: { index: number }) {
  const { data: notes = [], isLoading } = useRecentNotes();
  const router = useRouter();
  const accent = "var(--color-notes)";

  return (
    <WidgetCard
      title="Recent Notes"
      accent={accent}
      icon={<FileText size={14} />}
      index={index}
      action={{ label: "Notes →", onClick: () => router.push("/notes") }}
    >
      {isLoading ? (
        <WidgetSkeleton lines={4} />
      ) : notes.length === 0 ? (
        <EmptyState
          icon="📝"
          message="No notes yet — capture your first thought!"
        />
      ) : (
        <ul className="space-y-2">
          {notes.map((note) => (
            <li
              key={note.id}
              className="flex items-start gap-2 py-1.5 cursor-pointer group"
              onClick={() => router.push(`/notes/${note.id}`)}
            >
              <span className="text-base shrink-0 mt-px">
                {note.icon ?? "📄"}
              </span>
              <div className="flex-1 min-w-0">
                <div
                  className="text-sm truncate font-medium group-hover:opacity-80 transition-opacity"
                  style={{ color: "var(--text-primary)" }}
                >
                  {note.title ?? "Untitled"}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span
                    className="text-[11px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {note.updated_at ? formatDateRelative(note.updated_at) : ""}
                  </span>
                  {(note.tags ?? []).slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] px-1.5 py-px rounded"
                      style={{
                        background: `${accent}18`,
                        color: accent,
                        fontFamily: "var(--font-dm-mono)",
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}
