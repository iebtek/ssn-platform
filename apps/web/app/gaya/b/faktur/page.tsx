// Kiranism/next-shadcn-dashboard-starter · src/features/products/components/product-form.tsx
import { Card, CardContent, CardHeader } from "../_ui/card";
import { InvoiceForm } from "../../invoice";

export default function InvoicePage() {
  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader>
        <h1 className="text-left text-2xl font-bold">Faktur Pembelian</h1>
      </CardHeader>
      <CardContent>
        <InvoiceForm option="b" />
      </CardContent>
    </Card>
  );
}
