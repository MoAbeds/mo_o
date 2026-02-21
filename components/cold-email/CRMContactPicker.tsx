"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, Check, Loader2 } from "lucide-react";
import { useContacts } from "@/lib/hooks/useCRM";

interface CRMContactPickerProps {
  onClose: () => void;
  onSelect: (contactIds: string[]) => void;
  existingContactIds?: string[];
}

export function CRMContactPicker({
  onClose,
  onSelect,
  existingContactIds = [],
}: CRMContactPickerProps) {
  const [search, setSearch] = useState("");
  const { data: contacts, isLoading } = useContacts(search);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleSelection = (id: string, isExisting: boolean) => {
    if (isExisting) return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleConfirm = async () => {
    if (selectedIds.size === 0) return;
    setIsSubmitting(true);
    try {
      await onSelect(Array.from(selectedIds));
      onClose();
    } catch (error) {
      console.error("Failed to add contacts:", error);
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-2xl overflow-hidden rounded-2xl flex flex-col"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            boxShadow: "0 24px 48px -12px rgba(0,0,0,0.5)",
            maxHeight: "80vh",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between p-4 border-b"
            style={{ borderColor: "var(--border)" }}
          >
            <div>
              <h2
                className="text-lg font-semibold"
                style={{
                  fontFamily: "var(--font-syne)",
                  color: "var(--text-primary)",
                }}
              >
                Import from CRM
              </h2>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Select contacts to add to this list.
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg transition-colors hover:bg-white/5"
              style={{ color: "var(--text-muted)" }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Search Bar */}
          <div
            className="p-4 border-b"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-card)",
            }}
          >
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                size={18}
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="text"
                placeholder="Search by name or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none transition-all"
                style={{
                  background: "rgba(0,0,0,0.2)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--color-crm)")
                }
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {isLoading ? (
              <div
                className="flex items-center justify-center p-8 text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                <Loader2 className="animate-spin mr-2" size={16} /> Loading
                contacts...
              </div>
            ) : contacts?.length === 0 ? (
              <div
                className="text-center p-8 text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                No contacts found. Try adjusting your search.
              </div>
            ) : (
              contacts?.map((contact) => {
                const isExisting = existingContactIds.includes(contact.id);
                const isSelected = selectedIds.has(contact.id);

                return (
                  <div
                    key={contact.id}
                    onClick={() => toggleSelection(contact.id, isExisting)}
                    className="flex items-center gap-4 p-3 rounded-xl transition-all cursor-pointer group"
                    style={{
                      background: isSelected
                        ? "rgba(234, 180, 20, 0.1)"
                        : "var(--bg-card)",
                      border: `1px solid ${isSelected ? "var(--color-crm)" : "var(--border)"}`,
                      opacity: isExisting ? 0.5 : 1,
                      pointerEvents: isExisting ? "none" : "auto",
                    }}
                  >
                    <div
                      className="w-5 h-5 rounded flex items-center justify-center border transition-colors"
                      style={{
                        borderColor: isSelected
                          ? "var(--color-crm)"
                          : "var(--border)",
                        background: isSelected
                          ? "var(--color-crm)"
                          : "transparent",
                      }}
                    >
                      {isSelected && <Check size={14} color="#000" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span
                          className="font-medium text-sm truncate"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {contact.first_name} {contact.last_name}
                        </span>
                        {isExisting && (
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full"
                            style={{
                              background: "rgba(255,255,255,0.1)",
                              color: "var(--text-muted)",
                            }}
                          >
                            Already in list
                          </span>
                        )}
                      </div>
                      <div
                        className="flex items-center gap-2 text-xs mt-0.5 truncate"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {contact.email}
                        {contact.company && (
                          <>
                            <span className="w-1 h-1 rounded-full opacity-50 bg-current" />
                            {contact.company}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div
            className="p-4 border-t flex justify-between items-center"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-card)",
            }}
          >
            <span
              className="text-sm font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              {selectedIds.size} selected
            </span>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-medium transition-colors hover:bg-white/5"
                style={{ color: "var(--text-primary)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={selectedIds.size === 0 || isSubmitting}
                className="px-5 py-2 rounded-xl text-sm font-semibold transition-transform active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center"
                style={{ background: "var(--color-crm)", color: "#000" }}
              >
                {isSubmitting && (
                  <Loader2 size={16} className="animate-spin mr-2" />
                )}
                Add to List
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
