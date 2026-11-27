// Tata letak dari Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/overview/layout.tsx.
"use client";
import { lazy, Suspense, useEffect, useState } from "react";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "../gaya/b/_ui/card";
import { SectionCards } from "../gaya/b/section-cards";
import { RecentPurchases } from "../gaya/b/recent";
import { bahanCK, kategoriCK, produkCK, satuanCK, supplierCK } from "./_bersama/master-ck";
const AreaGraph = lazy(() => import("../gaya/b/area-graph").then((m) => ({ default: m.AreaGraph })));
const BarGraph = lazy(() => import("../gaya/b/bar-graph").then((m) => ({ default: m.BarGraph })));
const PieGraph = lazy(() => import("../gaya/b/pie-graph").then((m) => ({ default: m.PieGraph })));

export default function Dashboard() {
  const [grafik, tampilkanGrafik] = useState(false);
  useEffect(() => {
    // Siapkan data yang dipakai bersama saat pengguna mulai membuka menu CK.
    const siapkanMaster = () => {
      void Promise.allSettled([bahanCK(), kategoriCK(), produkCK(), satuanCK(), supplierCK()]);
    };
    document.addEventListener("pointerdown", siapkanMaster, { once: true });
    document.addEventListener("keydown", siapkanMaster, { once: true });
    const tunda = window.setTimeout(() => tampilkanGrafik(true), 1500);
    return () => {
      document.removeEventListener("pointerdown", siapkanMaster);
      document.removeEventListener("keydown", siapkanMaster);
      window.clearTimeout(tunda);
    };
  }, []);
  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Beranda Central Kitchen</h1>
      <SectionCards />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <div className="min-w-0 lg:col-span-4">
          {grafik && <Suspense fallback={null}><AreaGraph /></Suspense>}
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
          {grafik && <Suspense fallback={null}><BarGraph /></Suspense>}
        </div>
        <div className="min-w-0 lg:col-span-3">
          {grafik && <Suspense fallback={null}><PieGraph /></Suspense>}
        </div>
      </div>
    </div>
  );
}
