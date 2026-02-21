"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  User,
  Bell,
  Shield,
  CreditCard,
  Palette,
  Globe,
  Key,
  Loader2,
  CheckCircle,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { useUIStore } from "@/lib/stores/uiStore";
import type { Profile } from "@/types/database";

const supabase = createClient();

const NAV_SECTIONS = [
  { key: "profile", label: "Profile", icon: User, color: "var(--color-tasks)" },
  {
    key: "notifications",
    label: "Notifications",
    icon: Bell,
    color: "var(--color-goals)",
  },
  {
    key: "appearance",
    label: "Appearance",
    icon: Palette,
    color: "var(--color-ai)",
  },
  {
    key: "integrations",
    label: "Integrations",
    icon: Globe,
    color: "var(--color-crm)",
  },
  {
    key: "security",
    label: "Security",
    icon: Shield,
    color: "var(--color-health)",
  },
  {
    key: "billing",
    label: "Plan & Billing",
    icon: CreditCard,
    color: "var(--color-finance)",
  },
];

// ─── Input primitive ──────────────────────────────────────────────────────────
function FormInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label
        className="text-xs mb-1.5 block"
        style={{ color: "var(--text-secondary)" }}
      >
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all"
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border)",
          color: "var(--text-primary)",
        }}
        onFocus={(e) => (e.target.style.borderColor = "var(--color-tasks)")}
        onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
      />
    </div>
  );
}

// ─── Toggle switch ────────────────────────────────────────────────────────────
function Toggle({
  checked,
  onChange,
  label,
  sub,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  sub?: string;
}) {
  return (
    <div
      className="flex items-center justify-between py-3"
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      <div>
        <div className="text-sm" style={{ color: "var(--text-primary)" }}>
          {label}
        </div>
        {sub && (
          <div
            className="text-xs mt-0.5"
            style={{ color: "var(--text-secondary)" }}
          >
            {sub}
          </div>
        )}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className="relative w-11 h-6 rounded-full transition-all shrink-0"
        style={{
          background: checked ? "var(--color-tasks)" : "rgba(255,255,255,0.1)",
        }}
      >
        <div
          className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform"
          style={{ transform: checked ? "translateX(20px)" : "translateX(0)" }}
        />
      </button>
    </div>
  );
}

