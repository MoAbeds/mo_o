"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Loader2,
  Users,
  Search,
  Building2,
  Mail,
  Phone,
  ExternalLink,
} from "lucide-react";
import {
  useContacts,
  useDeals,
  useFollowUps,
  useCreateContact,
  useUpdateDeal,
} from "@/lib/hooks/useCRM";
import { formatDateRelative, formatCurrency, cn } from "@/lib/utils";
import { FileAttachments } from "@/components/files/FileAttachments";
import { ContactEmails } from "@/components/crm/ContactEmails";
import type { Contact, Deal, DealStage } from "@/types/database";

const STAGES: { key: DealStage; label: string; color: string }[] = [
  { key: "lead", label: "Lead", color: "#94a3b8" },
  { key: "qualified", label: "Qualified", color: "#3b82f6" },
  { key: "proposal", label: "Proposal", color: "#f59e0b" },
  { key: "negotiation", label: "Negotiation", color: "#f97316" },
  { key: "won", label: "Won", color: "#10b981" },
  { key: "lost", label: "Lost", color: "#ef4444" },
];

const STATUS_COLORS: Record<string, string> = {
  prospect: "var(--text-muted)",
  lead: "var(--color-tasks)",
  client: "var(--color-finance)",
  churned: "var(--color-health)",
};

