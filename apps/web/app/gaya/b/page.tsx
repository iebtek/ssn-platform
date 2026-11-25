// Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/overview/layout.tsx
"use client";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "./_ui/card";
import { SectionCards } from "./section-cards";
import { RecentPurchases } from "./recent";
import { AreaGraph } from "./area-graph";
import { BarGraph } from "./bar-graph";
import { PieGraph } from "./pie-graph";

export default function Dashboard() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Beranda Central Kitchen</h1>
      <SectionCards />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <div className="min-w-0 lg:col-span-4">
          <AreaGraph />
        </div>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Faktur terakhir</CardTitle>
            <CardDescription>Pembelian yang sudah final.</CardDescription>
          </CardHeader>
          <CardContent>
            <RecentPurchases />
          </CardContent>
        </Card>
        <div className="min-w-0 lg:col-span-4">
          <BarGraph />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <PieGraph />
        </div>
      </div>
    </div>
  );
}
