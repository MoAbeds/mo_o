"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Plus,
  X,
  Search,
  MoreVertical,
  Trash2,
  Mail,
  ExternalLink,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { format } from "date-fns";
import {
  useContactLists,
  useCreateContactList,
  useDeleteContactList,
  useContactListMembers,
  useAddContactsToList,
  useRemoveContactFromList,
} from "@/lib/hooks/useColdEmail";
import { CRMContactPicker } from "@/components/cold-email/CRMContactPicker";
import type { ContactList } from "@/types/cold-email";

// ─── List Detail View ────────────────────────────────────────────────────────
function ListDetailView({
  list,
  onBack,
}: {
  list: ContactList;
  onBack: () => void;
}) {
  const { data: members = [], isLoading } = useContactListMembers(list.id);
  const removeContact = useRemoveContactFromList();
  const addContacts = useAddContactsToList();
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2
              className="text-2xl font-bold"
              style={{
                fontFamily: "var(--font-syne)",
                color: "var(--text-primary)",
              }}
            >
              {list.name}
            </h2>
            <div
              className="flex items-center gap-2 text-sm mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              <span>{members.length} Contacts</span>
              <span className="w-1 h-1 rounded-full bg-current opacity-50" />
              <span>
                Created {format(new Date(list.created_at), "MMM d, yyyy")}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={() => setShowPicker(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all hover:opacity-90 active:scale-95"
          style={{ background: "var(--color-crm)", color: "#000" }}
        >
          <Plus size={16} />
          Add Contacts
        </button>
      </div>

      {/* List Members Table */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{ borderColor: "var(--border)", background: "var(--bg-card)" }}
      >
        {isLoading ? (
          <div
            className="p-8 text-center text-sm"
            style={{ color: "var(--text-muted)" }}
          >
            <Loader2 className="animate-spin mx-auto mb-2" size={24} /> Loading
            contacts...
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center">
            <div
              className="inline-flex items-center justify-center w-12 h-12 rounded-full mb-4"
              style={{
                background: "rgba(255,255,255,0.05)",
                color: "var(--text-muted)",
              }}
            >
              <Users size={24} />
            </div>
            <h3
              className="text-lg font-medium mb-1"
              style={{ color: "var(--text-primary)" }}
            >
              No contacts in this list
            </h3>
            <p
              className="text-sm mb-6"
              style={{ color: "var(--text-secondary)" }}
            >
              Add some contacts from your CRM to get started.
            </p>
            <button
              onClick={() => setShowPicker(true)}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-colors"
              style={{
                background: "rgba(255,255,255,0.05)",
                color: "var(--text-primary)",
              }}
            >
              Import from CRM
            </button>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead
              style={{
                borderBottom: "1px solid var(--border)",
                background: "rgba(0,0,0,0.2)",
              }}
            >
              <tr>
                <th
                  className="px-6 py-3 font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Name
                </th>
                <th
                  className="px-6 py-3 font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Email
                </th>
                <th
                  className="px-6 py-3 font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Company
                </th>
                <th
                  className="px-6 py-3 font-medium text-right"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Added
                </th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody
              className="divide-y"
              style={{ borderColor: "var(--border)" }}
            >
              {members.map((m) => (
                <tr
                  key={m.id}
                  className="group hover:bg-white/5 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div
                      className="font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {m.contact.first_name} {m.contact.last_name}
                    </div>
                    {m.contact.title && (
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {m.contact.title}
                      </div>
                    )}
                  </td>
                  <td
                    className="px-6 py-4"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {m.contact.email}
                  </td>
                  <td
                    className="px-6 py-4"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {m.contact.company || "-"}
                  </td>
                  <td
                    className="px-6 py-4 text-right"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {format(new Date(m.added_at), "MMM d")}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      title="Remove from list"
                      onClick={() =>
                        removeContact.mutate({
                          listId: list.id,
                          contactId: m.contact_id,
                        })
                      }
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-white/10 transition-all"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Contact Picker Modal */}
      {showPicker && (
        <CRMContactPicker
          onClose={() => setShowPicker(false)}
          existingContactIds={members.map((m: any) => m.contact_id)}
          onSelect={(ids) =>
            addContacts.mutate({ listId: list.id, contactIds: ids })
          }
        />
      )}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────
export default function ContactListsPage() {
  const { data: lists = [], isLoading } = useContactLists();
  const createList = useCreateContactList();
  const deleteList = useDeleteContactList();

  const [selectedList, setSelectedList] = useState<ContactList | null>(null);
  const [search, setSearch] = useState("");
  const [showCreateMenu, setShowCreateMenu] = useState(false);

  if (selectedList) {
    return (
      <ListDetailView
        list={selectedList}
        onBack={() => setSelectedList(null)}
      />
    );
  }

  const filtered = lists.filter((l) =>
    l.name.toLowerCase().includes(search.toLowerCase()),
  );

  const handleCreateList = () => {
    const name = prompt("List name:");
    if (!name) return;
    createList.mutate(
      { name, source: "manual" },
      {
        onSuccess: (data) => setSelectedList(data),
      },
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-3xl font-bold"
            style={{
              fontFamily: "var(--font-syne)",
              color: "var(--text-primary)",
            }}
          >
            Contact Lists
          </h1>
          <p
            className="text-sm mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Manage audiences for your outbound campaigns
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2"
              size={16}
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              placeholder="Search lists..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent pl-9 pr-4 py-2 rounded-xl text-sm outline-none transition-all w-[240px]"
              style={{
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
              onFocus={(e) => (e.target.style.borderColor = "var(--color-crm)")}
              onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
            />
          </div>

          <div className="relative">
            <button
              onClick={handleCreateList}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all active:scale-95"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            >
              <Plus size={16} />
              New List
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div
            className="col-span-full py-12 text-center text-sm"
            style={{ color: "var(--text-muted)" }}
          >
            Loading lists...
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="col-span-full py-20 text-center border rounded-2xl border-dashed"
            style={{ borderColor: "var(--border)" }}
          >
            <Users
              size={32}
              className="mx-auto mb-4"
              style={{ color: "var(--text-muted)" }}
            />
            <h3
              className="text-lg font-medium mb-1"
              style={{ color: "var(--text-primary)" }}
            >
              No lists found
            </h3>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Create a contact list to start organizing your prospects.
            </p>
          </div>
        ) : (
          filtered.map((list) => (
            <motion.div
              layout
              key={list.id}
              onClick={() => setSelectedList(list)}
              className="group relative rounded-2xl p-5 transition-all cursor-pointer hover:-translate-y-1"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
              }}
            >
              <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteList.mutate(list.id);
                  }}
                  className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-400 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.05)" }}
                >
                  <Users size={20} style={{ color: "var(--color-crm)" }} />
                </div>
                <h3
                  className="font-medium truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  {list.name}
                </h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: "var(--text-secondary)" }}>
                    Contacts
                  </span>
                  <span
                    className="font-mono font-medium"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {list.contact_count}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: "var(--text-secondary)" }}>
                    Created
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>
                    {format(new Date(list.created_at), "MMM d, yyyy")}
                  </span>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
