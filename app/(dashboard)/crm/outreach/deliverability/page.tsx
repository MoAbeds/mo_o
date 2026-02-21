"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  ShieldAlert,
  Activity,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Mail,
  Globe,
  Flame,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function DeliverabilityDashboard() {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const [domainToCheck, setDomainToCheck] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["deliverability"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Fetch Health checks
      const { data: checks } = await supabase
        .from("domain_health_checks")
        .select("*")
        .order("checked_at", { ascending: false })
        .limit(10);

      // Fetch Email Accounts with Warmup Joins
      const { data: accounts } = await supabase.from("email_accounts").select(`
                    *,
                    email_warmup_accounts(*)
                `);

      return {
        checks: checks || [],
        accounts: accounts || [],
      };
    },
  });

  const runDnsCheck = useMutation({
    mutationFn: async (domain: string) => {
      const res = await fetch("/api/email/deliverability/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      toast.success("Domain scan complete");
      queryClient.invalidateQueries({ queryKey: ["deliverability"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to scan domain");
    },
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-full items-center justify-center text-white/50 animate-pulse">
        Scanning Mail Networks...
      </div>
    );
  }

  const { checks, accounts } = data;
  const latestCheck = checks[0] as any;

  return (
    <div className="h-full overflow-y-auto bg-[#050810] text-white p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold font-syne mb-2 bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
              Inbox Placement Engine
            </h1>
            <p className="text-white/50 text-sm">
              Monitor domain health, configure DNS records, and manage automated
              IP pooling/warmups.
            </p>
          </div>
          <button
            onClick={() => runDnsCheck.mutate(domainToCheck || "apex-os.com")}
            disabled={runDnsCheck.isPending}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 font-bold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={cn(runDnsCheck.isPending && "animate-spin")}
            />
            {runDnsCheck.isPending ? "Scanning DNS..." : "Scan Active Domain"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Domain Health Score Card */}
          <div className="md:col-span-1 bg-[#0a0f1d] border border-white/5 rounded-2xl p-6 shadow-xl flex flex-col items-center text-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent z-0" />
            <div className="relative z-10">
              <h2 className="text-sm font-bold text-white/50 uppercase tracking-widest mb-6">
                Aggregate Trust Score
              </h2>
              <div className="relative flex items-center justify-center">
                {/* SVG Circular Progress */}
                <svg className="w-40 h-40 transform -rotate-90">
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    className="text-white/5 stroke-current"
                    strokeWidth="12"
                    fill="none"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    className={cn(
                      "stroke-current transition-all duration-1000",
                      (latestCheck?.overall_score || 0) > 80
                        ? "text-emerald-500"
                        : (latestCheck?.overall_score || 0) > 50
                          ? "text-amber-500"
                          : "text-red-500",
                    )}
                    strokeWidth="12"
                    fill="none"
                    strokeDasharray="440"
                    strokeDashoffset={
                      440 - (440 * (latestCheck?.overall_score || 0)) / 100
                    }
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-black font-syne">
                    {latestCheck?.overall_score || 0}
                    <span className="text-lg text-white/40 font-mono">%</span>
                  </span>
                </div>
              </div>

              <p className="mt-6 text-sm text-white/70">
                {(latestCheck?.overall_score || 0) >= 90
                  ? "Excellent. Your emails are landing in the Primary inbox."
                  : (latestCheck?.overall_score || 0) >= 60
                    ? "Warning. You have alignment errors hurting placement."
                    : "Critical. You are hitting the spam trap."}
              </p>
            </div>
          </div>

          {/* DNS Report Card */}
          <div className="md:col-span-2 bg-[#0a0f1d] border border-white/5 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-6">
              <Globe className="text-blue-400" />
              <h2 className="text-lg font-bold">DNS Alignment Report</h2>
            </div>

            <div className="mb-4">
              <input
                type="text"
                placeholder="Enter domain to verify (e.g. yourcompany.com)"
                value={domainToCheck}
                onChange={(e) => setDomainToCheck(e.target.value)}
                className="w-full bg-[#131b2c] border border-white/10 rounded-lg py-2.5 px-4 text-white focus:border-emerald-500 outline-none font-mono text-sm"
              />
            </div>

            {latestCheck ? (
              <div className="space-y-3">
                <div
                  className={cn(
                    "p-4 rounded-xl border flex items-center justify-between",
                    latestCheck.spf_valid
                      ? "bg-emerald-500/10 border-emerald-500/20"
                      : "bg-red-500/10 border-red-500/20",
                  )}
                >
                  <div className="flex items-center gap-3">
                    {latestCheck.spf_valid ? (
                      <ShieldCheck className="text-emerald-500" />
                    ) : (
                      <ShieldAlert className="text-red-500" />
                    )}
                    <div>
                      <p className="font-bold text-sm text-white">
                        SPF Authentication
                      </p>
                      <p className="text-xs text-white/50">
                        {latestCheck.spf_valid
                          ? "Authorized IP blocks found"
                          : "Missing valid Sender Policy Framework"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right max-w-xs overflow-hidden text-ellipsis whitespace-nowrap">
                    <code className="text-[10px] text-white/30 font-mono">
                      {latestCheck.spf_record || "Not Found"}
                    </code>
                  </div>
                </div>
                <div
                  className={cn(
                    "p-4 rounded-xl border flex items-center justify-between",
                    latestCheck.dkim_valid
                      ? "bg-emerald-500/10 border-emerald-500/20"
                      : "bg-red-500/10 border-red-500/20",
                  )}
                >
                  <div className="flex items-center gap-3">
                    {latestCheck.dkim_valid ? (
                      <ShieldCheck className="text-emerald-500" />
                    ) : (
                      <ShieldAlert className="text-red-500" />
                    )}
                    <div>
                      <p className="font-bold text-sm text-white">
                        DKIM Signatures
                      </p>
                      <p className="text-xs text-white/50">
                        {latestCheck.dkim_valid
                          ? "Cryptography key found"
                          : "No 1024/2048-bit key found on selector"}
                      </p>
                    </div>
                  </div>
                </div>
                <div
                  className={cn(
                    "p-4 rounded-xl border flex items-center justify-between",
                    latestCheck.dmarc_valid
                      ? "bg-emerald-500/10 border-emerald-500/20"
                      : "bg-red-500/10 border-red-500/20",
                  )}
                >
                  <div className="flex items-center gap-3">
                    {latestCheck.dmarc_valid ? (
                      <ShieldCheck className="text-emerald-500" />
                    ) : (
                      <ShieldAlert className="text-red-500" />
                    )}
                    <div>
                      <p className="font-bold text-sm text-white">
                        DMARC Enforcement
                      </p>
                      <p className="text-xs text-white/50">
                        {latestCheck.dmarc_valid
                          ? "Strict alignment policy enabled"
                          : "Vulnerable to spoofing"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-white/40 border border-dashed border-white/10 rounded-xl">
                Enter a domain above and press "Scan Active Domain" to analyze
                its reputation.
              </div>
            )}
          </div>
        </div>

        {/* Email Accounts & Warmup Tracking */}
        <div className="bg-[#0a0f1d] border border-white/5 rounded-2xl p-6 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <Flame className="text-orange-400" />
              <h2 className="text-lg font-bold">SMTP IP Warmup Engines</h2>
            </div>
            <button className="text-sm text-blue-400 hover:text-blue-300 font-bold transition-colors">
              Add Sender Account
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accounts?.map((account: any) => {
              const warmup = account.email_warmup_accounts?.[0];
              const isWarming = warmup?.is_active;

              let progress = 0;
              if (warmup) {
                progress = Math.min(
                  100,
                  Math.round((warmup.daily_limit / warmup.target_limit) * 100),
                );
              }

              return (
                <div
                  key={account.id}
                  className="border border-white/10 bg-[#131b2c] rounded-xl p-5 flex flex-col"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="font-bold text-white text-base">
                        {account.from_email}
                      </p>
                      <p className="text-xs text-white/50 uppercase tracking-widest">
                        {account.provider}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "px-2 py-1 rounded text-[10px] font-bold uppercase",
                        isWarming
                          ? "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                          : "bg-white/5 text-white/40",
                      )}
                    >
                      {isWarming ? "🔥 Warming Up" : "Idle"}
                    </span>
                  </div>

                  {warmup ? (
                    <div className="mt-auto pt-4 border-t border-white/5">
                      <div className="flex justify-between text-xs text-white/60 mb-2">
                        <span>
                          Day {warmup.warmup_day} of {warmup.ramp_up_days}
                        </span>
                        <span className="font-mono text-white/90">
                          {warmup.daily_limit} / {warmup.target_limit} daily
                        </span>
                      </div>
                      <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-orange-500 to-amber-400 h-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-auto pt-4 border-t border-white/5 text-center">
                      <button className="text-sm font-semibold text-white/70 hover:text-white transition-colors py-1 px-3 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10">
                        Configure Warmup Route
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {accounts?.length === 0 && (
              <div className="md:col-span-2 p-12 text-center text-white/40 border border-dashed border-white/10 rounded-xl">
                No sender accounts attached. Connect a Google Workspace or SMTP
                proxy to begin tracking metrics.
              </div>
            )}
          </div>
        </div>

        {/* AI Troubleshooting Module Component Placeholder */}
        <div className="bg-gradient-to-r from-indigo-500/10 to-blue-500/10 border border-blue-500/20 rounded-2xl p-6 shadow-xl flex items-center justify-between gap-6">
          <div className="flex-1">
            <h3 className="text-lg font-bold text-blue-200 mb-2">
              Bounced Message? Need a Postmaster?
            </h3>
            <p className="text-sm text-blue-200/70">
              Paste raw email headers from a failed delivery attempt and our AI
              Claude engineer will translate exactly why your email blocked the
              pipeline.
            </p>
          </div>
          <button className="px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg shadow-lg hover:shadow-blue-500/20 transition-all flex items-center gap-2">
            Analyze Headers <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
