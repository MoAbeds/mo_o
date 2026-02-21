"use client";

import { useState, useEffect } from "react";
import { Loader2, Download, CheckCircle, Clock } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export default function PublicInvoicePage({
  params,
}: {
  params: { token: string };
}) {
  const [invoice, setInvoice] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    fetch(`/api/public/invoices/${params.token}`)
      .then((res) => {
        if (!res.ok) throw new Error("Invoice not found");
        return res.json();
      })
      .then((data) => setInvoice(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params.token]);

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const handlePayment = async () => {
    setProcessingPayment(true);
    try {
      const res = await fetch(
        `/api/invoices/${invoice.id}/stripe/create-payment-link`,
        {
          method: "POST",
        },
      );
      const data = await res.json();

      if (data.url) {
        window.location.href = data.url; // Redirect to Stripe Checkout
      } else {
        alert(data.error || "Failed to initialize payment");
      }
    } catch (error: any) {
      alert(error.message || "Failed to initialize payment");
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin text-gray-400" size={32} />
      </div>
    );

  if (error || !invoice)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-600">
        <div className="bg-white p-8 rounded-2xl shadow-sm text-center max-w-sm">
          <div className="w-16 h-16 bg-red-100 text-red-600 flex items-center justify-center rounded-full mx-auto mb-4">
            <CheckCircle />
          </div>
          <h1 className="text-xl font-bold mb-2">Invoice Not Found</h1>
          <p className="text-sm">
            The link you followed may be invalid or the invoice has been
            removed.
          </p>
        </div>
      </div>
    );

  const { contact, line_items, business_profile } = invoice;
  const profile = Array.isArray(business_profile)
    ? business_profile[0]
    : business_profile;

  const brandStyles = {
    "--brand-primary": profile?.brand_primary_color || "#4f46e5", // indigo-600
    "--brand-secondary": profile?.brand_secondary_color || "#818cf8", // indigo-400
    fontFamily:
      profile?.brand_font === "Outfit"
        ? "var(--font-outfit)"
        : profile?.brand_font === "Syne"
          ? "var(--font-syne)"
          : "var(--font-inter)",
  } as React.CSSProperties;

  return (
    <div
      className="min-h-screen bg-gray-50 text-gray-800 py-12 px-4"
      style={brandStyles}
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Status Bar */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {invoice.status === "paid" ? (
              <div className="flex items-center gap-2 text-green-600 font-medium">
                <CheckCircle size={20} /> Paid in Full
              </div>
            ) : invoice.status === "overdue" ? (
              <div className="flex items-center gap-2 text-red-600 font-medium">
                <Clock size={20} /> Overdue
              </div>
            ) : (
              <div className="flex items-center gap-2 text-indigo-600 font-medium">
                <Clock size={20} /> Payment Outstanding
              </div>
            )}
          </div>
          <div>
            {invoice.status !== "paid" && (
              <button
                onClick={handlePayment}
                disabled={processingPayment}
                className="text-white px-6 py-2 rounded-xl font-medium transition-colors shadow-sm flex items-center justify-center gap-2 min-w-[140px] disabled:opacity-50"
                style={{ backgroundColor: "var(--brand-primary)" }}
              >
                {processingPayment ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : null}
                {processingPayment
                  ? "Processing..."
                  : `Pay ${formatCurrency(invoice.amount_due, invoice.currency)}`}
              </button>
            )}
          </div>
        </div>

        {/* Main Invoice Card */}
        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden print:shadow-none print:border-none">
          <div className="p-8 md:p-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between gap-8 mb-12">
              <div>
                {profile?.logo_url ? (
                  <img
                    src={profile.logo_url}
                    alt="Logo"
                    className="w-16 h-16 object-contain mb-4"
                  />
                ) : null}
                <h2 className="text-xl font-bold text-gray-900 mb-1">
                  {profile?.business_name || "Business"}
                </h2>
                <div className="text-sm text-gray-500">
                  <p>{profile?.address_line1}</p>
                  <p>
                    {[profile?.city, profile?.state, profile?.postal_code]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <p>{profile?.country}</p>
                </div>
              </div>
              <div className="md:text-right">
                <h1 className="text-3xl font-bold text-gray-900 tracking-tight mb-2">
                  INVOICE
                </h1>
                <p className="text-gray-500 font-medium">
                  {invoice.invoice_number}
                </p>
                <div className="mt-4 text-sm">
                  <div className="flex justify-between md:justify-end gap-8 mb-1">
                    <span className="text-gray-500">Issued</span>
                    <span className="font-medium text-gray-900">
                      {formatDate(invoice.issue_date)}
                    </span>
                  </div>
                  <div className="flex justify-between md:justify-end gap-8">
                    <span className="text-gray-500">Due</span>
                    <span className="font-medium text-gray-900">
                      {formatDate(invoice.due_date)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Addresses */}
            <div className="mb-12 border-t border-gray-100 pt-8">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">
                Billed To
              </h3>
              <div className="text-gray-800">
                <p className="font-bold text-gray-900">
                  {[contact?.first_name, contact?.last_name]
                    .filter(Boolean)
                    .join(" ")}
                </p>
                {contact?.company && (
                  <p className="text-gray-600">{contact.company}</p>
                )}
                <p className="text-gray-600 mt-2">{contact?.address}</p>
                <p className="text-gray-600">
                  {[contact?.city, contact?.state, contact?.postal_code]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p className="text-gray-600">{contact?.country}</p>
              </div>
            </div>

            {/* Items */}
            <div className="mb-8">
              <div className="grid grid-cols-12 gap-4 pb-3 border-b-2 border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-wider">
                <div className="col-span-6 md:col-span-8">Description</div>
                <div className="col-span-2 text-center md:text-right">Qty</div>
                <div className="col-span-4 md:col-span-2 text-right">
                  Amount
                </div>
              </div>
              <div className="py-2">
                {line_items?.map((item: any) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-4 py-4 border-b border-gray-50 items-center"
                  >
                    <div className="col-span-6 md:col-span-8 text-gray-800 font-medium">
                      {item.description}
                    </div>
                    <div className="col-span-2 text-center md:text-right text-gray-600">
                      {item.quantity} ×{" "}
                      <span className="text-xs">
                        {formatCurrency(item.unit_price, invoice.currency)}
                      </span>
                    </div>
                    <div className="col-span-4 md:col-span-2 text-right font-medium text-gray-900 font-mono">
                      {formatCurrency(item.amount, invoice.currency)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="flex flex-col md:flex-row justify-between gap-8 pt-4">
              <div className="flex-1">
                {invoice.notes && (
                  <div className="mb-6">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                      Notes
                    </h4>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap">
                      {invoice.notes}
                    </p>
                  </div>
                )}
                {profile?.bank_details && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                      Payment Details
                    </h4>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap">
                      {profile.bank_details}
                    </p>
                  </div>
                )}
              </div>

              <div className="w-full md:w-64 space-y-3 shrink-0">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span className="font-mono text-gray-800">
                    {formatCurrency(invoice.subtotal, invoice.currency)}
                  </span>
                </div>
                {Number(invoice.discount_amount) > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>Discount</span>
                    <span className="font-mono text-gray-800">
                      -
                      {formatCurrency(
                        invoice.discount_amount,
                        invoice.currency,
                      )}
                    </span>
                  </div>
                )}
                {Number(invoice.tax_amount) > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>Tax ({invoice.tax_rate}%)</span>
                    <span className="font-mono text-gray-800">
                      {formatCurrency(invoice.tax_amount, invoice.currency)}
                    </span>
                  </div>
                )}

                <div className="pt-4 border-t-2 border-gray-100 flex justify-between items-center">
                  <span className="font-bold text-gray-900">Total</span>
                  <span
                    className="font-bold text-xl font-mono"
                    style={{ color: "var(--brand-primary)" }}
                  >
                    {formatCurrency(invoice.total, invoice.currency)}
                  </span>
                </div>

                {Number(invoice.amount_paid) > 0 && (
                  <>
                    <div className="flex justify-between text-gray-500 mt-2">
                      <span>Amount Paid</span>
                      <span className="font-mono text-gray-800">
                        -{formatCurrency(invoice.amount_paid, invoice.currency)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
                      <span className="font-medium text-gray-700">
                        Amount Due
                      </span>
                      <span className="font-bold text-lg text-gray-900 font-mono">
                        {formatCurrency(invoice.amount_due, invoice.currency)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action Bar Footer */}
          <div className="bg-gray-50 border-t border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-center gap-4 print:hidden">
            <p className="text-sm text-gray-500 text-center sm:text-left">
              Questions? Contact{" "}
              <a
                href={`mailto:${profile?.email}`}
                className="hover:underline"
                style={{ color: "var(--brand-primary)" }}
              >
                {profile?.email}
              </a>
            </p>
            <a
              href={`/api/invoices/${invoice.id}/pdf`}
              target="_blank"
              className="flex items-center gap-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors shadow-sm"
            >
              <Download size={16} /> Download PDF
            </a>
          </div>
        </div>

        {!profile?.remove_apex_branding && (
          <div className="text-center text-xs text-gray-400 py-8 print:hidden">
            Powered by Apex OS
          </div>
        )}
      </div>
    </div>
  );
}
