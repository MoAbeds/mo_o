"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Palette,
  Save,
  Loader2,
  Globe,
  LayoutTemplate,
  Link as LinkIcon,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

// Form input wrapper
function FormInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  prefix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  prefix?: string;
}) {
  return (
    <div>
      <label className="text-xs mb-1.5 block font-medium text-gray-400">
        {label}
      </label>
      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-4 text-gray-500 text-sm font-medium">
            {prefix}
          </span>
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full py-2.5 rounded-xl text-sm outline-none transition-all bg-black/20 border border-white/10 text-white focus:border-indigo-500 ${prefix ? "pl-[calc(1rem+8ch)] pr-4" : "px-4"}`}
        />
      </div>
    </div>
  );
}

// Toggle primitive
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
    <div className="flex items-center justify-between py-4 border-b border-white/5">
      <div>
        <div className="text-sm font-medium text-gray-200">{label}</div>
        {sub && <div className="text-xs mt-1 text-gray-500">{sub}</div>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-all shrink-0 ${checked ? "bg-indigo-500" : "bg-white/10"}`}
      >
        <div
          className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform shadow-sm"
          style={{ transform: checked ? "translateX(20px)" : "translateX(0)" }}
        />
      </button>
    </div>
  );
}

export default function BrandingSettingsPage() {
  const supabase = createClient();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Business Profile state
  const [profile, setProfile] = useState<any>({
    brand_primary_color: "#6366F1",
    brand_secondary_color: "#8B5CF6",
    brand_font: "Inter",
    portal_subdomain: "",
    remove_apex_branding: false,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/business-profile");
      if (res.ok) {
        const data = await res.json();
        setProfile({
          brand_primary_color: data.brand_primary_color || "#6366F1",
          brand_secondary_color: data.brand_secondary_color || "#8B5CF6",
          brand_font: data.brand_font || "Inter",
          portal_subdomain: data.portal_subdomain || "",
          remove_apex_branding: data.remove_apex_branding || false,
        });
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to load branding settings");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/business-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (!res.ok) throw new Error("Save collapsed.");
      toast.success("Branding settings applied globally", {
        icon: <Sparkles className="text-indigo-400" size={16} />,
      });
      router.refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="animate-spin text-gray-500" />
      </div>
    );
  }

  // Dynamic styles for the preview card based on user un-saved local state
  const previewStyles = {
    "--preview-primary": profile.brand_primary_color,
    "--preview-secondary": profile.brand_secondary_color,
    fontFamily:
      profile.brand_font === "Inter"
        ? "var(--font-inter)"
        : profile.brand_font === "Outfit"
          ? "var(--font-outfit)"
          : profile.brand_font === "Syne"
            ? "var(--font-syne)"
            : "sans-serif",
  } as React.CSSProperties;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in pt-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-syne flex items-center gap-2">
            <Palette className="text-indigo-400" />
            White-Label & Branding
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Customize the client-facing experience on Portals and Invoices.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-colors"
        >
          {isSaving ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          Save Brand
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Col: Editor Form */}
        <div className="space-y-6">
          {/* Colors & Fonts */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 bg-[#1a1c23] border border-white/10 rounded-2xl shadow-xl space-y-6"
          >
            <div className="flex items-center gap-2 text-white font-semibold mb-4 border-b border-white/10 pb-4">
              <LayoutTemplate size={18} className="text-indigo-400" />
              Aesthetics
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs mb-1.5 block font-medium text-gray-400">
                  Primary Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={profile.brand_primary_color}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        brand_primary_color: e.target.value,
                      })
                    }
                    className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                  />
                  <input
                    type="text"
                    value={profile.brand_primary_color}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        brand_primary_color: e.target.value,
                      })
                    }
                    className="flex-1 bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm text-white uppercase font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs mb-1.5 block font-medium text-gray-400">
                  Secondary Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={profile.brand_secondary_color}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        brand_secondary_color: e.target.value,
                      })
                    }
                    className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                  />
                  <input
                    type="text"
                    value={profile.brand_secondary_color}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        brand_secondary_color: e.target.value,
                      })
                    }
                    className="flex-1 bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm text-white uppercase font-mono"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs mb-1.5 block font-medium text-gray-400">
                Brand Typography
              </label>
              <select
                value={profile.brand_font}
                onChange={(e) =>
                  setProfile({ ...profile, brand_font: e.target.value })
                }
                className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              >
                <option value="Inter" className="bg-gray-900">
                  Inter (Default)
                </option>
                <option value="Outfit" className="bg-gray-900">
                  Outfit (Modern)
                </option>
                <option value="Syne" className="bg-gray-900">
                  Syne (Bold)
                </option>
              </select>
            </div>
          </motion.div>

          {/* Domains & White-labeling */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-6 bg-[#1a1c23] border border-white/10 rounded-2xl shadow-xl space-y-2"
          >
            <div className="flex items-center gap-2 text-white font-semibold mb-6 border-b border-white/10 pb-4">
              <Globe size={18} className="text-emerald-400" />
              Domains & Visibility
            </div>

            <FormInput
              label="Custom Client Portal Subdomain"
              value={profile.portal_subdomain}
              onChange={(v) =>
                setProfile({
                  ...profile,
                  portal_subdomain: v.replace(/[^a-z0-9-]/g, "").toLowerCase(),
                })
              }
              placeholder="myagency"
              prefix="https://"
            />
            <div className="text-xs text-gray-500 mt-2 px-1 flex items-start gap-1">
              <LinkIcon size={12} className="mt-0.5 shrink-0" />
              <span>
                Your portal will route to:{" "}
                <strong className="text-gray-300">
                  {profile.portal_subdomain ? profile.portal_subdomain : "app"}
                  .apex-os.cloud/portal
                </strong>
              </span>
            </div>

            <div className="pt-4 mt-4 border-t border-white/5">
              <Toggle
                checked={profile.remove_apex_branding}
                onChange={(v) =>
                  setProfile({ ...profile, remove_apex_branding: v })
                }
                label="Remove 'Powered by APEX OS'"
                sub="Strip all platform watermarks from Invoices and Proposals."
              />
            </div>

            {profile.remove_apex_branding && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 mt-4 flex items-start gap-2">
                <AlertCircle
                  size={16}
                  className="text-amber-500 shrink-0 mt-0.5"
                />
                <p className="text-xs text-amber-200/80">
                  White-labeling features hide the platform name from clients,
                  ensuring your brand stays front and center across all external
                  touchpoints.
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Right Col: Live Preview */}
        <div className="lg:pl-8">
          <div className="sticky top-8">
            <div className="text-sm font-semibold text-gray-400 mb-4 uppercase tracking-widest pl-1">
              Live Preview
            </div>

            {/* Fake Browser Window */}
            <div
              className="bg-[#111] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
              style={previewStyles}
            >
              {/* Browser header */}
              <div className="h-8 bg-black border-b border-white/10 flex items-center px-4 gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
                <div className="mx-auto flex items-center gap-2 bg-white/5 rounded-md px-4 py-0.5 text-[10px] text-gray-500 font-mono">
                  <Globe size={10} />{" "}
                  {profile.portal_subdomain
                    ? `${profile.portal_subdomain}.apex-os.cloud`
                    : "app.apex-os.cloud"}
                  /portal
                </div>
              </div>

              {/* Portal Content Preview */}
              <div className="p-8 bg-gradient-to-br from-black to-[#0a0a0a] min-h-[400px]">
                <div className="max-w-md mx-auto space-y-6">
                  {/* Mock Header */}
                  <div className="flex items-center justify-between pb-6 border-b border-white/10">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-lg shadow-[0_0_15px_rgba(0,0,0,0.5)]"
                        style={{ background: "var(--preview-primary)" }}
                      >
                        B
                      </div>
                      <div>
                        <div className="text-white font-bold tracking-tight">
                          Client Portal
                        </div>
                        <div className="text-xs text-gray-500">
                          Acme Corp HQ
                        </div>
                      </div>
                    </div>
                    <div
                      className="px-3 py-1 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--preview-primary) 15%, transparent)",
                        color: "var(--preview-primary)",
                      }}
                    >
                      Active
                    </div>
                  </div>

                  {/* Mock Invoice Card */}
                  <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:bg-white/10 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="text-gray-400 text-xs font-medium mb-1">
                          Invoice INV-0042
                        </div>
                        <div className="text-white font-semibold text-lg">
                          Website Redesign
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-white font-bold text-lg">
                          $4,500.00
                        </div>
                        <div className="text-xs text-gray-500">
                          Due in 14 days
                        </div>
                      </div>
                    </div>
                    <button
                      className="w-full py-2.5 rounded-lg text-white text-sm font-semibold transition-transform hover:scale-[1.02] shadow-lg"
                      style={{
                        background:
                          "linear-gradient(135deg, var(--preview-primary), var(--preview-secondary))",
                      }}
                    >
                      Pay Now
                    </button>
                  </div>

                  {/* Footer Watermark preview */}
                  <div className="pt-12 text-center transition-opacity duration-300">
                    {profile.remove_apex_branding ? (
                      <div className="text-[10px] text-gray-600 font-medium">
                        Securely Processed
                      </div>
                    ) : (
                      <div className="text-[10px] text-gray-500 flex items-center justify-center gap-1.5">
                        <Sparkles size={10} className="text-indigo-400" />{" "}
                        Powered by{" "}
                        <span className="font-bold text-gray-300">APEX OS</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
