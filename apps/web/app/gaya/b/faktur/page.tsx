import type { Viewport } from "next";
import { InvoiceForm } from "../../invoice";

export const viewport: Viewport = { viewportFit: "cover" };

export default function InvoicePage() {
  return (
    <section className="-mb-4 flex w-full max-w-invoice flex-1 flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Faktur Pembelian</h1>
      <InvoiceForm />
    </section>
  );
}
