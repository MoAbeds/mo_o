"use client";

import { useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import {
  User,
  Paperclip,
  Reply,
  CheckSquare,
  FileText,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import DOMPurify from "dompurify";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface EmailThreadViewerProps {
  threadId: string;
  messages: any[];
  subject: string;
  contactId?: string;
  dealId?: string;
  onBack?: () => void;
}

export function EmailThreadViewer({
  threadId,
  messages,
  subject,
  contactId,
  dealId,
  onBack,
}: EmailThreadViewerProps) {
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const queryClient = useQueryClient();

  const replyMutation = useMutation({
    mutationFn: async ({ body, to }: { body: string; to: string }) => {
      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to,
          subject: subject.startsWith("Re:") ? subject : `Re: ${subject}`,
          htmlBody: body,
          thread_id: threadId,
          contact_id: contactId,
          deal_id: dealId,
        }),
      });
      if (!res.ok) throw new Error("Failed to send reply");
      return res.json();
    },
    onSuccess: () => {
      toast.success("Reply sent successfully");
      setReplyingTo(null);
      setReplyBody("");
      queryClient.invalidateQueries({ queryKey: ["email-messages", threadId] });
      queryClient.invalidateQueries({ queryKey: ["email-threads"] });
    },
    onError: (err: any) => {
      toast.error(err.message);
    },
  });

  const actionMutation = useMutation({
    mutationFn: async ({ type, msg }: { type: "task" | "note"; msg: any }) => {
      const res = await fetch("/api/email/create-from-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          messageSubject: msg.subject,
          messageBody: msg.body,
          fromEmail: msg.from,
        }),
      });
      if (!res.ok) throw new Error(`Failed to create ${type}`);
      return res.json();
    },
    onSuccess: (data: any) => {
      toast.success(`Converted to ${data.type} successfully`);
    },
  });

  const extractEmail = (str: string) => {
    const match = str.match(/<(.+)>/);
    return match ? match[1] : str;
  };

  const extractNameAndEmail = (str: string) => {
    const match = str.match(/([^<]+)\s*<(.+)>/);
    if (match)
      return {
        name: match[1].trim().replace(/"/g, ""),
        email: match[2].trim(),
      };
    return { name: str, email: str };
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0f1d] text-white">
      <div className="p-4 border-b border-white/5 sticky top-0 bg-[#0a0f1d]/95 backdrop-blur z-10 flex items-center gap-4">
        {onBack && (
          <button
            onClick={onBack}
            className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center hover:bg-white/10 transition"
          >
            <ArrowLeft size={16} className="text-white/60" />
          </button>
        )}
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold truncate text-white">
            {subject}
          </h2>
          <p className="text-xs text-white/50">{messages.length} messages</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {messages.map((msg, idx) => {
          const fromInfo = extractNameAndEmail(msg.from);
          const isLast = idx === messages.length - 1;

          return (
            <div
              key={msg.id}
              className="bg-white/[0.02] border border-white/5 rounded-xl overflow-hidden relative"
            >
              {/* Header */}
              <div className="p-4 border-b border-white/5 flex flex-wrap gap-4 items-start justify-between bg-[#131b2c]/50">
                <div className="flex items-center gap-3 shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold relative shrink-0">
                    {fromInfo.name[0]?.toUpperCase()}
                    {msg.isUnread && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-[#131b2c]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white/90 truncate">
                      {fromInfo.name}
                    </p>
                    <p className="text-xs text-white/50 truncate">
                      to {extractEmail(msg.to)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-white/40">
                  <span>
                    {msg.internalDate
                      ? formatDistanceToNow(
                          new Date(parseInt(msg.internalDate)),
                          { addSuffix: true },
                        )
                      : msg.date}
                  </span>

                  <div className="flex items-center gap-1 border-l border-white/10 pl-3">
                    <button
                      onClick={() =>
                        actionMutation.mutate({ type: "task", msg })
                      }
                      className="p-1.5 rounded-md hover:bg-white/10 hover:text-white transition"
                      title="Create Task"
                      disabled={actionMutation.isPending}
                    >
                      <CheckSquare size={14} />
                    </button>
                    <button
                      onClick={() =>
                        actionMutation.mutate({ type: "note", msg })
                      }
                      className="p-1.5 rounded-md hover:bg-white/10 hover:text-white transition"
                      title="Create Note"
                      disabled={actionMutation.isPending}
                    >
                      <FileText size={14} />
                    </button>
                    <button
                      onClick={() => setReplyingTo(msg.id)}
                      className="p-1.5 rounded-md hover:bg-white/10 hover:text-white transition"
                      title="Reply"
                    >
                      <Reply size={14} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Body Canvas */}
              <div className="p-4 md:p-5 bg-white overflow-hidden max-h-[800px] overflow-y-auto custom-scrollbar prose prose-sm prose-p:my-1 max-w-none text-[#1a1a1a]">
                <div
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(
                      msg.body || `<p>${msg.snippet}...</p>`,
                    ),
                  }}
                />
              </div>

              {/* Inline Reply Editor directly underneath if selected */}
              {replyingTo === msg.id && (
                <div className="p-4 bg-[#131b2c] border-t border-white/5">
                  <textarea
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder={`Reply to ${fromInfo.name}...`}
                    className="w-full bg-[#0a0f1d] border border-white/10 rounded-lg p-3 text-sm text-white resize-none min-h-[120px] focus:outline-none focus:border-blue-500/50"
                  />
                  <div className="flex justify-end gap-2 mt-3">
                    <button
                      onClick={() => setReplyingTo(null)}
                      className="px-4 py-2 text-xs font-semibold text-white/50 hover:text-white transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() =>
                        replyMutation.mutate({
                          body: replyBody,
                          to: fromInfo.email,
                        })
                      }
                      disabled={!replyBody.trim() || replyMutation.isPending}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition disabled:opacity-50"
                    >
                      {replyMutation.isPending ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Reply size={14} />
                      )}
                      Send Reply
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
