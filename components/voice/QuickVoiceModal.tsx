"use client";

import { useState, useEffect, useCallback } from "react";
import { Mic, Loader2, CheckCircle2, X } from "lucide-react";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function QuickVoiceModal(): React.JSX.Element | null {
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedAction, setParsedAction] = useState<any>(null);

  const {
    isListening,
    transcript,
    finalTranscript,
    startListening,
    stopListening,
    resetTranscript,
    isSupported,
  } = useSpeechRecognition();
  const supabase = createClient();
  const router = useRouter();

  // Toggle modal via keyboard shortcut (Cmd/Ctrl + Shift + V)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "v"
      ) {
        e.preventDefault();
        if (!isSupported) {
          toast.error("Speech Recognition is not supported in this browser.");
          return;
        }
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSupported]);

  // Cleanup on close
  useEffect(() => {
    if (!isOpen) {
      stopListening();
      resetTranscript();
      setParsedAction(null);
      setIsProcessing(false);
    } else {
      // Auto start listening when modal opens
      startListening();
    }
  }, [isOpen, startListening, stopListening, resetTranscript]);

  // Auto-process when speech ends and we have a transcript
  useEffect(() => {
    if (
      !isListening &&
      finalTranscript &&
      !isProcessing &&
      !parsedAction &&
      isOpen
    ) {
      processCommand(finalTranscript);
    }
  }, [isListening, finalTranscript, isProcessing, parsedAction, isOpen]);

  const processCommand = async (text: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch("/api/voice/parse-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });

      if (!res.ok) throw new Error("Failed to parse command");

      const action = await res.json();
      setParsedAction(action);

      // If we successfully parsed a known command, auto-execute it after a short delay
      if (action.type !== "unknown" && !action.error) {
        setTimeout(() => {
          executeAction(action);
        }, 1500);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to process voice command");
      setParsedAction({ type: "error" });
    } finally {
      setIsProcessing(false);
    }
  };

  const executeAction = async (action: any) => {
    setIsProcessing(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      if (action.type === "create_task") {
        const { error } = await supabase.from("tasks").insert({
          user_id: user.id,
          title: action.title,
          priority: action.priority || "medium",
          due_date: action.due_date || null,
        } as any);
        if (error) throw error;
        toast.success(`Created Task: ${action.title}`);
      } else if (action.type === "log_expense") {
        const { error } = await supabase.from("expenses").insert({
          user_id: user.id,
          title: action.title,
          amount: action.amount,
          category: action.category || "Uncategorized",
          mode: action.mode || "business",
          date: action.date || new Date().toISOString(),
        } as any);
        if (error) throw error;
        toast.success(`Logged $${action.amount} for ${action.title}`);
      } else if (action.type === "create_note") {
        const { error } = await supabase.from("notes").insert({
          user_id: user.id,
          title: action.title,
          content: action.content,
        } as any);
        if (error) throw error;
        toast.success(`Created Note: ${action.title}`);
      } else if (action.type === "create_contact") {
        const { error } = await supabase.from("contacts").insert({
          user_id: user.id,
          first_name: action.name?.split(" ")[0] || "",
          last_name: action.name?.split(" ").slice(1).join(" ") || "",
          company_name: action.company || null,
          email: action.email || null,
        } as any);
        if (error) throw error;
        toast.success(`Added Contact: ${action.name}`);
      } else {
        toast.error("Action not fully supported by automatic execution yet.");
      }

      // Close modal and refresh current route data
      setIsOpen(false);
      router.refresh();
    } catch (e: any) {
      toast.error(`Execution Failed: ${e.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const resetAndRestart = useCallback(() => {
    setParsedAction(null);
    resetTranscript();
    startListening();
  }, [resetTranscript, startListening]);

  const actionSuccessStatus = useCallback((action: any) => {
    return action && action.type !== "unknown" && !action.error;
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl bg-[#0a0f1d] border border-white/10 rounded-3xl shadow-2xl p-8 overflow-hidden">
        {/* Close Button */}
        <button
          onClick={() => setIsOpen(false)}
          className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>

        <div className="flex flex-col items-center text-center space-y-8 py-8">
          {/* Microphone Display */}
          <div className="relative flex items-center justify-center w-32 h-32">
            {isListening && !isProcessing && (
              <>
                <div
                  className="absolute inset-0 rounded-full bg-red-500/20 animate-ping"
                  style={{ animationDuration: "3s" }}
                />
                <div className="absolute inset-[-20%] rounded-full border border-red-500/30 animate-pulse" />
              </>
            )}
            <button
              onClick={isListening ? stopListening : startListening}
              className={cn(
                "w-24 h-24 rounded-full flex items-center justify-center transition-all z-10",
                isListening && !isProcessing
                  ? "bg-red-500 text-white shadow-[0_0_40px_rgba(239,68,68,0.4)] scale-110"
                  : isProcessing || parsedAction
                    ? "bg-indigo-500 text-white"
                    : "bg-white/10 text-white/50 hover:bg-white/20 hover:text-white",
              )}
            >
              {isProcessing ? (
                <Loader2 size={40} className="animate-spin" />
              ) : parsedAction && actionSuccessStatus(parsedAction) ? (
                <CheckCircle2 size={40} className="text-emerald-300" />
              ) : (
                <Mic size={40} />
              )}
            </button>
          </div>

          {/* Status Text */}
          <div className="space-y-3 w-full">
            <h2 className="text-2xl font-bold font-syne text-white">
              {isListening
                ? "Listening..."
                : isProcessing
                  ? "Decoding Command..."
                  : parsedAction
                    ? "Command Parsed"
                    : "Say a command"}
            </h2>

            {/* Live Transcript */}
            <div className="min-h-[3rem] px-8">
              <p className="text-xl text-white/80 font-medium">
                {transcript || finalTranscript || (isListening ? "..." : "")}
              </p>
            </div>
          </div>

          {/* Parsed Action Preview / Confirmation */}
          {parsedAction &&
            parsedAction.type !== "unknown" &&
            !parsedAction.error && (
              <div className="w-full bg-white/5 border border-white/10 rounded-xl p-4 mt-6 text-left animate-in fade-in slide-in-from-bottom-4">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle2 className="text-emerald-400" size={20} />
                  <span className="font-bold text-emerald-100 uppercase tracking-widest text-xs">
                    Executing Action
                  </span>
                </div>
                <pre className="text-xs text-white/70 font-mono whitespace-pre-wrap">
                  {JSON.stringify(parsedAction, null, 2)}
                </pre>
                <div className="mt-4 flex gap-3">
                  <button
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 border border-white/20 rounded-lg text-sm hover:bg-white/5 text-white flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    disabled
                    className="px-4 py-2 bg-indigo-500/50 text-white rounded-lg text-sm flex-1 cursor-wait"
                  >
                    Executing...
                  </button>
                </div>
              </div>
            )}

          {/* Error / Unknown Fallback */}
          {(parsedAction?.error || parsedAction?.type === "unknown") && (
            <div className="w-full bg-red-500/10 border border-red-500/20 rounded-xl p-4 mt-6 animate-in fade-in">
              <p className="text-red-400 text-sm font-semibold mb-3">
                Could not understand command. Please try again or create
                manually.
              </p>
              <button
                onClick={resetAndRestart}
                className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-semibold text-white transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Suggestions (when idle) */}
          {!isListening && !transcript && !parsedAction && !isProcessing && (
            <div className="pt-8 w-full border-t border-white/5 text-left grid grid-cols-2 gap-4">
              <div className="text-xs text-white/40 mb-2 col-span-2 uppercase font-bold tracking-widest">
                Examples
              </div>
              <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-sm text-white/60">
                "Log $12 coffee, personal"
              </div>
              <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-sm text-white/60">
                "Create task: send proposal, due tomorrow"
              </div>
              <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-sm text-white/60">
                "Add contact John Smith from Acme Corp"
              </div>
              <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-sm text-white/60">
                "New note: meeting ideas"
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