// ─── Profile section ──────────────────────────────────────────────────────────
function ProfileSection({
  profile,
  onSave,
}: {
  profile: Partial<Profile>;
  onSave: (p: Partial<Profile>) => void;
}) {
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [username, setUsername] = useState(profile.username ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    await onSave({ full_name: fullName, username, bio });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const initials =
    fullName
      .split(" ")
      .map((w) => w[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";

  return (
    <div className="space-y-5">
      {/* Avatar */}
      <div className="flex items-center gap-4">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold"
          style={{
            background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)",
            color: "#fff",
          }}
        >
          {initials}
        </div>
        <div>
          <div
            className="text-sm font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            {fullName || "Your Name"}
          </div>
          <div
            className="text-xs mt-0.5"
            style={{ color: "var(--text-secondary)" }}
          >
            APEX OS Member
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormInput
          label="Full Name"
          value={fullName}
          onChange={setFullName}
          placeholder="Jane Doe"
        />
        <FormInput
          label="Username"
          value={username}
          onChange={setUsername}
          placeholder="janedoe"
        />
      </div>
      <FormInput
        label="Short bio"
        value={bio}
        onChange={setBio}
        placeholder="Solo AI entrepreneur…"
      />

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 transition-all active:scale-[0.98]"
        style={{ background: "var(--color-tasks)", color: "#fff" }}
      >
        {saving ? (
          <Loader2 size={14} className="animate-spin" />
        ) : saved ? (
          <CheckCircle size={14} />
        ) : null}
        {saved ? "Saved!" : "Save Profile"}
      </button>
    </div>
  );
}

// ─── Notifications section ────────────────────────────────────────────────────
function NotificationsSection() {
  return <NotificationSettings />;
}

// ─── Appearance section ───────────────────────────────────────────────────────
function AppearanceSection() {
  const [density, setDensity] = useState("comfort");
  const [accent, setAccent] = useState("blue-purple");

  const ACCENTS = [
    {
      id: "blue-purple",
      label: "APEX Default",
      grad: "linear-gradient(135deg,#3b82f6,#8b5cf6)",
    },
    {
      id: "cyan-blue",
      label: "Ocean",
      grad: "linear-gradient(135deg,#06b6d4,#3b82f6)",
    },
    {
      id: "green-cyan",
      label: "Emerald",
      grad: "linear-gradient(135deg,#10b981,#06b6d4)",
    },
    {
      id: "pink-purple",
      label: "Neon",
      grad: "linear-gradient(135deg,#ec4899,#8b5cf6)",
    },
    {
      id: "orange-red",
      label: "Ember",
      grad: "linear-gradient(135deg,#f97316,#ef4444)",
    },
  ];

  const { language, setLanguage } = useUIStore();

  return (
    <div className="space-y-6">
      <div>
        <div
          className="text-sm font-semibold mb-3"
          style={{ color: "var(--text-primary)" }}
        >
          Accent Color
        </div>
        <div className="flex gap-3 flex-wrap">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              onClick={() => setAccent(a.id)}
              className="flex flex-col items-center gap-2"
            >
              <div
                className="w-10 h-10 rounded-xl transition-all"
                style={{
                  background: a.grad,
                  boxShadow:
                    accent === a.id
                      ? `0 0 0 3px rgba(255,255,255,0.3)`
                      : "none",
                }}
              />
              <span
                className="text-[11px]"
                style={{
                  color:
                    accent === a.id
                      ? "var(--text-primary)"
                      : "var(--text-muted)",
                }}
              >
                {a.label}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <div
          className="text-sm font-semibold mb-3"
          style={{ color: "var(--text-primary)" }}
        >
          Density
        </div>
        <div className="flex gap-2">
          {[
            { id: "compact", label: "Compact" },
            { id: "comfort", label: "Comfortable" },
            { id: "spacious", label: "Spacious" },
          ].map((d) => (
            <button
              key={d.id}
              onClick={() => setDensity(d.id)}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
              style={{
                background:
                  density === d.id ? "var(--color-ai)" : "var(--bg-surface)",
                color: density === d.id ? "#fff" : "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div
          className="text-sm font-semibold mb-3"
          style={{ color: "var(--text-primary)" }}
        >
          Language & Region
        </div>
        <div className="flex gap-2">
          {[
            { id: "en", label: "English" },
            { id: "ar", label: "العربية (Arabic)" },
          ].map((l) => (
            <button
              key={l.id}
              onClick={() => setLanguage(l.id as any)}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
              style={{
                background:
                  language === l.id ? "var(--color-ai)" : "var(--bg-surface)",
                color: language === l.id ? "#fff" : "var(--text-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Integrations section ─────────────────────────────────────────────────────
function IntegrationsSection() {
  const integrations = [
    {
      id: "google_cal",
      name: "Google Calendar",
      icon: "📅",
      description: "Sync events bidirectionally",
      connected: false,
    },
    {
      id: "notion",
      name: "Notion",
      icon: "📓",
      description: "Import notes from Notion",
      connected: false,
    },
    {
      id: "stripe",
      name: "Stripe",
      icon: "💳",
      description: "Auto-import revenue data",
      connected: false,
    },
    {
      id: "slack",
      name: "Slack",
      icon: "💬",
      description: "Receive APEX notifications",
      connected: false,
    },
    {
      id: "make",
      name: "Make (Integromat)",
      icon: "⚙️",
      description: "Automate with webhooks",
      connected: false,
    },
    {
      id: "zapier",
      name: "Zapier",
      icon: "⚡",
      description: "Connect 5000+ apps",
      connected: false,
    },
  ];

  return (
    <div className="space-y-2">
      {integrations.map((int) => (
        <div
          key={int.id}
          className="flex items-center gap-4 p-4 rounded-xl"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
          }}
        >
          <span className="text-2xl shrink-0">{int.icon}</span>
          <div className="flex-1 min-w-0">
            <div
              className="text-sm font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              {int.name}
            </div>
            <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {int.description}
            </div>
          </div>
          <button
            className="px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all"
            style={{
              background: int.connected
                ? "rgba(16,185,129,0.12)"
                : "var(--bg-surface)",
              color: int.connected
                ? "var(--color-finance)"
                : "var(--text-secondary)",
              border: "1px solid var(--border)",
            }}
          >
            {int.connected ? "Connected" : "Connect"}
          </button>
        </div>
      ))}
    </div>
  );
}

// ─── Security section ─────────────────────────────────────────────────────────
function SecuritySection({ email }: { email?: string }) {
  return (
    <div className="space-y-4">
      <div
        className="p-4 rounded-xl"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
        }}
      >
        <div
          className="text-xs font-semibold uppercase tracking-wider mb-3"
          style={{
            color: "var(--text-muted)",
            fontFamily: "var(--font-dm-mono)",
          }}
        >
          Account
        </div>
        <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Email:{" "}
          <span style={{ color: "var(--text-primary)" }}>{email ?? "—"}</span>
        </div>
        <div className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
          Authentication via Supabase Auth
        </div>
      </div>
      <div>
        <label
          className="text-xs mb-1.5 block"
          style={{ color: "var(--text-secondary)" }}
        >
          New password
        </label>
        <input
          type="password"
          placeholder="••••••••"
          className="w-full px-4 py-2.5 rounded-xl text-sm outline-none mb-3"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)",
          }}
        />
        <button
          className="px-5 py-2.5 rounded-xl text-sm font-semibold"
          style={{ background: "var(--color-health)", color: "#fff" }}
        >
          Update Password
        </button>
      </div>
      <div
        className="p-4 rounded-xl"
        style={{
          background: "rgba(239,68,68,0.06)",
          border: "1px solid rgba(239,68,68,0.2)",
        }}
      >
        <div
          className="text-sm font-semibold mb-1"
          style={{ color: "var(--color-health)" }}
        >
          Danger Zone
        </div>
        <div
          className="text-xs mb-3"
          style={{ color: "var(--text-secondary)" }}
        >
          Permanently delete your account and all APEX OS data.
        </div>
        <button
          className="px-3 py-1.5 rounded-lg text-xs font-semibold"
          style={{ background: "var(--color-health)", color: "#fff" }}
        >
          Delete Account
        </button>
      </div>
    </div>
  );
}

// ─── Plan / Billing section ───────────────────────────────────────────────────
function BillingSection() {
  return (
    <div className="space-y-4">
      <div
        className="p-5 rounded-xl"
        style={{
          background:
            "linear-gradient(135deg,rgba(59,130,246,0.1),rgba(139,92,246,0.1))",
          border: "1px solid rgba(139,92,246,0.2)",
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-wider"
              style={{
                color: "var(--color-ai)",
                fontFamily: "var(--font-dm-mono)",
              }}
            >
              Current Plan
            </div>
            <div
              className="text-2xl font-bold mt-1"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              APEX Pro
            </div>
            <div
              className="text-sm mt-0.5"
              style={{ color: "var(--text-secondary)" }}
            >
              All modules · Unlimited AI · Custom automations
            </div>
          </div>
          <div className="text-right">
            <div
              className="text-xl font-bold"
              style={{
                fontFamily: "var(--font-dm-mono)",
                color: "var(--color-finance)",
              }}
            >
              $49
            </div>
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>
              / month
            </div>
          </div>
        </div>
      </div>
      <div className="space-y-2">
        {[
          { label: "AI Tokens used", value: "24,800 / 100,000", pct: 25 },
          { label: "Storage", value: "1.2 GB / 10 GB", pct: 12 },
          { label: "Automations", value: "3 / 50", pct: 6 },
        ].map((s) => (
          <div
            key={s.label}
            className="p-3 rounded-xl"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
            }}
          >
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span style={{ color: "var(--text-secondary)" }}>{s.label}</span>
              <span
                style={{
                  fontFamily: "var(--font-dm-mono)",
                  color: "var(--text-primary)",
                }}
              >
                {s.value}
              </span>
            </div>
            <div
              className="h-1.5 rounded-full overflow-hidden"
              style={{ background: "rgba(255,255,255,0.06)" }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${s.pct}%`,
                  background: "var(--color-finance)",
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Settings Page ───────────────────────────────────────────────────────
export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("profile");
  const [profile, setProfile] = useState<Partial<Profile>>({});
  const [email, setEmail] = useState<string>();
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setEmail(data.user.email);
        supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single()
          .then(({ data: p }) => {
            if (p) setProfile(p);
          });
      }
    });
  }, []);

  async function handleSaveProfile(updates: Partial<Profile>) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("profiles").upsert({ id: user.id, ...updates } as any);
    setProfile((p) => ({ ...p, ...updates }));
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  const SECTION_COMPONENTS: Record<string, React.ReactNode> = {
    profile: <ProfileSection profile={profile} onSave={handleSaveProfile} />,
    notifications: <NotificationsSection />,
    appearance: <AppearanceSection />,
    integrations: <IntegrationsSection />,
    security: <SecuritySection email={email} />,
    billing: <BillingSection />,
  };

  const activeNav = NAV_SECTIONS.find((s) => s.key === activeSection);

  return (
    <div className="flex h-full overflow-hidden">
      {/* Sidebar */}
      <div
        className="w-56 shrink-0 flex flex-col border-r overflow-hidden"
        style={{
          borderColor: "var(--border)",
          background: "var(--bg-surface)",
        }}
      >
        <div className="px-4 py-5 shrink-0">
          <div
            className="text-xs font-semibold uppercase tracking-wider"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-dm-mono)",
            }}
          >
            Settings
          </div>
        </div>
        <nav className="flex-1 overflow-auto px-2 pb-4 space-y-0.5">
          {NAV_SECTIONS.map((s) => {
            const Icon = s.icon;
            const isActive = activeSection === s.key;
            return (
              <button
                key={s.key}
                onClick={() => setActiveSection(s.key)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all"
                style={{
                  background: isActive ? `${s.color}15` : "transparent",
                  color: isActive ? s.color : "var(--text-secondary)",
                  border: isActive
                    ? `1px solid ${s.color}33`
                    : "1px solid transparent",
                }}
              >
                <Icon
                  size={16}
                  style={{
                    color: isActive ? s.color : "var(--text-secondary)",
                  }}
                />
                {s.label}
              </button>
            );
          })}
        </nav>
        <div className="px-2 pb-4 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all hover:bg-white/5"
            style={{ color: "var(--color-health)" }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="px-8 py-6 max-w-2xl">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-0.5">
              {activeNav && (
                <activeNav.icon size={18} style={{ color: activeNav.color }} />
              )}
              <h1
                className="text-lg font-bold"
                style={{
                  fontFamily: "var(--font-syne)",
                  color: "var(--text-primary)",
                }}
              >
                {activeNav?.label}
              </h1>
            </div>
          </div>
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {SECTION_COMPONENTS[activeSection]}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
