// shadcn-ui/ui · apps/v4/app/(app)/examples/tasks/page.tsx + components/data-table.tsx
import { StockTable } from "../../stock-table";

export default function StockPage() {
  return (
    <section className="flex h-full min-w-0 flex-1 flex-col gap-8 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Daftar Stok</h1>
          <p className="text-muted-foreground">Pergerakan barang · November 2026</p>
        </div>
      </div>
      <StockTable option="c" />
    </section>
  );
}
