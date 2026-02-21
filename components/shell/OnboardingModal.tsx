"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle,
  ArrowRight,
  X,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

const supabase = createClient();

const STEPS = [
  {
    id: "welcome",
    title: "Welcome to APEX OS",
    subtitle: "Your unified personal and business operating system.",
    emoji: "🚀",
    description:
      "APEX OS brings together 9 modules — tasks, finances, CRM, goals, calendar, notes, health, AI, and automations — into one seamless workspace.",
    action: "Get Started",
  },
  {
    id: "profile",
    title: "Tell us about yourself",
    subtitle: "Personalize your APEX OS experience.",
    emoji: "👋",
    fields: ["name", "role"],
    action: "Continue",
  },
  {
    id: "modules",
    title: "What matters most to you?",
    subtitle: "Select your primary focus areas.",
    emoji: "🎯",
    modules: [
      { key: "tasks", label: "Tasks & Projects", icon: "✅" },
      { key: "finances", label: "Finance Tracking", icon: "💰" },
      { key: "crm", label: "Client Relations", icon: "🤝" },
      { key: "goals", label: "Goals & Habits", icon: "🎯" },
      { key: "health", label: "Health Tracking", icon: "❤️" },
      { key: "notes", label: "Notes & Knowledge", icon: "📝" },
    ],
    action: "Continue",
  },
  {
    id: "ai",
    title: "Meet APEX AI",
    subtitle: "Your context-aware AI co-pilot.",
    emoji: "🤖",
    description:
      "APEX AI reads your tasks, goals, finances, and CRM context before every response — so it gives you advice that actually matters to your situation.",
    action: "Let's go!",
  },
];

interface OnboardingModalProps {
  onComplete: () => void;
  onSkip: () => void;
}

export function OnboardingModal({ onComplete, onSkip }: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [selectedModules, setSelectedModules] = useState<string[]>([
    "tasks",
    "goals",
  ]);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const currentStep = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const progress = ((step + 1) / STEPS.length) * 100;

  function toggleModule(key: string) {
    setSelectedModules((m) =>
      m.includes(key) ? m.filter((k) => k !== key) : [...m, key],
    );
  }

  async function handleNext() {
    if (step === 1 && name.trim()) {
      // Save profile name
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user && name.trim()) {
        setSaving(true);
        await supabase
          .from("profiles")
          .upsert({
            id: user.id,
            full_name: name.trim(),
            username: role.trim() || null,
          } as any);
        setSaving(false);
      }
    }
    if (isLast) {
      onComplete();
    } else {
      setStep((s) => s + 1);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0"
        style={{ background: "rgba(5,8,16,0.85)", backdropFilter: "blur(8px)" }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative z-10 w-full max-w-lg rounded-3xl overflow-hidden"
        style={{
          background: "var(--bg-elevated, #1a2332)",
          border: "1px solid var(--border-active)",
          boxShadow: "var(--shadow-xl)",
        }}
      >
        {/* Progress bar */}
        <div
          className="absolute top-0 left-0 right-0 h-0.5 z-10"
          style={{ background: "rgba(255,255,255,0.05)" }}
        >
          <motion.div
            className="h-full"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4 }}
            style={{ background: "linear-gradient(90deg, #3b82f6, #8b5cf6)" }}
          />
        </div>

        {/* Skip button */}
        <button
          onClick={onSkip}
          className="absolute top-4 right-4 z-10 text-xs px-2.5 py-1 rounded-lg"
          style={{
            color: "var(--text-muted)",
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--border)",
          }}
        >
          Skip
        </button>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="p-8"
          >
            {/* Step header */}
            <div className="text-4xl mb-4 text-center">{currentStep.emoji}</div>
            <h2
              className="text-xl font-bold text-center mb-1"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              {currentStep.title}
            </h2>
            <p
              className="text-sm text-center mb-6"
              style={{ color: "var(--text-secondary)" }}
            >
              {currentStep.subtitle}
            </p>

            {/* Step content */}
            {currentStep.description && (
              <div
                className="p-4 rounded-2xl mb-6"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {currentStep.description}
                </p>
              </div>
            )}

            {currentStep.fields && (
              <div className="space-y-3 mb-6">
                <div>
                  <label
                    className="text-xs mb-1 block"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Your name *
                  </label>
                  <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                    style={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border)",
                      color: "var(--text-primary)",
                    }}
                    onFocus={(e) => (e.target.style.borderColor = "#8b5cf6")}
                    onBlur={(e) =>
                      (e.target.style.borderColor = "var(--border)")
                    }
                  />
                </div>
                <div>
                  <label
                    className="text-xs mb-1 block"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Your role (optional)
                  </label>
                  <input
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Solo AI Entrepreneur"
                    className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                    style={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              </div>
            )}

            {currentStep.modules && (
              <div className="grid grid-cols-3 gap-2 mb-6">
                {currentStep.modules.map((m) => (
                  <button
                    key={m.key}
                    onClick={() => toggleModule(m.key)}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl text-xs font-medium transition-all"
                    style={{
                      background: selectedModules.includes(m.key)
                        ? "rgba(139,92,246,0.12)"
                        : "var(--bg-surface)",
                      border: `1px solid ${selectedModules.includes(m.key) ? "var(--color-ai)" : "var(--border)"}`,
                      color: selectedModules.includes(m.key)
                        ? "var(--color-ai)"
                        : "var(--text-secondary)",
                    }}
                  >
                    <span className="text-2xl">{m.icon}</span>
                    {m.label}
                    {selectedModules.includes(m.key) && (
                      <CheckCircle
                        size={12}
                        style={{ color: "var(--color-ai)" }}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Step indicator dots */}
            <div className="flex justify-center gap-1.5 mb-6">
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className="rounded-full transition-all"
                  style={{
                    width: i === step ? 20 : 6,
                    height: 6,
                    background:
                      i === step
                        ? "var(--color-ai)"
                        : i < step
                          ? "rgba(139,92,246,0.4)"
                          : "rgba(255,255,255,0.1)",
                  }}
                />
              ))}
            </div>

            {/* CTA button */}
            <button
              onClick={handleNext}
              disabled={saving || (step === 1 && !name.trim())}
              className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-all active:scale-[0.98]"
              style={{
                background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)",
                color: "#fff",
              }}
            >
              {saving && <Loader2 size={15} className="animate-spin" />}
              {currentStep.action}
              {!isLast && !saving && <ArrowRight size={15} />}
            </button>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
