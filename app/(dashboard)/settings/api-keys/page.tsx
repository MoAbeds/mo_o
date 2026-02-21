"use client";

import { useQuery } from "@tanstack/react-query";
import { Key, Copy, Plus, Trash2, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

export default function ApiKeysPage() {
  const supabase = createClient();

  const { data: keys, isLoading } = useQuery({
    queryKey: ["api-keys"],
    queryFn: async () => {
      const { data } = await supabase
        .from("api_keys")
        .select("*")
        .order("created_at", { ascending: false });
      return data || [];
    },
  });

  const mockGenerate = () => {
    toast.success("API Key generated successfully. Make sure to copy it now.");
    // In a real flow, a secure modal shows the raw key once.
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold font-syne mb-2">
            Programmatic Access
          </h1>
          <p className="text-white/50 text-sm">
            Issue scoped API keys to interact with your data programmatically
            from external services.
          </p>
        </div>
        <button
          onClick={mockGenerate}
          className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 font-bold rounded-lg transition-colors flex items-center gap-2 text-sm shadow-xl shadow-indigo-500/20"
        >
          <Plus size={16} /> Create New Secret Key
        </button>
      </div>

      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex gap-3 text-amber-200/80">
        <ShieldAlert className="text-amber-500 shrink-0 mt-0.5" size={18} />
        <div className="text-sm">
          <p className="font-bold text-amber-500 mb-1">
            Treat your keys like passwords
          </p>
          <p>
            API keys grant programmatic access to your APEX OS data. Never embed
            them in public frontends (React/Next.js client code) or commit them
            to public version control repositories.
          </p>
        </div>
      </div>

      <div className="bg-[#0a0f1d] border border-white/5 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#131b2c]/50 text-white/40 font-semibold tracking-wider text-[10px] uppercase">
              <tr>
                <th className="px-6 py-4">Key Name</th>
                <th className="px-6 py-4">Key Prefix</th>
                <th className="px-6 py-4">Created On</th>
                <th className="px-6 py-4">Last Used</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-white/30">
                    Loading Keys...
                  </td>
                </tr>
              ) : keys?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center border-none">
                    <div className="inline-flex h-12 w-12 bg-white/5 rounded-full items-center justify-center mb-4">
                      <Key className="text-white/40" />
                    </div>
                    <p className="text-white/70 font-semibold mb-1">
                      No API keys found.
                    </p>
                    <p className="text-white/40 text-xs">
                      Create an API key to authenticate external systems.
                    </p>
                  </td>
                </tr>
              ) : (
                keys?.map((key: any) => (
                  <tr key={key.id} className="hover:bg-white/[0.02] group">
                    <td className="px-6 py-4 font-bold text-white/90">
                      {key.name}
                    </td>
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-2 bg-[#131b2c] border border-white/10 px-2 py-1 rounded font-mono text-xs text-white/70">
                        <span>{key.prefix}••••••••••••</span>
                        <button
                          className="text-white/30 hover:text-white transition-colors"
                          title="Copy ID"
                        >
                          <Copy size={12} />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-white/50 text-xs">
                      {new Date(key.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-white/50 text-xs">
                      {key.last_used_at
                        ? new Date(key.last_used_at).toLocaleDateString()
                        : "Never"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        className="text-white/30 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-white/5 inline-flex items-center gap-2 text-xs font-semibold"
                        title="Revoke Key"
                      >
                        <Trash2 size={14} /> Revoke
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
