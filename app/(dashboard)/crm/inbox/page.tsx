"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Mail,
  Search,
  Inbox as InboxIcon,
  Sparkles,
  Filter,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { EmailThreadViewer } from "@/components/crm/EmailThreadViewer";
import { cn } from "@/lib/utils";

export default function InboxPage() {
  const [filter, setFilter] = useState<"all" | "unread" | "gmail">("all");
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);

  const {
    data: threads,
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["email-threads", filter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filter === "unread") params.append("unread_only", "true");
      // If we had campaign threads here we would toggle param or join them.
      // For now, this points strictly to Gmail sync.
      const res = await fetch(`/api/email/threads?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch threads");
      return res.json();
    },
  });

  const { data: activeThreadData, isLoading: isLoadingThread } = useQuery({
    queryKey: ["email-messages", selectedThreadId],
    queryFn: async () => {
      if (!selectedThreadId) return null;
      const res = await fetch(
        `/api/email/threads/${selectedThreadId}/messages`,
      );
      if (!res.ok) throw new Error("Failed to fetch messages");
      return res.json();
    },
    enabled: !!selectedThreadId,
  });

  const triggerSync = async () => {
    // Find existing connection metadata to sync. Ideally done via a generic full-sync route.
    // We will just invalidate query for Demo UX purposes, assuming cron runs it.
    alert(
      "Background sync triggered! In a real environment, this spins the Gmail Polling chron.",
    );
    refetch();
  };

  return (
    <div className="flex h-full bg-[#050810] text-white overflow-hidden relative selection:bg-blue-500/30">
      {/* Sidebar / Thread List */}
      <div
        className={cn(
          "w-full md:w-[350px] lg:w-[400px] border-r border-white/5 flex flex-col shrink-0 bg-[#0a0f1d] z-10",
          selectedThreadId ? "hidden md:flex" : "flex",
        )}
      >
        <div className="p-4 border-b border-white/5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold font-syne flex items-center gap-2">
              <InboxIcon className="text-blue-500" size={20} />
              Unified Inbox
            </h1>
            <button
              onClick={triggerSync}
              disabled={isRefetching}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition"
            >
              <RefreshCw
                size={14}
                className={cn("text-white/60", isRefetching && "animate-spin")}
              />
            </button>
          </div>

          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"
              size={14}
            />
            <input
              type="text"
              placeholder="Search emails..."
              className="w-full bg-[#131b2c] border border-white/5 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-blue-500/50 transition-colors"
            />
          </div>

          <div className="flex gap-2 text-xs font-medium">
            {["all", "unread", "gmail"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={cn(
                  "px-3 py-1.5 rounded-lg border capitalize transition-all",
                  filter === f
                    ? "bg-white/10 border-white/10 text-white"
                    : "bg-transparent border-transparent text-white/50 hover:bg-white/5 hover:text-white",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-8 flex justify-center">
              <Loader2 className="animate-spin text-white/30" size={24} />
            </div>
          ) : !threads || threads.length === 0 ? (
            <div className="p-8 text-center text-white/40 flex flex-col items-center">
              <Sparkles size={24} className="mb-2 opacity-50" />
              <p className="text-sm">Inbox Zero</p>
              <p className="text-xs max-wxs mt-1">
                No new messages match your criteria.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {threads.map((thread: any) => (
                <button
                  key={thread.id}
                  onClick={() => setSelectedThreadId(thread.thread_id)}
                  className={cn(
                    "w-full text-left p-4 hover:bg-white/[0.02] transition block relative",
                    selectedThreadId === thread.thread_id &&
                      "bg-[#131b2c] border-l-2 border-l-blue-500 hover:bg-[#131b2c]",
                  )}
                >
                  <div className="flex justify-between items-start mb-1 gap-2">
                    <p
                      className={cn(
                        "text-sm truncate pr-4 font-semibold",
                        thread.is_unread ? "text-white" : "text-white/70",
                      )}
                    >
                      {thread.contacts
                        ? `${thread.contacts.first_name} ${thread.contacts.last_name || ""}`
                        : thread.subject}
                    </p>
                    <p className="text-[10px] text-white/40 whitespace-nowrap shrink-0">
                      {formatDistanceToNow(new Date(thread.last_message_at), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  <p
                    className={cn(
                      "text-xs truncate mb-1",
                      thread.is_unread
                        ? "text-white/90 font-medium"
                        : "text-white/50",
                    )}
                  >
                    {thread.subject}
                  </p>
                  <p className="text-xs text-white/30 truncate">
                    {thread.snippet
                      ?.replace(/&#39;/g, "'")
                      .replace(/&quot;/g, '"')}
                  </p>

                  {/* Unread dot */}
                  {thread.is_unread && (
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div
        className={cn(
          "flex-1 bg-[#050810]",
          !selectedThreadId &&
            "hidden md:flex flex-col items-center justify-center text-center p-8 border-l border-white/5",
        )}
      >
        {selectedThreadId && activeThreadData ? (
          <EmailThreadViewer
            threadId={selectedThreadId}
            subject={activeThreadData.subject}
            messages={activeThreadData.messages}
            onBack={() => setSelectedThreadId(null)}
          />
        ) : selectedThreadId && isLoadingThread ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="animate-spin text-white/20" size={32} />
          </div>
        ) : (
          <div className="opacity-40">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
              <Mail size={24} />
            </div>
            <h3 className="text-lg font-medium text-white mb-2">
              Select a thread
            </h3>
            <p className="text-sm text-white/60 max-w-sm">
              Choose an email thread from the sidebar to view its contents,
              reply, or convert it to a task.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
