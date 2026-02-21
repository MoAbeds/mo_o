"use client";

import {
  Workflow,
  CheckCircle2,
  ChevronRight,
  Copy,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ZapierIntegrationPage() {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="p-10 max-w-4xl mx-auto space-y-10">
      <div className="flex items-center gap-6 pb-6 border-b border-white/5">
        <div className="w-16 h-16 rounded-2xl bg-[#FF4A00]/10 border border-[#FF4A00]/20 flex items-center justify-center shrink-0">
          <Workflow className="text-[#FF4A00]" size={32} />
        </div>
        <div>
          <h1
            className="text-3xl font-bold text-white mb-2"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Zapier Integration
          </h1>
          <p className="text-white/60 text-lg">
            Connect APEX OS to 5,000+ apps using automated workflows.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="p-6 border border-white/5 bg-white/[0.02] rounded-2xl space-y-4">
          <h3 className="text-xl font-bold text-white border-b border-white/5 pb-3">
            Available Triggers
          </h3>
          <p className="text-sm text-white/50">
            Events inside APEX OS that can start a Zap.
          </p>
          <ul className="space-y-3">
            {[
              "New Contact Created",
              "Deal Stage Changed",
              "Deal Won",
              "Task Completed",
              "Invoice Paid",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 text-sm text-white/80"
              >
                <CheckCircle2 size={16} className="text-green-500" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 border border-white/5 bg-white/[0.02] rounded-2xl space-y-4">
          <h3 className="text-xl font-bold text-white border-b border-white/5 pb-3">
            Available Actions
          </h3>
          <p className="text-sm text-white/50">
            Things Zapier can do inside APEX OS.
          </p>
          <ul className="space-y-3">
            {[
              "Create Contact",
              "Update Deal",
              "Create Task",
              "Add Expense",
              "Create Note",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 text-sm text-white/80"
              >
                <CheckCircle2 size={16} className="text-blue-500" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="space-y-6 pt-6">
        <h2 className="text-2xl font-bold text-white">How to connect</h2>

        <div className="relative pl-8 space-y-10 before:absolute before:inset-y-0 before:left-3 before:w-px before:bg-white/10">
          {/* Step 1 */}
          <div className="relative">
            <div className="absolute -left-[37px] w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-xs font-bold text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]">
              1
            </div>
            <h3 className="text-lg font-bold text-white mb-2">
              Generate an API Key
            </h3>
            <p className="text-white/60 mb-4">
              Go to your Security settings and generate a new API key natively
              configured for REST access.
            </p>
            <Button
              variant="outline"
              className="border-white/10 hover:bg-white/5 text-white/80"
              onClick={() => (window.location.href = "/settings/security")}
            >
              Go to Security Settings{" "}
              <ChevronRight size={16} className="ml-2" />
            </Button>
          </div>

          {/* Step 2 */}
          <div className="relative">
            <div className="absolute -left-[37px] w-6 h-6 rounded-full bg-black border-2 border-white/20 flex items-center justify-center text-xs font-bold text-white">
              2
            </div>
            <h3 className="text-lg font-bold text-white mb-2">
              Accept the Private Invite
            </h3>
            <p className="text-white/60 mb-4">
              The APEX OS Zapier app is currently strictly in private beta. You
              must use the specialized invite link to access it across the
              Zapier dashboard.
            </p>
            <Button className="bg-[#FF4A00] hover:bg-[#FF4A00]/80 text-white shadow-lg shadow-[#FF4A00]/20">
              Accept Zapier Invite
            </Button>
          </div>

          {/* Step 3 */}
          <div className="relative">
            <div className="absolute -left-[37px] w-6 h-6 rounded-full bg-black border-2 border-white/20 flex items-center justify-center text-xs font-bold text-white">
              3
            </div>
            <h3 className="text-lg font-bold text-white mb-2">
              Configure Webhooks (Triggers Only)
            </h3>
            <p className="text-white/60 mb-4">
              If you are setting up a Zap that is triggered by an APEX OS event,
              Zapier will provide you with a unique Webhook URL. You must paste
              that URL into APEX OS to establish the connection.
            </p>

            <div className="bg-black/40 p-4 border border-white/5 rounded-xl text-sm font-mono text-white/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-purple-400">
                  1. Zapier gives you a URL:
                </span>
                <span className="px-2 border border-white/10 rounded">
                  https://hooks.zapier.com/hooks/catch/...
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-400">
                  2. Go to APEX OS Webhooks:
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-white/60 hover:text-white"
                  onClick={() => (window.location.href = "/settings/webhooks")}
                >
                  Open Webhook Settings
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-400">
                  3. Paste URL & Select Event:
                </span>
                <span className="text-green-400">e.g. deal.won</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