// ─── Add Contact Modal ────────────────────────────────────────────────────────
function AddContactModal({ onClose }: { onClose: () => void }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const [workingHoursStart, setWorkingHoursStart] = useState("09:00");
  const [workingHoursEnd, setWorkingHoursEnd] = useState("17:00");
  const [status, setStatus] = useState<Contact["status"]>("prospect");
  const { mutateAsync, isPending } = useCreateContact();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await mutateAsync({
      first_name: firstName.trim(),
      last_name: lastName.trim() || null,
      company: company.trim() || null,
      email: email.trim() || null,
      phone: phone.trim() || null,
      timezone,
      working_hours_start: workingHoursStart,
      working_hours_end: workingHoursEnd,
      status,
      tags: [],
    } as any);
    onClose();
  }

  const inputCls = "w-full px-4 py-2.5 rounded-xl text-sm outline-none";
  const inputStyle = {
    background: "var(--bg-surface)",
    border: "1px solid var(--border)",
    color: "var(--text-primary)",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0"
        style={{ background: "rgba(5,8,16,0.7)", backdropFilter: "blur(4px)" }}
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          background: "var(--bg-elevated, #1a2332)",
          border: "1px solid var(--border-active)",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <h2
            className="font-semibold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            New Contact
          </h2>
          <button onClick={onClose} style={{ color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                First name *
              </label>
              <input
                autoFocus
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                placeholder="John"
                className={inputCls}
                style={inputStyle}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--color-crm)")
                }
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
            </div>
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Last name
              </label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Doe"
                className={inputCls}
                style={inputStyle}
              />
            </div>
          </div>
          <div>
            <label
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Company
            </label>
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme Corp"
              className={inputCls}
              style={inputStyle}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@acme.com"
                className={inputCls}
                style={inputStyle}
              />
            </div>
            <div>
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0100"
                className={inputCls}
                style={inputStyle}
              />
            </div>
          </div>
          <div className="grid grid-cols-6 gap-3">
            <div className="col-span-3">
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className={inputCls}
                style={inputStyle}
              >
                {Intl.supportedValuesOf?.("timeZone").map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                )) || <option value={timezone}>{timezone}</option>}
              </select>
            </div>
            <div className="col-span-3">
              <label
                className="text-xs mb-1 block"
                style={{ color: "var(--text-secondary)" }}
              >
                Working Hrs
              </label>
              <div className="flex gap-1 items-center">
                <input
                  type="time"
                  value={workingHoursStart}
                  onChange={(e) => setWorkingHoursStart(e.target.value)}
                  className="w-full px-2 py-2.5 rounded-lg text-xs outline-none"
                  style={inputStyle}
                />
                <span className="text-xs text-gray-500">-</span>
                <input
                  type="time"
                  value={workingHoursEnd}
                  onChange={(e) => setWorkingHoursEnd(e.target.value)}
                  className="w-full px-2 py-2.5 rounded-lg text-xs outline-none"
                  style={inputStyle}
                />
              </div>
            </div>
          </div>
          <div>
            <label
              className="text-xs mb-1 block"
              style={{ color: "var(--text-secondary)" }}
            >
              Status
            </label>
            <div className="grid grid-cols-4 gap-1">
              {(["prospect", "lead", "client", "churned"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className="py-1.5 rounded-lg text-xs font-medium capitalize transition-all"
                  style={{
                    background:
                      status === s
                        ? `${STATUS_COLORS[s]}22`
                        : "var(--bg-surface)",
                    color:
                      status === s ? STATUS_COLORS[s] : "var(--text-secondary)",
                    border: `1px solid ${status === s ? STATUS_COLORS[s] : "var(--border)"}`,
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <button
            type="submit"
            disabled={isPending || !firstName.trim()}
            className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "var(--color-crm)", color: "#fff" }}
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            Add Contact
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Contact Detail Modal ───────────────────────────────────────────────────────
function ContactDetailModal({
  contact,
  onClose,
}: {
  contact: Contact;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"info" | "files">("info");
  const initials = [contact.first_name[0], contact.last_name?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0"
        style={{ background: "rgba(5,8,16,0.7)", backdropFilter: "blur(4px)" }}
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col max-h-[85vh]"
        style={{
          background: "var(--bg-elevated, #1a2332)",
          border: "1px solid var(--border-active)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-5 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shrink-0"
              style={{
                background: `${STATUS_COLORS[contact.status ?? "prospect"]}22`,
                color: STATUS_COLORS[contact.status ?? "prospect"],
              }}
            >
              {contact.avatar_url ? (
                <img
                  src={contact.avatar_url}
                  className="w-full h-full rounded-xl object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div>
              <h2
                className="font-bold text-lg"
                style={{
                  fontFamily: "var(--font-syne)",
                  color: "var(--text-primary)",
                }}
              >
                {contact.first_name} {contact.last_name}
              </h2>
              {contact.company && (
                <div
                  className="text-sm flex items-center gap-1.5 mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <Building2 size={13} /> {contact.company}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="text-xs px-2.5 py-1 rounded-full capitalize font-semibold"
              style={{
                background: `${STATUS_COLORS[contact.status ?? "prospect"]}18`,
                color: STATUS_COLORS[contact.status ?? "prospect"],
              }}
            >
              {contact.status}
            </span>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/5 rounded-lg transition-colors"
              style={{ color: "var(--text-muted)" }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          className="flex items-center gap-1 px-6 pt-3 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          {(["info", "files"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-2 text-sm font-medium capitalize transition-colors relative"
              style={{
                color:
                  tab === t ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              {t}
              {tab === t && (
                <motion.div
                  layoutId="contact-tab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 rounded-t-full"
                />
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "info" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="p-4 rounded-xl border border-white/5 bg-white/5">
                  <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-white/50">
                    <Mail size={14} /> Email Address
                  </div>
                  <div className="text-sm text-white/90 font-medium">
                    {contact.email || (
                      <span className="text-white/30 italic">Not provided</span>
                    )}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-white/5 bg-white/5">
                  <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-white/50">
                    <Phone size={14} /> Phone Number
                  </div>
                  <div className="text-sm text-white/90 font-medium">
                    {contact.phone || (
                      <span className="text-white/30 italic">Not provided</span>
                    )}
                  </div>
                </div>
                <div className="col-span-2 p-4 rounded-xl border border-white/5 bg-white/5">
                  <div className="flex items-center justify-between mb-3 text-sm font-semibold text-white/50">
                    <span>Timezone & Hours</span>
                    {contact.timezone && (
                      <span className="text-xs bg-white/10 px-2 py-0.5 rounded text-white/70">
                        {contact.timezone}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-white/90 font-medium">
                    {contact.working_hours_start ? (
                      `${contact.working_hours_start.slice(0, 5)} - ${contact.working_hours_end?.slice(0, 5)}`
                    ) : (
                      <span className="text-white/30 italic">
                        Not configured
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* CRM Notes & Emails would go down here */}
            </div>
          )}

          {tab === "files" && (
            <div>
              <FileAttachments
                moduleType="contact"
                linkedId={contact.id}
                title="Contact Files"
                description="Upload contracts, NDAs, identification, or other documents specific to this contact."
              />
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ─── Contact card ─────────────────────────────────────────────────────────────
function ContactCard({
  contact,
  onClick,
}: {
  contact: Contact;
  onClick: () => void;
}) {
  const initials = [contact.first_name[0], contact.last_name?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase();
  return (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex items-center gap-3 p-3 rounded-xl transition-all hover:bg-white/5 cursor-pointer border border-transparent hover:border-white/10"
      style={{ background: "var(--bg-card)" }}
      onClick={onClick}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
        style={{
          background: `${STATUS_COLORS[contact.status ?? "prospect"]}22`,
          color: STATUS_COLORS[contact.status ?? "prospect"],
        }}
      >
        {contact.avatar_url ? (
          <img
            src={contact.avatar_url}
            className="w-full h-full rounded-xl object-cover"
          />
        ) : (
          initials
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div
          className="text-sm font-semibold"
          style={{ color: "var(--text-primary)" }}
        >
          {contact.first_name} {contact.last_name}
        </div>
        {contact.company && (
          <div
            className="text-xs flex items-center gap-1"
            style={{ color: "var(--text-secondary)" }}
          >
            <Building2 size={11} />
            {contact.company}
          </div>
        )}
        <div className="flex items-center gap-2 mt-0.5">
          {contact.email && (
            <span
              className="text-[11px]"
              style={{ color: "var(--text-muted)" }}
            >
              {contact.email}
            </span>
          )}
        </div>
      </div>
      <div className="shrink-0">
        <span
          className="text-[10px] px-2 py-0.5 rounded-full capitalize"
          style={{
            background: `${STATUS_COLORS[contact.status ?? "prospect"]}18`,
            color: STATUS_COLORS[contact.status ?? "prospect"],
          }}
        >
          {contact.status}
        </span>
      </div>
    </motion.div>
  );
}

// ─── Deal pipeline column ─────────────────────────────────────────────────────
function PipelineColumn({
  stage,
  deals,
  onMove,
}: {
  stage: (typeof STAGES)[0];
  deals: Deal[];
  onMove: (id: string, stage: DealStage) => void;
}) {
  const total = deals.reduce((s, d) => s + Number(d.value), 0);
  return (
    <div className="flex-1 min-w-[160px]">
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-1.5">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: stage.color }}
          />
          <span
            className="text-xs font-semibold"
            style={{ color: stage.color, fontFamily: "var(--font-dm-mono)" }}
          >
            {stage.label}
          </span>
        </div>
        <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
          {formatCurrency(total)}
        </span>
      </div>
      <div
        className="space-y-2 rounded-xl p-2 min-h-[200px]"
        style={{
          background: "rgba(255,255,255,0.02)",
          border: "1px solid var(--border-subtle, rgba(255,255,255,0.03))",
        }}
      >
        {deals.map((deal) => (
          <div
            key={deal.id}
            className="p-2.5 rounded-lg text-xs relative group hover:border-white/20 transition-colors"
            style={{
              background: "var(--bg-elevated, #1a2332)",
              border: "1px solid var(--border)",
            }}
          >
            <div
              className="font-medium truncate pr-4"
              style={{ color: "var(--text-primary)" }}
            >
              {deal.title}
            </div>
            <ExternalLink
              size={12}
              className="absolute top-2.5 right-2 text-white/10 group-hover:text-white/40 transition-colors"
            />
            <div
              className="font-bold mt-0.5"
              style={{ fontFamily: "var(--font-dm-mono)", color: stage.color }}
            >
              {formatCurrency(Number(deal.value))}
            </div>
            {(deal as any).contact && (
              <div
                className="text-[10px] mt-1 truncate"
                style={{ color: "var(--text-muted)" }}
              >
                {(deal as any).contact.first_name}{" "}
                {(deal as any).contact.last_name}
              </div>
            )}
            <a
              href={`/crm/deals/${deal.id}`}
              className="absolute inset-0 z-10 block"
              title="View Deal"
            />
          </div>
        ))}
        {deals.length === 0 && (
          <div
            className="text-center py-6 text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            Empty
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main CRM Page ────────────────────────────────────────────────────────────
export default function CRMPage() {
  const [tab, setTab] = useState<"contacts" | "pipeline" | "follow-ups">(
    "contacts",
  );
  const [search, setSearch] = useState("");
  const [showAddContact, setShowAddContact] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  const { data: contacts = [], isLoading: contactsLoading } = useContacts(
    search || undefined,
  );
  const { data: deals = [], isLoading: dealsLoading } = useDeals();
  const { data: followUps = [], isLoading: fuLoading } = useFollowUps();
  const { mutate: updateDeal } = useUpdateDeal();

  const dealsByStage = useMemo(
    () =>
      STAGES.reduce(
        (acc, s) => {
          acc[s.key] = deals.filter((d) => d.stage === s.key);
          return acc;
        },
        {} as Record<string, Deal[]>,
      ),
    [deals],
  );

  const pipelineValue = deals
    .filter((d) => !["won", "lost"].includes(d.stage))
    .reduce((s, d) => s + Number(d.value), 0);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div
        className="px-6 pt-6 pb-4 shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1
              className="text-xl font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              CRM
            </h1>
            <div className="flex items-center gap-4 mt-0.5">
              <span
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                {contacts.length} contacts
              </span>
              <span
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Pipeline: {formatCurrency(pipelineValue)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {tab === "contacts" && (
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                }}
              >
                <Search size={14} style={{ color: "var(--text-muted)" }} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search contacts…"
                  className="bg-transparent text-sm outline-none"
                  style={{ color: "var(--text-primary)", width: 180 }}
                />
              </div>
            )}
            <button
              onClick={() => setShowAddContact(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
              style={{ background: "var(--color-crm)", color: "#fff" }}
            >
              <Plus size={15} /> Add Contact
            </button>
          </div>
        </div>
        <div className="flex gap-1">
          {(["contacts", "pipeline", "follow-ups"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-all"
              style={{
                background: tab === t ? "var(--color-crm)" : "transparent",
                color: tab === t ? "#fff" : "var(--text-secondary)",
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {tab === "contacts" &&
          (contactsLoading ? (
            <div className="flex justify-center py-16">
              <Loader2
                size={24}
                className="animate-spin"
                style={{ color: "var(--text-muted)" }}
              />
            </div>
          ) : (
            <div className="space-y-2 max-w-3xl">
              {contacts.map((c) => (
                <ContactCard
                  key={c.id}
                  contact={c}
                  onClick={() => setSelectedContact(c)}
                />
              ))}
              {contacts.length === 0 && (
                <div
                  className="text-center py-16 text-sm"
                  style={{ color: "var(--text-muted)" }}
                >
                  No contacts found
                </div>
              )}
            </div>
          ))}

        {tab === "pipeline" &&
          (dealsLoading ? (
            <div className="flex justify-center py-16">
              <Loader2
                size={24}
                className="animate-spin"
                style={{ color: "var(--text-muted)" }}
              />
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-4">
              {STAGES.map((stage) => (
                <PipelineColumn
                  key={stage.key}
                  stage={stage}
                  deals={dealsByStage[stage.key] ?? []}
                  onMove={(id, s) => updateDeal({ id, stage: s })}
                />
              ))}
            </div>
          ))}

        {tab === "follow-ups" &&
          (fuLoading ? (
            <div className="flex justify-center py-16">
              <Loader2
                size={24}
                className="animate-spin"
                style={{ color: "var(--text-muted)" }}
              />
            </div>
          ) : (
            <div className="space-y-2 max-w-2xl">
              {followUps.map((fu) => (
                <div
                  key={fu.id}
                  className="flex items-center gap-3 p-3 rounded-xl"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div className="flex-1">
                    <div
                      className="text-sm font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {fu.title}
                    </div>
                    {(fu as any).contact && (
                      <div
                        className="text-xs"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {(fu as any).contact.first_name}{" "}
                        {(fu as any).contact.last_name}
                        {(fu as any).contact.company &&
                          ` · ${(fu as any).contact.company}`}
                      </div>
                    )}
                  </div>
                  <span
                    className="text-xs"
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      color:
                        new Date(fu.due_date) < new Date()
                          ? "var(--color-health)"
                          : "var(--text-muted)",
                    }}
                  >
                    {formatDateRelative(fu.due_date)}
                  </span>
                </div>
              ))}
              {followUps.length === 0 && (
                <div
                  className="text-center py-16 text-sm"
                  style={{ color: "var(--text-muted)" }}
                >
                  No pending follow-ups 🎉
                </div>
              )}
            </div>
          ))}
      </div>

      {showAddContact && (
        <AddContactModal onClose={() => setShowAddContact(false)} />
      )}
      {selectedContact && (
        <ContactDetailModal
          contact={selectedContact}
          onClose={() => setSelectedContact(null)}
        />
      )}
    </div>
  );
}
