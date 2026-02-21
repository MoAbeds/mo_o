"use client";

import { useQuery } from "@tanstack/react-query";
import { History, Search, FileText, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AuditLogPage() {
  const supabase = createClient();

  const { data: logs, isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => {
      const { data } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    },
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold font-syne mb-2">Audit Ledger</h1>
        <p className="text-white/50 text-sm">
          A tamper-evident history of critical system events and data mutations.
        </p>
      </div>

      <div className="bg-[#0a0f1d] border border-white/5 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-white/5 flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by Action, Table, or ID..."
              className="w-full bg-[#131b2c] border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button className="px-4 py-2 border border-white/10 rounded-lg text-sm font-semibold hover:bg-white/5 transition-colors text-white">
            Filter
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#131b2c]/50 text-white/40 font-semibold tracking-wider text-[10px] uppercase">
              <tr>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Event Context</th>
                <th className="px-6 py-4">IP Address</th>
                <th className="px-6 py-4">Resource ID</th>
                <th className="px-6 py-4 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-white/30">
                    Loading Ledger Data...
                  </td>
                </tr>
              ) : logs?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-white/30">
                    No audit logs found.
                  </td>
                </tr>
              ) : (
                logs?.map((log: any) => (
                  <tr key={log.id} className="hover:bg-white/[0.02] group">
                    <td className="px-6 py-4 text-white/50 font-mono text-xs">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            log.action === "CREATE"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : log.action === "DELETE"
                                ? "bg-red-500/10 text-red-400"
                                : log.action === "EXPORT"
                                  ? "bg-purple-500/10 text-purple-400"
                                  : "bg-blue-500/10 text-blue-400"
                          }`}
                        >
                          {log.action}
                        </span>
                        <span className="text-white/80 font-medium">
                          {log.table_name || "SYSTEM"}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-white/50 font-mono text-xs">
                      {log.ip_address || "Internal"}
                    </td>
                    <td className="px-6 py-4 text-white/50 font-mono text-[10px] truncate max-w-[120px]">
                      {log.record_id}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-white/40 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1 text-xs">
                        View Diff <ChevronRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
