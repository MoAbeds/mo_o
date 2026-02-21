"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  Plus,
  Loader2,
  ArrowRight,
  ExternalLink,
  PenTool,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export function DealProposalsList({
  dealId,
  contactId,
}: {
  dealId: string;
  contactId?: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const { data: proposals, isLoading } = useQuery({
    queryKey: ["proposals", dealId],
    queryFn: async () => {
      const res = await fetch(`/api/proposals?deal_id=${dealId}`);
      if (!res.ok) throw new Error("Failed to fetch proposals");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "New Proposal",
          deal_id: dealId,
          contact_id: contactId,
        }),
      });
      if (!res.ok) throw new Error("Failed to create proposal");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["proposals", dealId] });
      router.push(`/crm/proposals/${data.id}/edit`);
    },
  });

  const handleCreate = () => {
    setCreating(true);
    createMutation.mutate(undefined, {
      onSettled: () => setCreating(false),
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "signed":
        return <CheckCircle2 size={16} className="text-emerald-500" />;
      case "sent":
      case "viewed":
        return <Clock size={16} className="text-amber-500" />;
      default:
        return <PenTool size={16} className="text-gray-400" />;
    }
  };

  return (
    <div className="bg-[#0a0f1d] border border-white/5 rounded-xl flex flex-col min-h-[300px] overflow-hidden shadow-sm relative text-white">
      <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/[0.02] shrink-0">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText size={16} className="text-blue-500" />
            Proposals & Contracts
          </h2>
          <p className="text-xs text-white/50 mt-1">
            Manage documents linked to this deal.
          </p>
        </div>
        <button
          onClick={handleCreate}
          disabled={creating}
          className="flex items-center gap-2 text-xs font-semibold bg-white text-[#0a0f1d] hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
        >
          {creating ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Plus size={14} />
          )}
          Create
        </button>
      </div>

      <div className="flex-1 p-5 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-white/20" />
          </div>
        ) : !proposals || proposals.length === 0 ? (
          <div className="text-center py-12 flex flex-col items-center justify-center opacity-60 h-full">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-3">
              <FileText size={20} className="text-white/40" />
            </div>
            <p className="text-sm text-white/70 font-medium">
              No proposals yet
            </p>
            <p className="text-xs text-white/40 mt-1 max-w-[200px]">
              Create an interactive proposal or contract for this deal.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {proposals.map((proposal: any) => (
              <div
                key={proposal.id}
                className="group flex items-center justify-between p-4 bg-[#131b2c] border border-white/5 rounded-xl hover:border-white/20 transition-all cursor-pointer"
                onClick={() =>
                  router.push(`/crm/proposals/${proposal.id}/edit`)
                }
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center">
                    {getStatusIcon(proposal.status)}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors">
                      {proposal.title}
                    </h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-white/40">
                      <span className="capitalize px-2 py-0.5 rounded-md bg-white/5 font-medium">
                        {proposal.status}
                      </span>
                      <span>{formatCurrency(proposal.total_value || 0)}</span>
                      {proposal.valid_until && (
                        <span>
                          Valid to{" "}
                          {new Date(proposal.valid_until).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {proposal.public_token && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(
                          `/proposal/${proposal.public_token}`,
                          "_blank",
                        );
                      }}
                      className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-colors"
                      title="View Public Link"
                    >
                      <ExternalLink size={16} />
                    </button>
                  )}
                  <ArrowRight
                    size={16}
                    className="text-white/20 group-hover:text-white/60 transition-colors"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
