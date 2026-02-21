"use client";

import { motion, AnimatePresence } from "framer-motion";
import { CheckSquare, DollarSign, FileText, Mic, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

interface QuickAddSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuickAddSheet({ open, onOpenChange }: QuickAddSheetProps) {
  const router = useRouter();
  const { isSupported } = useSpeechRecognition();

  const handleAction = (type: "expense" | "task" | "note" | "voice") => {
    onOpenChange(false);
    // Dispatch custom events or route to specific modal states
    // Fast paths: route to page with ?add=true
    if (type === "expense") router.push("/finances?add=true");
    if (type === "task") router.push("/tasks?add=true");
    if (type === "note") router.push("/notes?add=true");

    if (type === "voice") {
      // Trigger global voice shortcut programmatically by dispatching the keyboard event
      const event = new KeyboardEvent("keydown", {
        key: "V",
        shiftKey: true,
        metaKey: true,
        bubbles: true,
      });
      window.dispatchEvent(event);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden"
          />

          {/* Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--bg-elevated)] border-t border-[var(--border)] rounded-t-3xl p-6 pb-12 md:hidden shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold font-syne text-[var(--text-primary)]">
                Quick Add
              </h2>
              <button
                onClick={() => onOpenChange(false)}
                className="p-2 rounded-full bg-white/5 text-[var(--text-muted)] hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleAction("task")}
                className="flex flex-col items-center justify-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition group"
              >
                <div className="w-12 h-12 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-110 transition shrink-0">
                  <CheckSquare size={24} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Add Task
                </span>
              </button>

              <button
                onClick={() => handleAction("expense")}
                className="flex flex-col items-center justify-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition group"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition shrink-0">
                  <DollarSign size={24} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Log Expense
                </span>
              </button>

              <button
                onClick={() => handleAction("note")}
                className="flex flex-col items-center justify-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition group"
              >
                <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center group-hover:scale-110 transition shrink-0">
                  <FileText size={24} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  New Note
                </span>
              </button>

              {isSupported && (
                <button
                  onClick={() => handleAction("voice")}
                  className="flex flex-col items-center justify-center gap-3 p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 transition group"
                >
                  <div className="w-12 h-12 rounded-full bg-indigo-500 text-white flex items-center justify-center group-hover:scale-110 transition shadow-[0_0_15px_rgba(99,102,241,0.5)] shrink-0">
                    <Mic size={24} />
                  </div>
                  <span className="text-sm font-semibold text-indigo-400">
                    Voice Command
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
