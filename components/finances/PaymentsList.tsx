"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency, formatDateRelative } from "@/lib/utils";
import {
  Loader2,
  ArrowUpRight,
  DollarSign,
  Calendar,
  Search,
} from "lucide-react";

export function PaymentsList() {
  const supabase = createClient();

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ["invoice_payments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoice_payments")
        .select(
          `
                    *,
                    invoice:invoices (
                        invoice_number,
                        contact:contacts (
                            first_name,
                            last_name,
                            company
                        )
                    )
                `,
        )
        .order("payment_date", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin text-gray-400" />
      </div>
    );
  }

  const totalCollected = payments.reduce(
    (acc, p: any) => acc + Number(p.amount),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <div className="text-gray-400 text-sm font-medium mb-1">
            Total Collected
          </div>
          <div className="text-2xl font-bold text-white">
            {formatCurrency(totalCollected, "USD")}
          </div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <div className="text-gray-400 text-sm font-medium mb-1">
            Total Transactions
          </div>
          <div className="text-2xl font-bold text-white">{payments.length}</div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col justify-center">
          <button className="bg-indigo-600 hover:bg-indigo-700 text-white w-full py-2.5 rounded-lg text-sm font-medium transition-colors flex justify-center items-center gap-2">
            View Stripe Dashboard <ArrowUpRight size={16} />
          </button>
        </div>
      </div>

      <div className="bg-[#1C1C1E] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
            <input
              type="text"
              placeholder="Search payments..."
              className="w-full bg-black/20 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>

        <table className="w-full text-left text-sm text-gray-300">
          <thead className="text-xs uppercase bg-black/20 text-gray-500">
            <tr>
              <th className="px-6 py-4 font-medium">Date</th>
              <th className="px-6 py-4 font-medium">Invoice</th>
              <th className="px-6 py-4 font-medium">Client</th>
              <th className="px-6 py-4 font-medium">Method</th>
              <th className="px-6 py-4 font-medium text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {payments.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-12 text-center text-gray-500"
                >
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                      <DollarSign size={24} className="text-gray-400" />
                    </div>
                    <p>No payments recorded yet</p>
                  </div>
                </td>
              </tr>
            ) : null}

            {payments.map((payment: any) => {
              // @ts-ignore
              const invoice = payment.invoice;
              // @ts-ignore
              const contact = invoice?.contact;

              return (
                <tr
                  key={payment.id}
                  className="hover:bg-white/5 transition-colors group"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      {formatDateRelative(payment.payment_date)}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium text-white">
                    {invoice?.invoice_number || "Unknown"}
                  </td>
                  <td className="px-6 py-4">
                    {contact ? (
                      <div className="flex flex-col">
                        <span className="text-gray-200">
                          {[contact.first_name, contact.last_name]
                            .filter(Boolean)
                            .join(" ")}
                        </span>
                        {contact.company && (
                          <span className="text-xs text-gray-500">
                            {contact.company}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-500 italic">
                        No Client Data
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-500/10 text-gray-400 border border-gray-500/20">
                      {payment.payment_method || "Manual"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-mono font-medium text-green-400">
                    +{formatCurrency(payment.amount, "USD")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
