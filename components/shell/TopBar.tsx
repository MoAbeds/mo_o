"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, Plus, Search, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUIStore } from "@/lib/stores/uiStore";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ─── Breadcrumb builder ───────────────────────────────────────────────────────
function useBreadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return [{ label: "Command Center", href: "/" }];

  const labelMap: Record<string, string> = {
    finances: "Finances",
    tasks: "Tasks",
    projects: "Projects",
    goals: "Goals",
    calendar: "Calendar",
    crm: "CRM",
    outreach: "Outreach",
    contacts: "Contacts",
    deals: "Deals",
    notes: "Notes",
    health: "Health",
    "business-intel": "Business Intel",
    "ai-assistant": "AI Assistant",
    automations: "Automations",
    settings: "Settings",
  };

  const crumbs: { label: string; href: string }[] = [];
  let path = "";
  for (const seg of segments) {
    path += `/${seg}`;
    crumbs.push({ label: labelMap[seg] ?? seg, href: path });
  }
  return crumbs;
}

// ─── Quick Add Dropdown ───────────────────────────────────────────────────────
const QUICK_ADD_ITEMS = [
  { label: "Add Task", action: "addTask", icon: "✅" },
  { label: "Log Expense", action: "addExpense", icon: "💰" },
  { label: "Log Health", action: "addHealth", icon: "🏥" },
  { label: "New Note", action: "addNote", icon: "📝" },
  { label: "Add Contact", action: "addContact", icon: "🤝" },
];

export function TopBar() {
  const { openModal } = useUIStore();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const breadcrumbs = useBreadcrumb();

  return (
    <header
      className="flex items-center justify-between px-5 shrink-0 relative"
      style={{
        height: "var(--topbar-height)",
        borderBottom: "1px solid var(--border)",
        background: "var(--bg-surface)",
        zIndex: 30,
      }}
    >
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm min-w-0">
        {breadcrumbs.map((crumb, i) => (
          <span key={crumb.href} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && (
              <ChevronRight
                size={13}
                style={{ color: "var(--text-muted)" }}
                className="shrink-0"
              />
            )}
            {i === breadcrumbs.length - 1 ? (
              <span
                className="font-semibold truncate"
                style={{
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-syne)",
                }}
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="transition-colors hover:text-white truncate"
                style={{ color: "var(--text-secondary)" }}
              >
                {crumb.label}
              </Link>
            )}
          </span>
        ))}
      </nav>

      {/* Right actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Search */}
        <button
          onClick={() => openModal("commandPalette")}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all hover:bg-white/5"
          style={{
            color: "var(--text-secondary)",
            border: "1px solid var(--border)",
            background: "var(--bg-card)",
          }}
        >
          <Search size={14} />
          <span className="hidden sm:inline">Search</span>
          <kbd
            className="hidden sm:inline px-1.5 py-0.5 rounded text-xs"
            style={{
              background: "rgba(255,255,255,0.06)",
              color: "var(--text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            ⌘K
          </kbd>
        </button>

        {/* Notifications */}
        <button
          className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:bg-white/5"
          style={{ border: "1px solid var(--border)" }}
          aria-label="Notifications"
        >
          <Bell size={16} style={{ color: "var(--text-secondary)" }} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ background: "var(--color-health)" }}
          />
        </button>

        {/* Quick Add */}
        <div className="relative">
          <button
            onClick={() => setQuickAddOpen((v) => !v)}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:bg-white/5"
            style={{
              border: "1px solid var(--color-tasks)",
              color: "var(--color-tasks)",
            }}
            aria-label="Quick add"
          >
            <Plus size={18} />
          </button>

          <AnimatePresence>
            {quickAddOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setQuickAddOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: 4, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.95 }}
                  transition={{ duration: 0.1 }}
                  className="absolute right-0 top-11 z-50 rounded-xl overflow-hidden"
                  style={{
                    background: "var(--bg-elevated, #1a2332)",
                    border: "1px solid var(--border-active)",
                    minWidth: 180,
                    boxShadow: "var(--shadow-lg)",
                  }}
                >
                  {QUICK_ADD_ITEMS.map((item) => (
                    <button
                      key={item.action}
                      onClick={() => {
                        openModal(
                          item.action as
                            | "addTask"
                            | "addExpense"
                            | "addNote"
                            | "addContact",
                        );
                        setQuickAddOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors hover:bg-white/5"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <span>{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
