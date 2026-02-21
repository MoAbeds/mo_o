"use client";

import { useState, useRef, useEffect } from "react";
import { Send, CheckCircle2, MessageSquare, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

export function PortalClientInteractive({
  type,
  id,
  token,
  status,
  messages,
}: {
  type: "deliverable" | "chat";
  id?: string;
  token: string;
  status?: string;
  messages?: any[];
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Deliverable interactive state
  if (type === "deliverable") {
    if (status === "approved") return null;

    const handleApprove = async () => {
      setIsSubmitting(true);
      try {
        const res = await fetch(`/portal/${token}/approve/${id}`, {
          method: "POST",
        });
        if (!res.ok) throw new Error("Failed to approve");
        toast.success("Deliverable approved!");
        // Force a page refresh to get new server-side state
        window.location.reload();
      } catch (error) {
        toast.error("An error occurred");
        setIsSubmitting(false);
      }
    };

    return (
      <button
        onClick={handleApprove}
        disabled={isSubmitting}
        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
      >
        {isSubmitting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <CheckCircle2 className="w-3.5 h-3.5" />
        )}
        Approve
      </button>
    );
  }

  // Chat interactive state
  const [messageInput, setMessageInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages load
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    const tempMsg = messageInput;
    setMessageInput("");
    setIsSubmitting(true);

    try {
      const res = await fetch(`/portal/${token}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: tempMsg }),
      });
      if (!res.ok) throw new Error("Failed to send message");
      window.location.reload();
    } catch (error) {
      toast.error("Failed to send message. Please try again.");
      setMessageInput(tempMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="bg-white p-0 rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
      <div className="p-4 border-b border-gray-100 bg-white z-10">
        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-gray-400" /> Messages
        </h3>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50">
        {messages?.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
            <MessageSquare className="w-8 h-8 mb-2 opacity-20" />
            <p className="text-sm">No messages yet.</p>
            <p className="text-xs mt-1">
              Send a message to sync with your team.
            </p>
          </div>
        ) : (
          messages?.map((msg: any) => {
            const isClient = msg.sender_type === "client";
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isClient ? "items-end" : "items-start"}`}
              >
                <div className="flex items-end gap-2 max-w-[85%]">
                  {!isClient && (
                    <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 shrink-0 mb-1">
                      {msg.sender_name?.charAt(0) || "O"}
                    </div>
                  )}
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-sm ${isClient ? "bg-blue-600 text-white rounded-br-sm" : "bg-white border text-gray-800 rounded-bl-sm shadow-sm"}`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                  {isClient && (
                    <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-700 shrink-0 mb-1">
                      Me
                    </div>
                  )}
                </div>
                <span
                  className={`text-[10px] text-gray-400 mt-1 ${isClient ? "mr-9" : "ml-9"}`}
                >
                  {format(new Date(msg.created_at), "MMM d, h:mm a")}
                </span>
              </div>
            );
          })
        )}
        {isSubmitting && messageInput === "" && (
          <div className="flex flex-col items-end">
            <div className="px-4 py-2.5 rounded-2xl text-sm bg-blue-600/50 text-white rounded-br-sm animate-pulse">
              Sending...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 bg-white border-t border-gray-100">
        <form onSubmit={handleSendMessage} className="flex items-end gap-2">
          <textarea
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 max-h-32 min-h-[44px] border border-gray-200 rounded-xl px-4 py-3 bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm transition-colors"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
          />
          <button
            type="submit"
            disabled={isSubmitting || !messageInput.trim()}
            className="h-[44px] w-[44px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            {isSubmitting && messageInput !== "" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </form>
      </div>
    </section>
  );
}
