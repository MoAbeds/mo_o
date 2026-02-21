import { InvoiceBuilder } from "@/components/finances/InvoiceBuilder";

export default function EditInvoicePage({
  params,
}: {
  params: { id: string };
}) {
  return <InvoiceBuilder invoiceId={params.id} />;
}
