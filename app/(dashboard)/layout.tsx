"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { OnboardingModal } from "@/components/shell/OnboardingModal";
import { QuickVoiceModal } from "@/components/voice/QuickVoiceModal";
import { MobileNavBar } from "@/components/mobile/MobileNavBar";
import { useUIStore } from "@/lib/stores/uiStore";

const ONBOARDING_KEY = "apex_onboarding_done";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { sidebarCollapsed } = useUIStore();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const done = localStorage.getItem(ONBOARDING_KEY);
      if (!done) setShowOnboarding(true);
    }
  }, []);

  function completeOnboarding() {
    localStorage.setItem(ONBOARDING_KEY, "1");
    setShowOnboarding(false);
  }

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ background: "var(--bg-base)" }}
    >
      {/* Sidebar (Hidden on Mobile) */}
      <div
        className="hidden md:block h-full shrink-0 transition-all duration-[250ms]"
        style={{ width: sidebarCollapsed ? "64px" : "280px" }}
      >
        <Sidebar />
      </div>

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-auto relative" style={{ zIndex: 1 }}>
          {children}
        </main>
      </div>

      {/* Global overlays */}
      <CommandPalette />
      <QuickVoiceModal />
      <MobileNavBar />

      {/* First-run onboarding */}
      {showOnboarding && (
        <OnboardingModal
          onComplete={completeOnboarding}
          onSkip={completeOnboarding}
        />
      )}
    </div>
  );
}
