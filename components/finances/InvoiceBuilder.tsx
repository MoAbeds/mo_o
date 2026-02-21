"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Send,
  Plus,
  Trash2,
  Loader2,
  Download,
  Building,
} from "lucide-react";
import {
  useInvoice,
  useCreateInvoice,
  useUpdateInvoice,
  useSendInvoice,
} from "@/lib/hooks/useInvoices";
import { useContacts, useDeals } from "@/lib/hooks/useCRM";
import { formatCurrency } from "@/lib/utils";
import { FileAttachments } from "@/components/files/FileAttachments";

export function InvoiceBuilder({ invoiceId = "new" }: { invoiceId?: string }) {
  const router = useRouter();
  const isNew = invoiceId === "new";

  const { data: existingInvoice, isLoading: isFetching } =
    useInvoice(invoiceId);
  const { mutateAsync: createInvoice, isPending: isCreating } =
    useCreateInvoice();
  const { mutateAsync: updateInvoice, isPending: isUpdating } =
    useUpdateInvoice();
  const { mutateAsync: sendInvoice, isPending: isSending } = useSendInvoice();

  const { data: contacts = [] } = useContacts();
  const { data: deals = [] } = useDeals();

  const [formData, setFormData] = useState<any>({
    contact_id: "",
    deal_id: null,
    status: "draft",
    issue_date: new Date().toISOString().split("T")[0],
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0],
    currency: "USD",
    notes: "",
    discount_type: "fixed",
    discount_value: 0,
    tax_rate: 0,
  });

  const [lineItems, setLineItems] = useState([
    { description: "", quantity: 1, unit_price: 0, amount: 0, sort_order: 0 },
  ]);

  useEffect(() => {
    if (!isNew && existingInvoice) {
      setFormData({
        ...existingInvoice,
        contact_id: existingInvoice.contact_id || "",
        deal_id: existingInvoice.deal_id || null,
        issue_date: existingInvoice.issue_date || "",
        due_date: existingInvoice.due_date || "",
      });
      if (existingInvoice.line_items?.length > 0) {
        setLineItems(existingInvoice.line_items);
      }
    }
  }, [isNew, existingInvoice]);

  // Recalculate totals
  const subtotal = lineItems.reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
    0,
  );
  const discountAmount =
    formData.discount_type === "percent"
      ? subtotal * (Number(formData.discount_value) / 100)
      : Number(formData.discount_value);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = afterDiscount * (Number(formData.tax_rate) / 100);
  const total = afterDiscount + taxAmount;

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...lineItems];
    newItems[index] = { ...newItems[index], [field]: value };
    // auto-calc line amount
    if (field === "quantity" || field === "unit_price") {
      newItems[index].amount =
        Number(newItems[index].quantity) * Number(newItems[index].unit_price);
    }
    setLineItems(newItems);
  };

  const addLineItem = () => {
    setLineItems([
      ...lineItems,
      {
        description: "",
        quantity: 1,
        unit_price: 0,
        amount: 0,
        sort_order: lineItems.length,
      },
    ]);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    const payload = {
      ...formData,
      subtotal,
      discount_amount: discountAmount,
      tax_amount: taxAmount,
      total,
      amount_due: total,
      line_items: lineItems,
    };

    if (isNew) {
      const created = await createInvoice(payload);
      if (created) router.push(`/finances/invoices/${created.id}`);
    } else {
      await updateInvoice({ id: invoiceId, updates: payload });
    }
  };

  const handleSend = async () => {
    if (isNew) {
      alert("Please save the invoice first.");
      return;
    }
    if (!formData.contact_id) {
      alert("Please select a client to send to.");
      return;
    }
    const client = contacts.find((c: any) => c.id === formData.contact_id);
    if (!client || !client.email) {
      alert("Client must have an email address.");
      return;
    }
    await sendInvoice({ id: invoiceId, to: client.email });
  };

  if (isFetching)
    return (
      <div className="flex justify-center p-20">
        <Loader2 className="animate-spin text-gray-500" />
      </div>
    );

  const readOnly = !isNew && formData.status !== "draft";

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#0A0D14]">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-4 border-b border-white/10 shrink-0 bg-white/5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-white/10 rounded-lg text-gray-400 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold font-syne text-white">
              {isNew
                ? "New Invoice"
                : `Invoice ${formData.invoice_number || ""}`}
            </h1>
            {!isNew && (
              <div className="text-xs uppercase tracking-wider mt-1 text-gray-400">
                Status:{" "}
                <span className="text-white">
                  {formData.status.replace("_", " ")}
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isNew && (
            <a
              href={`/api/invoices/${invoiceId}/pdf`}
              target="_blank"
              className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center"
            >
              <Download className="mr-2 h-4 w-4" /> PDF
            </a>
          )}
          {!readOnly && (
            <button
              onClick={handleSave}
              disabled={isCreating || isUpdating}
              className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center shadow-sm"
            >
              {isCreating || isUpdating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {isNew ? "Create Draft" : "Save Draft"}
            </button>
          )}
          {!isNew &&
            (formData.status === "draft" || formData.status === "sent") && (
              <button
                onClick={handleSend}
                disabled={isSending}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center shadow-sm"
              >
                {isSending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                {formData.status === "sent" ? "Resend" : "Send"}
              </button>
            )}
        </div>
      </div>

      {/* Builder Area */}
      <div className="flex-1 overflow-auto p-6 md:p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Header Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">
                  Client
                </label>
                <select
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500 disabled:opacity-50"
                  value={formData.contact_id}
                  onChange={(e) =>
                    setFormData({ ...formData, contact_id: e.target.value })
                  }
                  disabled={readOnly}
                >
                  <option value="">Select a client...</option>
                  {contacts.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.first_name || ""} {c.last_name || ""}{" "}
                      {c.company ? `(${c.company})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">
                  Related Deal (Optional)
                </label>
                <select
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500 disabled:opacity-50"
                  value={formData.deal_id || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      deal_id: e.target.value || null,
                    })
                  }
                  disabled={readOnly}
                >
                  <option value="">No deal attached</option>
                  {deals
                    .filter(
                      (d: any) =>
                        !formData.contact_id ||
                        d.contact_id === formData.contact_id,
                    )
                    .map((d: any) => (
                      <option key={d.id} value={d.id}>
                        {d.title}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-gray-400 mb-1 block">
                  Issue Date
                </label>
                <input
                  type="date"
                  value={formData.issue_date}
                  onChange={(e) =>
                    setFormData({ ...formData, issue_date: e.target.value })
                  }
                  disabled={readOnly}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-gray-400 mb-1 block">
                  Due Date
                </label>
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) =>
                    setFormData({ ...formData, due_date: e.target.value })
                  }
                  disabled={readOnly}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden mt-8">
            <div className="grid grid-cols-12 gap-4 bg-white/5 p-4 text-xs font-semibold text-gray-400 border-b border-white/10">
              <div className="col-span-6 md:col-span-7">Description</div>
              <div className="col-span-2">Qty</div>
              <div className="col-span-3 md:col-span-2">Price</div>
              <div className="hidden md:block col-span-1 text-right">Total</div>
            </div>

            <div className="p-2 space-y-2">
              {lineItems.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-12 gap-2 md:gap-4 items-center group relative"
                >
                  <div className="col-span-6 md:col-span-7">
                    <input
                      placeholder="Item description..."
                      value={item.description}
                      onChange={(e) =>
                        handleItemChange(index, "description", e.target.value)
                      }
                      disabled={readOnly}
                      className="w-full px-4 py-2 rounded-lg bg-transparent border border-transparent hover:border-white/10 focus:border-indigo-500 focus:bg-white/5 transition-colors shadow-none outline-none text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="1"
                      step="0.1"
                      value={item.quantity}
                      onChange={(e) =>
                        handleItemChange(index, "quantity", e.target.value)
                      }
                      disabled={readOnly}
                      className="w-full px-2 py-2 rounded-lg bg-transparent border border-transparent hover:border-white/10 focus:border-indigo-500 focus:bg-white/5 transition-colors shadow-none outline-none text-center text-sm"
                    />
                  </div>
                  <div className="col-span-4 md:col-span-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                      $
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unit_price}
                      onChange={(e) =>
                        handleItemChange(index, "unit_price", e.target.value)
                      }
                      disabled={readOnly}
                      className="w-full px-4 py-2 rounded-lg bg-transparent border border-transparent hover:border-white/10 focus:border-indigo-500 focus:bg-white/5 transition-colors shadow-none pl-7 font-mono text-sm outline-none"
                    />
                  </div>
                  <div className="hidden md:block col-span-1 text-right font-mono text-sm pr-4">
                    {formatCurrency(item.amount)}
                  </div>
                  {!readOnly && (
                    <button
                      onClick={() => removeLineItem(index)}
                      className="absolute -left-12 opacity-0 group-hover:opacity-100 p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {!readOnly && (
              <div className="p-4 border-t border-white/10">
                <button
                  className="text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 px-4 py-2 rounded-xl text-sm font-medium flex items-center transition-colors shadow-sm"
                  onClick={addLineItem}
                >
                  <Plus className="mr-2 h-4 w-4" /> Add Item
                </button>
              </div>
            )}
          </div>

          {/* Footer / Totals */}
          <div className="flex flex-col md:flex-row justify-between gap-8 py-8 border-t border-white/10">
            <div className="flex-1">
              <label className="text-xs text-gray-400 mb-2 block">
                Client Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                disabled={readOnly}
                placeholder="Thank you for your business..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 h-28 resize-none text-sm"
              />
            </div>

            <div className="w-full md:w-72 space-y-3 font-mono text-sm">
              <div className="flex justify-between items-center text-gray-400">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>

              <div className="flex justify-between items-center text-gray-400 group relative">
                <span>Discount</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    disabled={readOnly}
                    value={formData.discount_value}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        discount_value: e.target.value,
                      })
                    }
                    className="w-16 h-7 text-right bg-transparent border border-white/10 rounded outline-none px-1 -mr-1"
                  />
                  <select
                    disabled={readOnly}
                    value={formData.discount_type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        discount_type: e.target.value,
                      })
                    }
                    className="bg-transparent border-none text-gray-400 text-xs outline-none cursor-pointer p-0 w-8"
                  >
                    <option value="fixed">$</option>
                    <option value="percent">%</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center text-gray-400">
                <span>Tax</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    disabled={readOnly}
                    value={formData.tax_rate}
                    onChange={(e) =>
                      setFormData({ ...formData, tax_rate: e.target.value })
                    }
                    className="w-16 h-7 text-right bg-transparent border border-white/10 rounded outline-none p-1"
                  />
                  <span>%</span>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-white/10 flex justify-between items-center">
                <span className="font-syne font-semibold text-base text-white">
                  Total
                </span>
                <span className="font-syne font-bold text-lg text-indigo-400">
                  {formatCurrency(total)}
                </span>
              </div>

              {!isNew && Number(formData.amount_paid) > 0 && (
                <div className="pt-3 mt-3 border-t border-white/10 flex justify-between items-center">
                  <span className="text-gray-400">Amount Due</span>
                  <span className="font-bold">
                    {formatCurrency(formData.amount_due)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {!isNew && (
            <div className="mt-8">
              <FileAttachments
                moduleType="invoice"
                linkedId={invoiceId!}
                title="Supporting Documents"
                description="Upload contracts, statements of work, or any other files related to this invoice."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
