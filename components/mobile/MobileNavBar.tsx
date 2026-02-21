"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CheckSquare, Users, DollarSign, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { QuickAddSheet } from "./QuickAddSheet";

export function MobileNavBar() {
  const pathname = usePathname();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const navItems = [
    { href: "/", icon: Home, label: "Home" },
    { href: "/tasks", icon: CheckSquare, label: "Tasks" },
    { href: "spacer", icon: null, label: "" }, // Space for FAB
    { href: "/crm", icon: Users, label: "CRM" },
    { href: "/finances", icon: DollarSign, label: "Finances" },
  ];

  return (
    <>
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-elevated)] border-t border-[var(--border)] pb-safe-area shadow-[0_-4px_20px_rgba(0,0,0,0.2)]">
        <nav className="flex items-center justify-around h-16 px-2 relative">
          {navItems.map((item, i) => {
            if (item.href === "spacer") {
              return <div key="spacer" className="w-16" />;
            }

            const Icon = item.icon as any;
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                  isActive
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]",
                )}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-[10px] font-medium tracking-wide">
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Floating Action Button (FAB) */}
          <div className="absolute left-1/2 -top-6 -translate-x-1/2">
            <button
              onClick={() => setIsAddOpen(true)}
              className="w-14 h-14 bg-indigo-500 rounded-full flex items-center justify-center text-white shadow-xl hover:bg-indigo-400 hover:scale-105 active:scale-95 transition-all"
            >
              <Plus size={28} />
            </button>
          </div>
        </nav>
      </div>

      <QuickAddSheet open={isAddOpen} onOpenChange={setIsAddOpen} />
    </>
  );
}
