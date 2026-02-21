"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useUIStore, type ModuleKey } from "@/lib/stores/uiStore";
import { cn } from "@/lib/utils";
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
  ChevronLeft,
  ChevronRight,
  Mail,
  Search,
  Folder,
  InboxIcon,
} from "lucide-react";

const NAV_ITEMS: {
  key: ModuleKey;
  label: string;
  icon: React.ElementType;
  href: string;
  color: string;
}[] = [
  {
    key: "command-center",
    label: "Command Center",
    icon: LayoutDashboard,
    href: "/",
    color: "var(--text-primary)",
  },
  {
    key: "finances",
    label: "Finances",
    icon: DollarSign,
    href: "/finances",
    color: "var(--color-finance)",
  },
  {
    key: "tasks",
    label: "Tasks",
    icon: CheckSquare,
    href: "/tasks",
    color: "var(--color-tasks)",
  },
  {
    key: "goals",
    label: "Goals",
    icon: Target,
    href: "/goals",
    color: "var(--color-goals)",
  },
  {
    key: "calendar",
    label: "Calendar",
    icon: Calendar,
    href: "/calendar",
    color: "var(--color-calendar)",
  },
  {
    key: "crm",
    label: "CRM",
    icon: Users,
    href: "/crm",
    color: "var(--color-crm)",
  },
  {
    key: "notes",
    label: "Notes",
    icon: FileText,
    href: "/notes",
    color: "var(--color-notes)",
  },
  {
    key: "health",
    label: "Health",
    icon: Heart,
    href: "/health",
    color: "var(--color-health)",
  },
  {
    key: "intel",
    label: "Business Intel",
    icon: BarChart3,
    href: "/business-intel",
    color: "var(--color-intel)",
  },
  {
    key: "ai-assistant",
    label: "AI Assistant",
    icon: Bot,
    href: "/ai-assistant",
    color: "var(--color-ai)",
  },
  {
    key: "automations",
    label: "Automations",
    icon: Zap,
    href: "/automations",
    color: "var(--color-automation)",
  },
  {
    key: "cold-email",
    label: "Cold Email",
    icon: Mail,
    href: "/cold-email",
    color: "#f97316",
  },
  {
    key: "inbox",
    label: "Inbox",
    icon: InboxIcon,
    href: "/crm/inbox",
    color: "var(--color-crm)",
  },
  {
    key: "files",
    label: "Files",
    icon: Folder,
    href: "/files",
    color: "var(--color-files, #10b981)",
  },
  {
    key: "search",
    label: "Search",
    icon: Search,
    href: "/search",
    color: "var(--text-secondary)",
  },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, setActiveModule, activeModule } =
    useUIStore();
  const pathname = usePathname();

  useEffect(() => {
    const found = NAV_ITEMS.find((item) => {
      if (item.href === "/") return pathname === "/";
      return pathname.startsWith(item.href);
    });
    if (found) setActiveModule(found.key);
  }, [pathname, setActiveModule]);

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 64 : 280 }}
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className="relative flex flex-col h-full overflow-hidden"
      style={{
        background: "var(--bg-surface)",
        borderRight: "1px solid var(--border)",
        zIndex: 40,
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center h-[60px] shrink-0 px-4 overflow-hidden"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <motion.div
          animate={{ opacity: 1 }}
          className="flex items-center gap-3 min-w-0"
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm font-bold"
            style={{
              background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)",
              color: "#fff",
              fontFamily: "var(--font-syne)",
            }}
          >
            A
          </div>
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="font-bold text-base tracking-tight whitespace-nowrap"
                style={{
                  fontFamily: "var(--font-syne)",
                  color: "var(--text-primary)",
                }}
              >
                APEX OS
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeModule === item.key;
            const Icon = item.icon;
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={cn(
                    "group flex items-center gap-3 px-2 py-2 rounded-lg transition-all duration-150 relative overflow-hidden",
                    "hover:bg-white/5",
                    isActive && "bg-white/6",
                  )}
                  style={{ minHeight: 40 }}
                >
                  {/* Active indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full"
                      style={{ background: item.color }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 30,
                      }}
                    />
                  )}

                  <Icon
                    size={18}
                    className="shrink-0 transition-colors duration-150"
                    style={{
                      color: isActive ? item.color : "var(--text-secondary)",
                    }}
                  />

                  <AnimatePresence>
                    {!sidebarCollapsed && (
                      <motion.span
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -8 }}
                        transition={{ duration: 0.12 }}
                        className="text-sm whitespace-nowrap truncate"
                        style={{
                          color: isActive
                            ? "var(--text-primary)"
                            : "var(--text-secondary)",
                          fontWeight: isActive ? 500 : 400,
                        }}
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom section */}
      <div
        className="shrink-0 px-2 py-3 space-y-0.5"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        <Link
          href="/settings"
          title={sidebarCollapsed ? "Settings" : undefined}
          className="flex items-center gap-3 px-2 py-2 rounded-lg transition-all hover:bg-white/5"
          style={{ minHeight: 40 }}
        >
          <Settings
            size={18}
            style={{ color: "var(--text-secondary)" }}
            className="shrink-0"
          />
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm"
                style={{ color: "var(--text-secondary)" }}
              >
                Settings
              </motion.span>
            )}
          </AnimatePresence>
        </Link>

        {/* Collapse toggle */}
        <button
          onClick={toggleSidebar}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="w-full flex items-center gap-3 px-2 py-2 rounded-lg transition-all hover:bg-white/5"
          style={{ minHeight: 40 }}
        >
          {sidebarCollapsed ? (
            <ChevronRight
              size={18}
              style={{ color: "var(--text-secondary)" }}
            />
          ) : (
            <>
              <ChevronLeft
                size={18}
                style={{ color: "var(--text-secondary)" }}
              />
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm"
                style={{ color: "var(--text-secondary)" }}
              >
                Collapse
              </motion.span>
            </>
          )}
        </button>
      </div>
    </motion.aside>
  );
}
