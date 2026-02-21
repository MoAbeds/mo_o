import { useState } from "react";
import { Loader2, Plus, FileText, Download } from "lucide-react";
import { useInvoices } from "@/lib/hooks/useInvoices";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

export function InvoicesList() {
  const [statusFilter, setStatusFilter] = useState("all");
  const { data: invoices = [], isLoading } = useInvoices(statusFilter);

  if (isLoading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="animate-spin text-muted-foreground" size={24} />
      </div>
    );
  }

  if (invoices.length === 0) {
    return (
      <div className="p-16 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center text-gray-500 mb-4">
          <FileText size={32} />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">No Invoices Found</h3>
        <p className="text-gray-400 mb-6">
          Create your first invoice to get paid faster.
        </p>
        <Link
          href="/finances/invoices/new"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm"
        >
          Create Invoice
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-4">
      {/* Status Tabs */}
      <div className="flex gap-2 mb-4 border-b border-white/5 pb-4">
        {[
          "all",
          "draft",
          "sent",
          "viewed",
          "partially_paid",
          "paid",
          "overdue",
          "cancelled",
        ].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-full capitalize transition-colors ${statusFilter === s ? "bg-indigo-500/20 text-indigo-400 font-medium" : "text-gray-400 hover:text-gray-200"}`}
          >
            {s.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-2">
        {invoices.map((inv: any) => (
          <div
            key={inv.id}
            className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-[#1e2330]/50 hover:bg-[#1e2330] transition-colors"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
                <FileText size={20} />
              </div>
              <div>
                <div className="font-medium text-sm text-gray-200">
                  {inv.invoice_number}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {inv.contact
                    ? `${inv.contact.first_name || ""} ${inv.contact.last_name || ""}`
                    : "Unknown Client"}
                  {inv.deal && (
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-white/5">
                      {inv.deal.title}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-8 text-right">
              <div>
                <div className="font-mono text-sm font-medium text-gray-200">
                  {formatCurrency(inv.total, inv.currency)}
                </div>
                <div className="text-xs text-gray-500 mt-1 uppercase tracker-wider">
                  <span
                    className={
                      inv.status === "paid"
                        ? "text-green-400"
                        : inv.status === "overdue"
                          ? "text-red-400"
                          : "text-yellow-400"
                    }
                  >
                    {inv.status.replace("_", " ")}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/finances/invoices/${inv.id}`}
                  className="text-xs font-medium bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg transition-colors"
                >
                  View
                </Link>
                <a
                  href={`/api/invoices/${inv.id}/pdf`}
                  target="_blank"
                  className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
                >
                  <Download size={16} />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
