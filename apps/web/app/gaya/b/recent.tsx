// Kiranism/next-shadcn-dashboard-starter · src/features/overview/components/recent-sales.tsx
import { recent } from "../demo-data";
import { formatRupiah } from "@ssn/domain";

export function RecentPurchases() {
  return (
    <div className="space-y-8">
      {recent.map((purchase) => (
        <div key={purchase.number} className="flex items-center gap-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm">
            {purchase.supplier
              .split(" ")
              .map((word) => word[0])
              .slice(0, 2)
              .join("")}
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-1">
            <div className="space-y-1">
              <p className="text-sm leading-none font-medium">{purchase.supplier}</p>
              <p className="text-sm text-muted-foreground">{purchase.number}</p>
            </div>
            <div className="font-medium">{formatRupiah(purchase.amount)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
