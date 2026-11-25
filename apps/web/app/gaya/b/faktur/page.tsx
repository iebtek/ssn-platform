import { InvoiceForm } from "../../invoice";

export default function InvoicePage() {
  return (
    <section className="flex w-full max-w-invoice flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Faktur Pembelian</h1>
      <InvoiceForm />
    </section>
  );
}
