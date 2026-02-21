import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { PortalManager } from "@/components/crm/PortalManager";
import { formatCurrency, formatDateRelative } from "@/lib/utils";
import {
  ChevronRight,
  ArrowLeft,
  Building2,
  User,
  Mail,
  Phone,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { FileAttachments } from "@/components/files/FileAttachments";
import { DealProposalsList } from "@/components/crm/DealProposalsList";
import { ContactEmails } from "@/components/crm/ContactEmails";

export default async function DealDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return notFound();

  const { data: deal } = (await supabase
    .from("deals")
    .select(
      `
            *,
            contacts (
                id, first_name, last_name, company, email, phone, avatar_url
            )
        `,
    )
    .eq("id", params.id)
    .eq("user_id", user.id)
    .single()) as { data: any };

  if (!deal) return notFound();

  const contact = Array.isArray(deal.contacts)
    ? deal.contacts[0]
    : deal.contacts;

  return (
    <div className="flex flex-col h-full bg-[#050810] text-white selection:bg-blue-500/30">
      {/* Header */}
      <div className="px-6 py-5 border-b border-white/5 bg-[#0a0f1d]">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/crm"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition"
            >
              <ArrowLeft size={16} />
            </Link>
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-white/40 mb-1">
                <Link href="/crm" className="hover:text-white/80 transition">
                  CRM
                </Link>
                <ChevronRight size={12} />
                <span>Deals</span>
              </div>
              <h1 className="text-xl font-bold font-syne text-white">
                {deal.title}
              </h1>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/50 mb-0.5 font-medium uppercase tracking-wider">
              Deal Value
            </p>
            <p className="text-xl font-bold font-dm-mono text-emerald-400">
              {formatCurrency(deal.value)}
            </p>
          </div>
        </div>
      </div>

      <main className="flex-1 overflow-y-auto w-full">
        <div className="max-w-6xl mx-auto p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 1. Deal & Contact Info Column */}
            <div className="lg:col-span-1 space-y-6">
              {/* Deal Details Card */}
              <div className="bg-[#0a0f1d] border border-white/5 rounded-xl p-5 shadow-sm">
                <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Deal
                  Details
                </h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] text-white/40 uppercase font-semibold mb-1">
                      Stage
                    </p>
                    <span className="inline-block px-2.5 py-1 rounded bg-[#1f2937] text-white/90 text-xs font-semibold capitalize border border-white/10">
                      {deal.stage}
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] text-white/40 uppercase font-semibold mb-1">
                      Created
                    </p>
                    <p className="text-sm text-white/80 font-medium">
                      {formatDateRelative(deal.created_at)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Contact Card */}
              <div className="bg-[#0a0f1d] border border-white/5 rounded-xl p-5 shadow-sm">
                <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                  <User size={14} className="text-white/40" /> Associated
                  Contact
                </h2>
                {contact ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-sm">
                        {contact.first_name?.[0]}
                        {contact.last_name?.[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-white/90">
                          {contact.first_name} {contact.last_name}
                        </p>
                        {contact.company && (
                          <p className="text-xs text-white/50 flex items-center gap-1 mt-0.5">
                            <Building2 size={10} /> {contact.company}
                          </p>
                        )}
                      </div>
                    </div>
                    {contact.email && (
                      <div className="flex items-center gap-2 text-xs text-white/60 bg-white/5 p-2 rounded-lg border border-white/5">
                        <Mail size={12} className="text-white/40 shrink-0" />
                        <span className="truncate">{contact.email}</span>
                      </div>
                    )}
                    {contact.phone && (
                      <div className="flex items-center gap-2 text-xs text-white/60 bg-white/5 p-2 rounded-lg border border-white/5">
                        <Phone size={12} className="text-white/40 shrink-0" />
                        <span>{contact.phone}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-white/40 text-center py-4 bg-white/5 rounded-xl border border-white/5 border-dashed">
                    No contact associated.
                  </p>
                )}
              </div>
            </div>

            {/* 2. Content Column - Tabs */}
            <div className="lg:col-span-2 space-y-6">
              <DealContentTabs deal={deal} contact={contact} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// ─── Extracted Tabs Component to use client state ──────────────────────────────────
("use client");
import { useState } from "react";

function DealContentTabs({ deal, contact }: { deal: any; contact: any }) {
  const [tab, setTab] = useState<"proposals" | "emails" | "files" | "portal">(
    "emails",
  );

  return (
    <div className="bg-[#0a0f1d] border border-white/5 rounded-xl shadow-sm overflow-hidden flex flex-col h-full min-h-[600px]">
      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-white/5 px-4 pt-3 shrink-0 bg-[#050810]/50">
        {(["emails", "proposals", "files", "portal"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-2.5 text-sm font-medium capitalize transition-colors relative"
            style={{
              color:
                tab === t ? "var(--text-primary)" : "var(--text-secondary)",
            }}
          >
            {t}
            {tab === t && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 rounded-t-full" />
            )}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 p-5 overflow-y-auto">
        {tab === "emails" && (
          <div className="h-full">
            {contact ? (
              <ContactEmails contactId={contact.id} />
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-center opacity-50 border border-white/5 rounded-xl border-dashed h-full">
                <Mail size={32} className="mb-4 text-white/40" />
                <p className="text-sm font-medium">No Contact Attached</p>
                <p className="text-xs mt-1 max-w-[200px]">
                  Please associate a contact with this deal to view email
                  history.
                </p>
              </div>
            )}
          </div>
        )}

        {tab === "proposals" && (
          <div className="text-black h-full">
            <DealProposalsList dealId={deal.id} contactId={contact?.id} />
          </div>
        )}

        {tab === "files" && (
          <div className="text-black h-full bg-white rounded-xl overflow-hidden border border-white/10">
            <FileAttachments moduleType="deal" linkedId={deal.id} />
          </div>
        )}

        {tab === "portal" && (
          <div className="text-black h-full bg-white rounded-xl overflow-hidden border border-white/10 p-4">
            <PortalManager dealId={deal.id} contactId={contact?.id} />
          </div>
        )}
      </div>
    </div>
  );
}
