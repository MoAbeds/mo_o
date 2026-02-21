import { useState, useEffect } from "react";
import {
  useBusinessProfile,
  useUpdateBusinessProfile,
} from "@/lib/hooks/useInvoices";
import { Loader2, Save } from "lucide-react";

export function BusinessProfileSettings() {
  const { data: profile, isLoading } = useBusinessProfile();
  const { mutate: updateProfile, isPending } = useUpdateBusinessProfile();
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    if (profile) setFormData(profile);
  }, [profile]);

  const handleChange = (e: any) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (isLoading)
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="animate-spin text-gray-500" />
      </div>
    );

  return (
    <div className="p-6 max-w-2xl text-sm">
      <h2 className="text-lg font-semibold mb-6">Business Profile</h2>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-gray-400 block mb-1">Business Name</label>
            <input
              name="business_name"
              value={formData.business_name || ""}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="text-gray-400 block mb-1">Owner Name</label>
            <input
              name="owner_name"
              value={formData.owner_name || ""}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="text-gray-400 block mb-1">Email</label>
            <input
              name="email"
              value={formData.email || ""}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="text-gray-400 block mb-1">Tax ID</label>
            <input
              name="tax_id"
              value={formData.tax_id || ""}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
          <div className="col-span-2">
            <label className="text-gray-400 block mb-1">
              Bank / Payment Details (Shown on invoices)
            </label>
            <textarea
              name="bank_details"
              value={formData.bank_details || ""}
              onChange={handleChange}
              className="w-full bg-black/20 border border-white/10 rounded-md p-3 h-24 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <h3 className="text-md font-semibold mt-8 mb-4 border-t border-white/10 pt-6">
          Invoice Defaults
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-gray-400 block mb-1">Prefix</label>
            <input
              name="invoice_prefix"
              value={formData.invoice_prefix || "INV"}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="text-gray-400 block mb-1">Next Number</label>
            <input
              type="number"
              name="invoice_next_number"
              value={formData.invoice_next_number || 1}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="text-gray-400 block mb-1">
              Payment Term (Days)
            </label>
            <input
              type="number"
              name="default_payment_terms"
              value={formData.default_payment_terms || 30}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={() => updateProfile(formData)}
            disabled={isPending}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-medium flex items-center shadow-sm"
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
}

export function InvoiceTemplates() {
  return (
    <div className="p-6 text-center text-gray-400">
      Templates interface coming soon. Use the standard builder for now.
    </div>
  );
}
