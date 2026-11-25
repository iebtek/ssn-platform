// Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/product/page.tsx + src/features/products/components/product-tables/index.tsx
import Link from "next/link";
import { StockTable } from "../../stock-table";
import { Button } from "@ssn/ui/components/button";
import { Plus } from "lucide-react";

export default function StockPage() {
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daftar Stok</h1>
          <p className="text-muted-foreground">Pergerakan barang · November 2026</p>
        </div>
        <Button asChild>
          <Link href="/gaya/b/faktur/">
            <Plus />
            Buat faktur
          </Link>
        </Button>
      </div>
      <StockTable option="b" />
    </section>
  );
}
