"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Loader2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  CreditCard,
  FileText,
  Camera,
} from "lucide-react";
import {
  useExpenses,
  useIncome,
  useBills,
  useCreateExpense,
  useDeleteExpense,
} from "@/lib/hooks/useFinances";
import { formatCurrency, cn } from "@/lib/utils";
import { InvoicesList } from "@/components/finances/InvoicesList";
import {
  InvoiceTemplates,
  BusinessProfileSettings,
} from "@/components/finances/BusinessProfileSettings";
import { BankAccountsSettings } from "@/components/finances/BankAccountsSettings";
import { TransactionInbox } from "@/components/finances/TransactionInbox";
import { PaymentsList } from "@/components/finances/PaymentsList";
import { ReceiptScanner } from "@/components/finances/ReceiptScanner";
import { VoiceMicButton } from "@/components/voice/VoiceMicButton";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import type { Expense, Income, ExpenseMode } from "@/types/database";
import { format, subMonths, addMonths } from "date-fns";
import { toast } from "sonner";

const formatDate = (dateStr: string, fmt: string = "MMM d, yyyy") =>
  format(new Date(dateStr + (dateStr.includes("T") ? "" : "T12:00:00")), fmt);

const EXPENSE_CATEGORIES = [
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

// ─── Add Expense Modal ────────────────────────────────────────────────────────
function AddExpenseModal({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food & Dining");
  const [mode, setMode] = useState<ExpenseMode>("personal");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [currency, setCurrency] = useState("USD");
  const { mutateAsync, isPending } = useCreateExpense();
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !amount) return;
    await mutateAsync({
      title: title.trim(),
      amount: parseFloat(amount),
      category,
      mode,
      date,
      currency,
      is_recurring: false,
      tags: [],
    } as any);
    onClose();
  }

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

      if (action && action.type === "log_expense" && !action.error) {
        if (action.title) setTitle(action.title);
        if (action.amount) setAmount(action.amount.toString());
        if (action.category && EXPENSE_CATEGORIES.includes(action.category))
          setCategory(action.category);
        if (action.mode) setMode(action.mode);
        if (action.date) setDate(action.date.split("T")[0]);
        toast.success("Voice successfully parsed into fields");
      } else {
        toast.error("Could not parse expense from voice.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessingVoice(false);
      resetTranscript();
    }
  };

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
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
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
              Log Expense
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
          <button
            type="button"
            onClick={onClose}
            style={{ color: "var(--text-muted)" }}
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Description
              </label>
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="What did you spend on?"
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--color-finance)")
                }
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Amount
              </label>
              <div
                className="flex bg-[var(--bg-surface)] rounded-xl"
                style={{ border: "1px solid var(--border)" }}
              >
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="bg-transparent px-3 py-2.5 text-sm outline-none border-r border-[var(--border)] text-[var(--text-primary)]"
                >
                  {["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "AED", "SAR"].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ),
                  )}
                </select>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  placeholder="0.00"
                  className="w-full px-3 py-2.5 bg-transparent rounded-r-xl text-sm outline-none"
                  style={{
                    color: "var(--text-primary)",
                    fontFamily: "var(--font-dm-mono)",
                  }}
                />
              </div>
            </div>
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Mode
              </label>
              <div
                className="flex overflow-hidden rounded-xl"
                style={{ border: "1px solid var(--border)" }}
              >
                {(["personal", "business"] as ExpenseMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className="flex-1 py-2.5 text-sm font-medium transition-colors"
                    style={{
                      background:
                        mode === m ? "var(--color-finance)" : "transparent",
                      color: mode === m ? "#fff" : "var(--text-secondary)",
                    }}
                  >
                    {m === "personal" ? "Personal" : "Business"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={isPending || !title.trim() || !amount}
            className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
            style={{ background: "var(--color-finance)", color: "#fff" }}
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            Log Expense
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Main Finances Page ───────────────────────────────────────────────────────
export default function FinancesPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showReceiptScanner, setShowReceiptScanner] = useState(false);
  const [activeTab, setActiveTab] = useState<
    | "expenses"
    | "income"
    | "bills"
    | "invoices"
    | "payments"
    | "inbox"
    | "settings"
  >("expenses");
  const [modeFilter, setModeFilter] = useState<"all" | "personal" | "business">(
    "all",
  );

  const { data: expenses = [], isLoading: expLoading } =
    useExpenses(currentMonth);
  const { data: income = [], isLoading: incLoading } = useIncome(currentMonth);
  const { data: bills = [] } = useBills();
  const { mutate: deleteExpense } = useDeleteExpense();

  const filteredExpenses = useMemo(
    () =>
      modeFilter === "all"
        ? expenses
        : expenses.filter((e) => e.mode === modeFilter),
    [expenses, modeFilter],
  );

  const totalExpenses = filteredExpenses.reduce(
    (s, e) => s + Number(e.amount),
    0,
  );
  const totalIncome = income.reduce((s, i) => s + Number(i.amount), 0);

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    filteredExpenses.forEach((e) => {
      map[e.category] = (map[e.category] ?? 0) + Number(e.amount);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filteredExpenses]);

  const monthLabel = format(currentMonth, "MMMM yyyy");

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Header */}
      <div
        className="px-6 pt-6 pb-4 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <h1
            className="text-xl font-bold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            Finances
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowReceiptScanner(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-600 hover:bg-white/5 transition"
              style={{ color: "var(--text-primary)" }}
            >
              <Camera size={15} /> Scan Receipt
            </button>
            <button
              onClick={() => setShowAddExpense(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
              style={{ background: "var(--color-finance)", color: "#fff" }}
            >
              <Plus size={15} /> Log Expense
            </button>
          </div>
        </div>

        {/* Month nav */}
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
            className="px-2 py-1 rounded-lg text-sm hover:bg-white/5 transition-all"
            style={{ color: "var(--text-secondary)" }}
          >
            ← Prev
          </button>
          <span
            className="text-sm font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            {monthLabel}
          </span>
          <button
            onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
            className="px-2 py-1 rounded-lg text-sm hover:bg-white/5 transition-all"
            style={{ color: "var(--text-secondary)" }}
          >
            Next →
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          {[
            {
              label: "Income",
              value: totalIncome,
              color: "var(--color-finance)",
              icon: <TrendingUp size={16} />,
            },
            {
              label: "Expenses",
              value: totalExpenses,
              color: "var(--color-health)",
              icon: <TrendingDown size={16} />,
            },
            {
              label: "Net",
              value: totalIncome - totalExpenses,
              color:
                totalIncome - totalExpenses >= 0
                  ? "var(--color-finance)"
                  : "var(--color-health)",
              icon: <DollarSign size={16} />,
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl p-4"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
              }}
            >
              <div
                className="flex items-center gap-2 mb-1"
                style={{ color: s.color }}
              >
                {s.icon}
                <span
                  className="text-xs uppercase tracking-wider"
                  style={{ fontFamily: "var(--font-dm-mono)" }}
                >
                  {s.label}
                </span>
              </div>
              <div
                className="text-xl font-bold"
                style={{ fontFamily: "var(--font-dm-mono)", color: s.color }}
              >
                {formatCurrency(s.value)}
              </div>
            </div>
          ))}
        </div>

        {/* Tabs + mode filter */}
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {(
              [
                "expenses",
                "income",
                "bills",
                "invoices",
                "payments",
                "inbox",
                "settings",
              ] as const
            ).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all flex items-center gap-1.5"
                style={{
                  background:
                    activeTab === tab ? "var(--color-finance)" : "transparent",
                  color: activeTab === tab ? "#fff" : "var(--text-secondary)",
                }}
              >
                {tab === "invoices" && <FileText size={14} />}
                {tab}
              </button>
            ))}
          </div>
          {activeTab === "expenses" && (
            <div className="flex gap-1">
              {(["all", "personal", "business"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setModeFilter(m)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-all"
                  style={{
                    background:
                      modeFilter === m
                        ? "rgba(16,185,129,0.15)"
                        : "transparent",
                    color:
                      modeFilter === m
                        ? "var(--color-finance)"
                        : "var(--text-secondary)",
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {activeTab === "expenses" && (
          <div className="flex gap-6 p-6">
            {/* Expense table */}
            <div className="flex-1 min-w-0">
              {expLoading ? (
                <div className="flex justify-center py-16">
                  <Loader2
                    size={24}
                    className="animate-spin"
                    style={{ color: "var(--text-muted)" }}
                  />
                </div>
              ) : filteredExpenses.length === 0 ? (
                <div
                  className="text-center py-16 text-sm"
                  style={{ color: "var(--text-muted)" }}
                >
                  No expenses logged for {monthLabel}
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredExpenses.map((expense) => (
                    <motion.div
                      key={expense.id}
                      layout
                      className="flex items-center gap-3 p-3 rounded-xl group transition-all hover:bg-white/3"
                      style={{ border: "1px solid transparent" }}
                      whileHover={{ borderColor: "var(--border)" }}
                    >
                      <div className="flex-1 min-w-0">
                        <div
                          className="text-sm font-medium"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {expense.title}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className="text-xs"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {expense.category}
                          </span>
                          <span
                            className="text-[10px] px-1.5 py-px rounded"
                            style={{
                              background:
                                expense.mode === "business"
                                  ? "rgba(59,130,246,0.12)"
                                  : "rgba(16,185,129,0.12)",
                              color:
                                expense.mode === "business"
                                  ? "var(--color-tasks)"
                                  : "var(--color-finance)",
                            }}
                          >
                            {expense.mode}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className="text-sm font-semibold"
                          style={{
                            fontFamily: "var(--font-dm-mono)",
                            color: "var(--color-health)",
                          }}
                        >
                          -{formatCurrency(Number(expense.amount))}
                        </div>
                        <div
                          className="text-[11px]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {formatDate(expense.date, "MMM d")}
                        </div>
                      </div>
                      <button
                        onClick={() => deleteExpense(expense.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <X size={14} />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Category breakdown sidebar */}
            {byCategory.length > 0 && (
              <div className="w-56 shrink-0">
                <div
                  className="text-xs font-semibold uppercase tracking-wider mb-3"
                  style={{
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-dm-mono)",
                  }}
                >
                  By Category
                </div>
                <div className="space-y-2">
                  {byCategory.map(([cat, amt]) => (
                    <div key={cat}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span style={{ color: "var(--text-secondary)" }}>
                          {cat}
                        </span>
                        <span
                          style={{
                            fontFamily: "var(--font-dm-mono)",
                            color: "var(--text-primary)",
                          }}
                        >
                          {formatCurrency(amt)}
                        </span>
                      </div>
                      <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ background: "rgba(255,255,255,0.06)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(amt / totalExpenses) * 100}%`,
                            background: "var(--color-finance)",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "income" && (
          <div className="p-6 space-y-2">
            {incLoading ? (
              <div className="flex justify-center py-16">
                <Loader2
                  size={24}
                  className="animate-spin"
                  style={{ color: "var(--text-muted)" }}
                />
              </div>
            ) : income.length === 0 ? (
              <div
                className="text-center py-16 text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                No income logged for {monthLabel}
              </div>
            ) : (
              income.map((inc) => (
                <div
                  key={inc.id}
                  className="flex items-center gap-3 p-3 rounded-xl"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <TrendingUp
                    size={16}
                    style={{ color: "var(--color-finance)" }}
                  />
                  <div className="flex-1">
                    <div
                      className="text-sm font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {inc.source}
                    </div>
                    <div
                      className="text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {formatDate(inc.date, "MMM d")} · {inc.mode}
                    </div>
                  </div>
                  <div
                    className="text-sm font-bold"
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      color: "var(--color-finance)",
                    }}
                  >
                    +{formatCurrency(Number(inc.amount))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "bills" && (
          <div className="p-6 space-y-2">
            {bills.length === 0 ? (
              <div
                className="text-center py-16 text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                No bills added yet
              </div>
            ) : (
              bills.map((bill: any) => (
                <div
                  key={bill.id}
                  className="flex items-center gap-3 p-4 rounded-xl"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <CreditCard
                    size={16}
                    style={{
                      color: bill.is_paid_this_month
                        ? "var(--color-finance)"
                        : "var(--color-goals)",
                    }}
                  />
                  <div className="flex-1">
                    <div
                      className="text-sm font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {bill.name}
                    </div>
                    <div
                      className="text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Due day {bill.due_day} · {bill.category}
                      {bill.is_paid_this_month && (
                        <span style={{ color: "var(--color-finance)" }}>
                          {" "}
                          ✓ Paid
                        </span>
                      )}
                    </div>
                  </div>
                  <div
                    className="text-sm font-bold"
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      color: bill.is_paid_this_month
                        ? "var(--text-muted)"
                        : "var(--color-goals)",
                    }}
                  >
                    {formatCurrency(Number(bill.amount))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "invoices" && (
          <div className="max-w-4xl mx-auto w-full space-y-8">
            <InvoicesList />
          </div>
        )}

        {activeTab === "payments" && (
          <div className="max-w-5xl mx-auto w-full">
            <PaymentsList />
          </div>
        )}

        {activeTab === "inbox" && (
          <div className="max-w-4xl mx-auto w-full">
            <TransactionInbox />
          </div>
        )}

        {activeTab === "settings" && (
          <div className="max-w-4xl mx-auto w-full space-y-12 pb-24">
            <BusinessProfileSettings />
            <hr className="border-t border-white/10" />
            <BankAccountsSettings />
          </div>
        )}
      </div>

      {showAddExpense && (
        <AddExpenseModal onClose={() => setShowAddExpense(false)} />
      )}
      <ReceiptScanner
        open={showReceiptScanner}
        onOpenChange={setShowReceiptScanner}
      />
    </div>
  );
}
