// satnaing/shadcn-admin · src/features/settings/profile/{index,profile-form}.tsx + components/content-section.tsx
import { Separator } from "@ssn/ui/components/separator";
import { InvoiceForm } from "../../invoice";

export default function InvoicePage() {
  return (
    <section className="flex flex-1 flex-col">
      <h1 className="text-lg font-medium">Faktur Pembelian</h1>
      <p className="text-sm text-muted-foreground">
        Catat barang yang diterima dari supplier tanpa Purchase Order.
      </p>
      <Separator className="my-4" />
      <div className="w-full pe-4 pb-12 lg:max-w-xl">
        <InvoiceForm option="a" />
      </div>
    </section>
  );
}
