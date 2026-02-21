"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmailThreadViewer } from "@/components/crm/EmailThreadViewer";
import { Loader2, Inbox } from "lucide-react";

export function ContactEmails({ contactId }: { contactId: string }) {
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);

  const { data: threads, isLoading } = useQuery({
    queryKey: ["email-threads", "contact", contactId],
    queryFn: async () => {
      const res = await fetch(`/api/email/threads?contact_id=${contactId}`);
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

  if (selectedThreadId && isLoadingThread) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="animate-spin text-white/30" />
      </div>
    );
  }

  if (selectedThreadId && activeThreadData) {
    return (
      <div className="h-[500px] border border-white/5 rounded-xl bg-[#0a0f1d] overflow-hidden">
        <EmailThreadViewer
          threadId={selectedThreadId}
          subject={activeThreadData.subject}
          messages={activeThreadData.messages}
          contactId={contactId}
          onBack={() => setSelectedThreadId(null)}
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="animate-spin text-white/30" />
      </div>
    );
  }

  if (!threads || threads.length === 0) {
    return (
      <div className="p-12 text-center border border-white/5 border-dashed rounded-xl bg-white/5 flex flex-col items-center">
        <Inbox size={24} className="text-white/30 mb-3" />
        <p className="text-sm font-medium text-white/70">No emails found</p>
        <p className="text-xs text-white/40 max-w-xs mt-1">
          If this contact has emailed you, wait a moment for the background sync
          to pull the thread.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {threads.map((thread: any) => (
        <button
          key={thread.id}
          onClick={() => setSelectedThreadId(thread.thread_id)}
          className="w-full text-left p-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl transition-colors group flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 font-bold relative">
            {thread.contacts?.first_name?.[0]?.toUpperCase() || "E"}
            {thread.is_unread && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-[#1a2332]" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start mb-1">
              <h4 className="text-sm font-semibold text-white truncate pr-4 group-hover:text-blue-400 transition-colors">
                {thread.subject || "No Subject"}
              </h4>
              <span className="text-xs text-white/40 whitespace-nowrap">
                {new Date(thread.last_message_at).toLocaleDateString()}
              </span>
            </div>
            <p className="text-xs text-white/60 line-clamp-2">
              {thread.snippet?.replace(/&#39;/g, "'").replace(/&quot;/g, '"')}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
