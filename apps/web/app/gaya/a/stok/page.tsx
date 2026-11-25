// satnaing/shadcn-admin · src/features/tasks/index.tsx + components/tasks-table.tsx
import Link from "next/link";
import { StockTable } from "../../stock-table";
import { Button } from "@ssn/ui/components/button";
import { Plus } from "lucide-react";

export default function StockPage() {
  return (
    <section className="flex flex-1 flex-col gap-4 sm:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daftar Stok</h1>
          <p className="text-muted-foreground">Pergerakan barang · November 2026</p>
        </div>
        <Button asChild>
          <Link href="/gaya/a/faktur/">
            <Plus />
            Buat faktur
          </Link>
        </Button>
      </div>
      <StockTable option="a" />
    </section>
  );
}
