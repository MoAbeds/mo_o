"use client";

import { useState } from "react";
import {
  useBankTransactions,
  useUpdateBankTransaction,
} from "@/lib/hooks/useBankSync";
import { useCreateExpense } from "@/lib/hooks/useFinances";
import { formatCurrency, formatDateRelative } from "@/lib/utils";
import { Loader2, Check, X, Sparkles, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Haptics } from "@capacitor/haptics";
import { Capacitor } from "@capacitor/core";

const CATEGORIES = [
  "Food & Dining",
  "Transport",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Housing",
  "Utilities",
  "SaaS/Tools",
  "Marketing",
  "Payroll",
  "Office",
  "Other",
];

export function TransactionInbox() {
  const { data: transactions = [], isLoading } =
    useBankTransactions("pending_review");
  const { mutateAsync: updateTransaction, isPending: updating } =
    useUpdateBankTransaction();
  const { mutateAsync: createExpense } = useCreateExpense();

  // Using a map to track local state of transactions before saving
  const [edits, setEdits] = useState<
    Record<
      string,
      { category: string; mode: "personal" | "business"; merchant: string }
    >
  >({});

  if (isLoading)
    return (
      <div className="flex justify-center p-20">
        <Loader2 className="animate-spin text-gray-500" />
      </div>
    );

  const getEdit = (t: any) =>
    edits[t.id] || {
      category:
        t.ai_suggested_category && CATEGORIES.includes(t.ai_suggested_category)
          ? t.ai_suggested_category
          : "Other",
      mode: "business",
      merchant: t.merchant_name || t.name,
    };

  const setEdit = (id: string, field: string, value: string) => {
    setEdits((prev) => ({
      ...prev,
      [id]: {
        ...getEdit(transactions.find((tx) => tx.id === id)),
        [field]: value,
      },
    }));
  };

  const handleApprove = async (t: any) => {
    const edit = getEdit(t);

    // 1. Create the corresponding expense (we assume debit = expense for simplicity in this MVP)
    // If amount > 0 it could be income, but we'll stick to expenses for now unless we add an Income hook
    let linkedId = null;
    if (t.amount < 0 || (t.amount > 0 && edit.category !== "Other")) {
      // naive assumption
      const res: any = await createExpense({
        title: edit.merchant.trim() || t.name,
        amount: Math.abs(t.amount), // ensure positive for expense
        category: edit.category,
        mode: edit.mode as any,
        date: t.date,
        currency: t.currency || "USD",
        is_recurring: false,
        tags: ["auto-import"],
      } as any);
      if (res && res.id) linkedId = res.id;
    }

    // 2. Mark raw transaction as approved
    await updateTransaction({
      id: t.id,
      updates: {
        status: "approved",
        merchant_name: edit.merchant,
        linked_expense_id: linkedId,
      },
    });
    if (Capacitor.isNativePlatform()) Haptics.vibrate();
  };

  const handleIgnore = async (t: any) => {
    await updateTransaction({
      id: t.id,
      updates: { status: "ignored" },
    });
    if (Capacitor.isNativePlatform()) Haptics.vibrate();
  };

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-center">
        <div className="w-16 h-16 bg-green-500/10 text-green-400 rounded-full flex items-center justify-center mb-4">
          <Check size={32} />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Inbox Zero</h3>
        <p className="text-gray-400 max-w-sm">
          You have reviewed all imported bank transactions. Everything is up to
          date.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-white">Review Inbox</h2>
          <p className="text-sm text-gray-400">
            Classify your recent bank imports.
          </p>
        </div>
        <div className="bg-indigo-500/10 text-indigo-400 px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5">
          <AlertCircle size={14} /> {transactions.length} Pending
        </div>
      </div>

      <div className="space-y-3">
        <AnimatePresence>
          {transactions.map((t) => {
            const edit = getEdit(t);
            const isAi = !!t.ai_suggested_category;

            return (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, x: -100 }}
                key={t.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.4}
                onDragEnd={(e, info) => {
                  const threshold = 80;
                  if (info.offset.x > threshold) {
                    handleApprove(t);
                  } else if (info.offset.x < -threshold) {
                    handleIgnore(t);
                  }
                }}
                className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center hover:bg-white/10 transition-colors touch-pan-y"
              >
                {/* Left Side: Raw Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-1 w-2 h-2 rounded-full shrink-0 ${t.amount < 0 ? "bg-red-400" : "bg-green-400"}`}
                    />
                    <div>
                      <div className="font-mono text-xs text-gray-500 mb-1">
                        {formatDateRelative(t.date)} • {t.bank_accounts?.name}
                      </div>
                      <div
                        className="text-sm font-medium text-gray-200 truncate"
                        title={t.name}
                      >
                        {t.name}
                      </div>
                      <div className="text-xs text-indigo-300 flex items-center gap-1 mt-1">
                        {isAi && <Sparkles size={12} />}
                        {isAi
                          ? `AI Suggested: ${t.ai_suggested_category}`
                          : "Uncategorized"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Middle: Amount */}
                <div className="w-24 text-right shrink-0">
                  <div
                    className={`font-mono font-bold ${t.amount < 0 ? "text-red-400" : "text-green-400"}`}
                  >
                    {formatCurrency(t.amount, t.currency)}
                  </div>
                </div>

                {/* Right Side: Cleanup & Actions */}
                <div className="w-full md:w-auto flex flex-wrap md:flex-nowrap items-center gap-3 shrink-0">
                  <div className="flex bg-black/20 rounded-lg p-1 border border-white/10">
                    <input
                      value={edit.merchant}
                      onChange={(e) =>
                        setEdit(t.id, "merchant", e.target.value)
                      }
                      className="bg-transparent border-none text-xs w-32 px-2 outline-none text-white"
                      placeholder="Merchant..."
                    />
                    <div className="w-px h-6 bg-white/10 mx-1" />
                    <select
                      value={edit.category}
                      onChange={(e) =>
                        setEdit(t.id, "category", e.target.value)
                      }
                      className="bg-transparent border-none text-xs w-32 px-1 outline-none text-gray-300"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c} className="bg-gray-900">
                          {c}
                        </option>
                      ))}
                    </select>
                    <div className="w-px h-6 bg-white/10 mx-1" />
                    <select
                      value={edit.mode}
                      onChange={(e) => setEdit(t.id, "mode", e.target.value)}
                      className="bg-transparent border-none text-xs w-24 px-1 outline-none text-gray-300"
                    >
                      <option value="business" className="bg-gray-900">
                        Business
                      </option>
                      <option value="personal" className="bg-gray-900">
                        Personal
                      </option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApprove(t)}
                      disabled={updating}
                      className="h-8 w-8 text-green-400 hover:text-green-300 hover:bg-green-500/20 bg-green-500/10 rounded-lg flex items-center justify-center transition-colors disabled:opacity-50"
                    >
                      {updating ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Check size={16} />
                      )}
                    </button>
                    <button
                      onClick={() => handleIgnore(t)}
                      disabled={updating}
                      className="h-8 w-8 text-gray-500 hover:text-gray-300 hover:bg-gray-500/20 bg-gray-500/10 rounded-lg flex items-center justify-center transition-colors disabled:opacity-50"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
