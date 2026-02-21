import { createClient } from "@supabase/supabase-js";
import { type Database } from "@/types/database.types";
import { notFound } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileText,
  Send,
  Calendar,
  MonitorPlay,
  MessageSquare,
  Clock,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import React from "react";
import { PortalClientInteractive } from "./PortalClientInteractive";

// Force dynamic rendering since we depend on route params and DB state
export const dynamic = "force-dynamic";

export default async function PortalPage({
  params,
}: {
  params: { token: string };
}) {
  // 1. Initialize Service Role Client to bypass RLS securely for the token fetch
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!supabaseKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY in environment");
  }
  const supabase = createClient<Database>(supabaseUrl, supabaseKey);

  // 2. Resolve Portal Token
  const { data: access, error: accessError } = await supabase
    .from("client_portal_access")
    .select(
      `
            *,
            deals ( id, title, status, value ),
            contacts ( id, first_name, last_name, email )
        `,
    )
    .eq("access_token", params.token)
    .eq("status", "active")
    .single();

  if (accessError || !access || !access.deals || !access.contacts) {
    return notFound();
  }

  // 3. Check expiry
  if (access.expires_at && new Date(access.expires_at) < new Date()) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50 text-gray-900">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm text-center border">
          <h1 className="text-xl font-bold mb-2">Link Expired</h1>
          <p className="text-gray-500 mb-6">
            This portal link is no longer active.
          </p>
        </div>
      </div>
    );
  }

  // 4. Update last accessed asynchronously (don't await to block render)
  supabase
    .from("client_portal_access")
    .update({ last_accessed_at: new Date().toISOString() })
    .eq("id", access.id)
    .then(() => {});

  // 5. Fetch all related data in parallel using the service role
  const dealId = access.deal_id;
  const userId = access.user_id;

  const [
    { data: profile },
    { data: milestones },
    { data: deliverables },
    { data: invoices },
    { data: messages },
  ] = await Promise.all([
    supabase
      .from("business_profile")
      .select("*")
      .eq("user_id", userId)
      .single(),
    supabase
      .from("project_milestones")
      .select("*")
      .eq("deal_id", dealId)
      .eq("is_visible_to_client", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("project_deliverables")
      .select("*")
      .eq("deal_id", dealId)
      .eq("is_visible_to_client", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoices")
      .select("*")
      .eq("deal_id", dealId)
      .order("created_at", { ascending: false }),
    supabase
      .from("client_messages")
      .select("*")
      .eq("deal_id", dealId)
      .order("created_at", { ascending: true }),
  ]);

  const businessName = profile?.business_name || "AI Scale Ops";
  const deal = Array.isArray(access.deals) ? access.deals[0] : access.deals;
  const contact = Array.isArray(access.contacts)
    ? access.contacts[0]
    : access.contacts;

  // Timeline calculations
  const msList = milestones || [];
  const completedMs = msList.filter((m) => m.status === "completed").length;
  const progress =
    msList.length > 0 ? Math.round((completedMs / msList.length) * 100) : 0;

  // Format Date local helper since we encountered build issues previously with utils
  const formatDt = (
    dateStr: string | null | undefined,
    fmt: string = "MMM d, yyyy",
  ) => {
    if (!dateStr) return "";
    try {
      const date = new Date(
        dateStr + (dateStr.includes("T") ? "" : "T12:00:00"),
      );
      // simple fallback formatting since date-fns might not be imported correctly in shared space sometimes
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const brandStyles = {
    "--brand-primary": profile?.brand_primary_color || "#2563eb",
    "--brand-secondary": profile?.brand_secondary_color || "#3b82f6",
    fontFamily:
      profile?.brand_font === "Outfit"
        ? "var(--font-outfit)"
        : profile?.brand_font === "Syne"
          ? "var(--font-syne)"
          : "var(--font-inter)",
  } as React.CSSProperties;

  return (
    <div
      className="min-h-screen bg-[#fafafa] text-gray-900 font-sans selection:bg-blue-100"
      style={brandStyles}
    >
      {/* 1. HEADER */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {profile?.logo_url ? (
              <img
                src={profile.logo_url}
                alt={businessName}
                className="h-8 w-auto rounded"
              />
            ) : (
              <div
                className="w-8 h-8 rounded flex items-center justify-center text-white font-bold text-sm"
                style={{ backgroundColor: "var(--brand-primary)" }}
              >
                {businessName.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="font-bold text-lg leading-tight text-gray-900">
                {businessName}
              </h1>
              <p className="text-xs text-gray-500 font-medium tracking-wide uppercase">
                Client Portal
              </p>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-gray-900">
              Welcome, {contact.first_name}
            </p>
            <p className="text-xs text-gray-500">{deal.title}</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* 2. PROJECT STATUS */}
        <section className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Project Overview
              </h2>
              <p className="text-sm text-gray-500 mt-1">{deal.title}</p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold bg-gray-100 text-gray-700">
                {progress === 100 ? "🎉 Completed" : "🔄 In Progress"}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm font-medium">
              <span className="text-gray-700">Overall Progress</span>
              <span style={{ color: "var(--brand-primary)" }}>{progress}%</span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${progress}%`,
                  backgroundColor: "var(--brand-primary)",
                }}
              />
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* LEFT COLUMN: Milestones & Messages */}
          <div className="md:col-span-2 space-y-8">
            {/* 3. MILESTONES */}
            <section className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-6">
                <Calendar className="w-5 h-5 text-gray-400" /> Milestone
                Timeline
              </h3>
              {msList.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  No milestones scheduled yet.
                </p>
              ) : (
                <div className="space-y-6 relative before:absolute before:inset-0 before:ml-2.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                  {msList.map((ms, idx) => (
                    <div
                      key={ms.id}
                      className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
                    >
                      <div
                        className="flex items-center justify-center w-6 h-6 rounded-full border border-white bg-slate-300 text-slate-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10"
                        style={
                          ms.status === "completed"
                            ? { backgroundColor: "var(--brand-primary)" }
                            : {}
                        }
                      >
                        {ms.status === "completed" ? (
                          <CheckCircle2
                            className="text-white w-6 h-6"
                            style={{ fill: "var(--brand-primary)" }}
                          />
                        ) : ms.status === "in_progress" ? (
                          <div
                            className="w-2.5 h-2.5 rounded-full animate-pulse"
                            style={{ backgroundColor: "var(--brand-primary)" }}
                          />
                        ) : (
                          <div className="w-2h-2 bg-gray-300 rounded-full" />
                        )}
                      </div>
                      <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.5rem)] p-4 rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex items-center justify-between mb-1">
                          <h4
                            className={`font-bold text-sm ${ms.status === "completed" ? "text-gray-900" : "text-gray-700"}`}
                          >
                            {ms.title}
                          </h4>
                          <time className="text-xs font-medium text-slate-500">
                            {formatDt(ms.due_date)}
                          </time>
                        </div>
                        {ms.description && (
                          <p className="text-sm text-slate-500 leading-snug">
                            {ms.description}
                          </p>
                        )}
                        <div className="mt-2 text-xs font-semibold">
                          {ms.status === "completed" && (
                            <span className="text-green-600">Complete</span>
                          )}
                          {ms.status === "in_progress" && (
                            <span style={{ color: "var(--brand-primary)" }}>
                              In Progress
                            </span>
                          )}
                          {ms.status === "upcoming" && (
                            <span className="text-gray-400">Upcoming</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 4. DELIVERABLES */}
            <section className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-6">
                <MonitorPlay className="w-5 h-5 text-gray-400" /> Deliverables
              </h3>
              {deliverables?.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  No deliverables shared yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {deliverables?.map((del) => (
                    <div
                      key={del.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-gray-100 bg-gray-50 gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          {del.type === "file" ? (
                            <FileText className="w-5 h-5 text-blue-500" />
                          ) : (
                            <ExternalLink className="w-5 h-5 text-purple-500" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-gray-900">
                            {del.title}
                          </p>
                          {del.description && (
                            <p className="text-xs text-gray-500 mt-0.5">
                              {del.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:ml-auto">
                        {/* Action Buttons based on type and status */}
                        {del.status === "approved" ? (
                          <span className="px-2.5 py-1 rounded bg-green-100 text-green-700 text-xs font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </span>
                        ) : (
                          <PortalClientInteractive
                            type="deliverable"
                            id={del.id}
                            token={params.token}
                            status={del.status}
                          />
                        )}

                        {/* Download/Link Button */}
                        {del.type === "file" && del.file_url ? (
                          <a
                            href={del.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700 transition"
                            title="Download"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        ) : del.link_url ? (
                          <a
                            href={del.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-700 transition"
                            title="Open Link"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 6. MESSAGES INTERACTIVE COMPONENT */}
            <PortalClientInteractive
              type="chat"
              token={params.token}
              messages={messages || []}
            />
          </div>

          {/* RIGHT COLUMN: Invoices & Contact */}
          <div className="space-y-8">
            {/* 5. INVOICES */}
            <section className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-6">
                <FileText className="w-5 h-5 text-gray-400" /> Invoices
              </h3>
              {invoices?.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  No invoices generated yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {invoices?.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-4 rounded-xl border border-gray-100 bg-gray-50"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-bold text-sm text-gray-900">
                          {inv.invoice_number}
                        </span>
                        <span className="font-mono text-sm font-semibold text-gray-900">
                          {formatCurrency(inv.amount_due || inv.total_amount)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center mt-3">
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                            inv.status === "paid"
                              ? "bg-green-100 text-green-700"
                              : inv.status === "overdue"
                                ? "bg-red-100 text-red-700"
                                : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {inv.status}
                        </span>
                        {inv.status !== "paid" &&
                        inv.stripe_payment_link_url ? (
                          <a
                            href={inv.stripe_payment_link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold transition mr-1"
                            style={{ color: "var(--brand-primary)" }}
                          >
                            Pay Now →
                          </a>
                        ) : inv.status !== "paid" ? (
                          <span className="text-xs text-gray-400">
                            Due {formatDt(inv.due_date)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Contact Card */}
            <section className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-2xl text-white shadow-sm">
              <h3 className="font-bold text-lg mb-1">Need help?</h3>
              <p className="text-sm text-slate-300 mb-4">
                Your project manager is here for you.
              </p>
              <div className="space-y-2 text-sm text-slate-200">
                <p className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400" />{" "}
                  {businessName}
                </p>
                {profile?.support_email && (
                  <p className="opacity-80 break-all">
                    {profile.support_email}
                  </p>
                )}
                {profile?.phone && (
                  <p className="opacity-80">{profile.phone}</p>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* 7. FOOTER */}
      <footer className="mt-12 py-8 border-t border-gray-200 bg-white text-center">
        {!profile?.remove_apex_branding && (
          <p className="text-sm text-gray-500">
            Client Portal securely powered by{" "}
            <span className="font-bold text-gray-900">APEX OS</span>.
          </p>
        )}
        <p className="text-xs text-gray-400 mt-1">
          © {new Date().getFullYear()} {businessName}. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
