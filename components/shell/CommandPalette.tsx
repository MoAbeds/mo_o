"use client";

import { useEffect, useCallback, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { motion, AnimatePresence } from "framer-motion";
import { useUIStore } from "@/lib/stores/uiStore";
import {
  LayoutDashboard,
  DollarSign,
  CheckSquare,
  Target,
  Calendar,
  Users,
  FileText,
  Heart,
  BarChart3,
  Bot,
  Zap,
  Settings,
  ArrowRight,
  Plus,
  Search,
  Clock,
  Loader2,
  Briefcase,
} from "lucide-react";

const NAV_SHORTCUTS = [
  { label: "Command Center", icon: LayoutDashboard, href: "/" },
  { label: "Finances", icon: DollarSign, href: "/finances" },
  { label: "Tasks", icon: CheckSquare, href: "/tasks" },
  { label: "Goals", icon: Target, href: "/goals" },
  { label: "Calendar", icon: Calendar, href: "/calendar" },
  { label: "CRM", icon: Users, href: "/crm" },
  { label: "Notes", icon: FileText, href: "/notes" },
  { label: "Health", icon: Heart, href: "/health" },
  { label: "Business Intel", icon: BarChart3, href: "/business-intel" },
  { label: "AI Assistant", icon: Bot, href: "/ai-assistant" },
  { label: "Automations", icon: Zap, href: "/automations" },
  { label: "Settings", icon: Settings, href: "/settings" },
];

const QUICK_ACTIONS = [
  { label: "New Task", icon: Plus, action: "addTask" },
  { label: "Log Expense", icon: Plus, action: "addExpense" },
  { label: "New Note", icon: Plus, action: "addNote" },
  { label: "Add Contact", icon: Plus, action: "addContact" },
];

export function CommandPalette() {
  const { modals, closeModal, openModal } = useUIStore();
  const isOpen = modals.commandPalette;
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceTimeout = useRef<NodeJS.Timeout>(undefined);

  // Fetch recent searches on open
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setResults([]);
      fetch("/api/search/recent")
        .then((res) => res.json())
        .then((data) => Array.isArray(data) && setRecentSearches(data))
        .catch((err) => console.error("Failed to load recent searches", err));
    }
  }, [isOpen]);

  // Handle debounced search
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);

    debounceTimeout.current = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.results) {
            setResults(data.results);
          } else if (Array.isArray(data)) {
            setResults(data); // Support legacy return format if needed
          }
          setLoading(false);
        })
        .catch((err) => {
          console.error("Search failed", err);
          setLoading(false);
        });
    }, 300);

    return () => {
      if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, [query]);

  // ⌘K / Ctrl+K handler
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (isOpen) closeModal("commandPalette");
        else openModal("commandPalette");
      }
      if (e.key === "Escape" && isOpen) {
        closeModal("commandPalette");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, closeModal, openModal]);

  const handleSelect = useCallback(
    (href?: string, action?: string) => {
      closeModal("commandPalette");
      if (href) router.push(href);
      if (action)
        openModal(
          action as "addTask" | "addExpense" | "addNote" | "addContact",
        );
    },
    [closeModal, router, openModal],
  );

  const handleRecentSelect = (q: string) => {
    setQuery(q);
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case "note":
        return <FileText size={15} className="text-blue-400" />;
      case "task":
        return <CheckSquare size={15} className="text-emerald-400" />;
      case "contact":
        return <Users size={15} className="text-purple-400" />;
      case "deal":
        return <Briefcase size={15} className="text-amber-400" />;
      case "goal":
        return <Target size={15} className="text-rose-400" />;
      case "event":
        return <Calendar size={15} className="text-indigo-400" />;
      default:
        return <Search size={15} className="text-gray-400" />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[100]"
            style={{
              background: "rgba(5,8,16,0.75)",
              backdropFilter: "blur(4px)",
            }}
            onClick={() => closeModal("commandPalette")}
          />

          {/* Palette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -16 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed left-1/2 z-[101] w-full max-w-[620px] overflow-hidden rounded-2xl"
            style={{
              top: "20%",
              transform: "translateX(-50%)",
              translateX: "-50%",
              background: "var(--bg-elevated, #1a2332)",
              border: "1px solid var(--border-active)",
              boxShadow: "0 24px 80px rgba(0,0,0,0.8)",
              maxHeight: "60vh",
            }}
          >
            <Command
              className="flex flex-col h-full"
              style={{ background: "transparent" }}
              shouldFilter
              loop
            >
              {/* Search input */}
              <div
                className="flex items-center gap-3 px-4"
                style={{ borderBottom: "1px solid var(--border)", height: 52 }}
              >
                <Search
                  size={16}
                  style={{ color: "var(--text-secondary)" }}
                  className="shrink-0"
                />
                <Command.Input
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Search anywhere, navigate, or take action…"
                  className="flex-1 bg-transparent outline-none text-sm placeholder:text-[var(--text-secondary)]"
                  style={{
                    color: "var(--text-primary)",
                    fontFamily: "var(--font-dm-sans)",
                  }}
                />
                {loading ? (
                  <Loader2
                    size={16}
                    className="animate-spin text-gray-500 mr-2 shrink-0"
                  />
                ) : null}
                <kbd
                  className="hidden sm:flex items-center px-1.5 py-0.5 rounded text-xs shrink-0"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-mono)",
                    border: "1px solid var(--border)",
                  }}
                >
                  ESC
                </kbd>
              </div>

              {/* Results */}
              <Command.List
                className="overflow-y-auto flex-1 p-2"
                style={{ maxHeight: "calc(60vh - 56px)" }}
              >
                <Command.Empty
                  className="py-8 text-center text-sm"
                  style={{ color: "var(--text-muted)" }}
                >
                  No results found.
                </Command.Empty>

                {/* Recent Searches (only show when query is empty) */}
                {!query && recentSearches.length > 0 && (
                  <Command.Group heading="Recent Searches" className="mb-2">
                    <div
                      className="text-xs font-semibold px-2 py-1.5 uppercase tracking-wider mb-1"
                      style={{
                        color: "var(--text-muted)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      Recent
                    </div>
                    {recentSearches.map((q) => (
                      <Command.Item
                        key={`recent-${q}`}
                        value={q}
                        onSelect={() => handleRecentSelect(q)}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors"
                        style={{ color: "var(--text-primary)" }}
                      >
                        <Clock
                          size={15}
                          style={{ color: "var(--text-secondary)" }}
                        />
                        <span className="text-sm">{q}</span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {/* Dynamic API Results */}
                {query.trim().length >= 2 && results.length > 0 && (
                  <Command.Group heading="Search Results" className="mb-2">
                    <div
                      className="text-xs font-semibold px-2 py-1.5 uppercase tracking-wider mb-1"
                      style={{
                        color: "var(--text-muted)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      Results
                    </div>
                    {results.map((item) => (
                      <Command.Item
                        key={`${item.type}-${item.id}`}
                        value={`${item.title} ${item.subtitle || ""}`}
                        onSelect={() => handleSelect(item.url || item.href)}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {getIconForType(item.type)}
                        <div className="flex flex-col flex-1 overflow-hidden">
                          <span className="text-sm truncate">{item.title}</span>
                          {item.subtitle &&
                            (item.type === "note" ? (
                              <span
                                className="text-xs truncate"
                                style={{ color: "var(--text-secondary)" }}
                                dangerouslySetInnerHTML={{
                                  __html: item.subtitle,
                                }}
                              />
                            ) : (
                              <span
                                className="text-xs truncate"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                {item.subtitle}
                              </span>
                            ))}
                        </div>
                        <ArrowRight
                          size={13}
                          className="ml-auto shrink-0"
                          style={{ color: "var(--text-muted)" }}
                        />
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {/* Default Navigation Links (hide when actively searching API results) */}
                {!query && (
                  <Command.Group heading="Navigate" className="mb-2">
                    <div
                      className="text-xs font-semibold px-2 py-1.5 uppercase tracking-wider mb-1"
                      style={{
                        color: "var(--text-muted)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      Navigate
                    </div>
                    {NAV_SHORTCUTS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Command.Item
                          key={item.href}
                          value={item.label}
                          onSelect={() => handleSelect(item.href)}
                          className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <Icon
                            size={15}
                            style={{ color: "var(--text-secondary)" }}
                          />
                          <span className="text-sm">{item.label}</span>
                        </Command.Item>
                      );
                    })}
                  </Command.Group>
                )}

                {/* Quick Actions (hide when actively searching) */}
                {!query && (
                  <Command.Group>
                    <div
                      className="text-xs font-semibold px-2 py-1.5 uppercase tracking-wider mb-1 mt-2"
                      style={{
                        color: "var(--text-muted)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      Quick Actions
                    </div>
                    {QUICK_ACTIONS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Command.Item
                          key={item.action}
                          value={item.label}
                          onSelect={() => handleSelect(undefined, item.action)}
                          className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <Icon
                            size={15}
                            style={{ color: "var(--color-tasks)" }}
                          />
                          <span className="text-sm">{item.label}</span>
                        </Command.Item>
                      );
                    })}
                  </Command.Group>
                )}
              </Command.List>
            </Command>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
