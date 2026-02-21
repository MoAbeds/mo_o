"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Loader2, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/lib/hooks/useDebounce";

interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  icon: string;
}

const TYPE_COLORS: Record<string, string> = {
  task: "var(--color-tasks)",
  note: "var(--color-notes)",
  contact: "var(--color-crm)",
  goal: "var(--color-goals)",
  deal: "var(--color-finance)",
  event: "var(--color-calendar)",
};

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 240);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setResults([]);
      return;
    }
    setIsLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`)
      .then((r) => r.json())
      .then((data) => {
        setResults(data);
        setActiveIdx(0);
      })
      .finally(() => setIsLoading(false));
  }, [debouncedQuery]);

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, results.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    }
    if (e.key === "Enter" && results[activeIdx]) {
      router.push(results[activeIdx].href);
    }
  }

  const typeLabel = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

  // Group by type
  const grouped = results.reduce(
    (acc, r) => {
      (acc[r.type] ??= []).push(r);
      return acc;
    },
    {} as Record<string, SearchResult[]>,
  );

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* Hero search bar */}
      <div
        className="px-8 py-8 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <h1
          className="text-2xl font-bold mb-5"
          style={{
            fontFamily: "var(--font-syne)",
            color: "var(--text-primary)",
          }}
        >
          Universal Search
        </h1>
        <div
          className="flex items-center gap-3 px-5 py-3.5 rounded-2xl transition-all"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-active)",
          }}
        >
          {isLoading ? (
            <Loader2
              size={20}
              className="animate-spin shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          ) : (
            <Search
              size={20}
              className="shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Search tasks, notes, contacts, goals, deals…"
            className="flex-1 bg-transparent text-base outline-none"
            style={{
              color: "var(--text-primary)",
              fontFamily: "var(--font-dm-sans)",
            }}
          />
          {query && (
            <kbd
              className="text-xs px-2 py-0.5 rounded-md shrink-0"
              style={{
                background: "rgba(255,255,255,0.06)",
                color: "var(--text-muted)",
                fontFamily: "var(--font-dm-mono)",
              }}
            >
              ↵ open
            </kbd>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-auto px-8 py-5">
        {!query && (
          <div
            className="text-center py-20"
            style={{ color: "var(--text-muted)" }}
          >
            <Search size={40} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm">
              Start typing to search across all 8 modules
            </p>
          </div>
        )}

        {query && !isLoading && results.length === 0 && query.length >= 2 && (
          <div
            className="text-center py-16"
            style={{ color: "var(--text-muted)" }}
          >
            No results for &ldquo;
            <span style={{ color: "var(--text-primary)" }}>{query}</span>&rdquo;
          </div>
        )}

        {Object.entries(grouped).map(([type, items]) => (
          <div key={type} className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <div
                className="w-2 h-2 rounded-full"
                style={{ background: TYPE_COLORS[type] ?? "var(--text-muted)" }}
              />
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{
                  color: TYPE_COLORS[type] ?? "var(--text-muted)",
                  fontFamily: "var(--font-dm-mono)",
                }}
              >
                {typeLabel(type)}s
              </span>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                ({items.length})
              </span>
            </div>
            <div className="space-y-1.5">
              {items.map((r, i) => {
                const globalIdx = results.indexOf(r);
                return (
                  <motion.button
                    key={r.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => router.push(r.href)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all group",
                      activeIdx === globalIdx && "ring-1",
                    )}
                    style={{
                      background:
                        activeIdx === globalIdx
                          ? `${TYPE_COLORS[type]}12`
                          : "var(--bg-card)",
                      border: `1px solid ${activeIdx === globalIdx ? TYPE_COLORS[type] : "var(--border)"}`,
                    }}
                    onMouseEnter={() => setActiveIdx(globalIdx)}
                  >
                    <span className="text-xl shrink-0">{r.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div
                        className="text-sm font-medium truncate"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {r.title}
                      </div>
                      {r.subtitle && (
                        <div
                          className="text-xs mt-0.5 truncate"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {r.subtitle}
                        </div>
                      )}
                    </div>
                    <ArrowRight
                      size={14}
                      className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{
                        color: TYPE_COLORS[type] ?? "var(--text-muted)",
                      }}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
