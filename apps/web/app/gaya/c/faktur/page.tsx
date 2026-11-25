// shadcn-ui/ui · apps/v4/registry/new-york-v4/examples/field-demo.tsx
import { InvoiceForm } from "../../invoice";

export default function InvoicePage() {
  return (
    <section className="mx-auto w-full max-w-md px-4 py-6">
      <h1 className="sr-only">Faktur Pembelian</h1>
      <InvoiceForm option="c" />
    </section>
  );
}
