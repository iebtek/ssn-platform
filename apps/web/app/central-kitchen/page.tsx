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

function KerangkaPembelian() {
  return (
    <Card aria-busy="true" data-kerangka-pembelian>
      <CardHeader>
        <CardTitle>Pembelian 30 hari</CardTitle>
        <CardDescription>Nilai Faktur Pembelian harian</CardDescription>
      </CardHeader>
      <CardContent>
        <div aria-hidden="true" className="aspect-video w-full rounded-lg bg-muted motion-safe:animate-pulse" />
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [grafik, tampilkanGrafik] = useState(false);
  useEffect(() => {
    let disiapkan = false;
    function siapkanMaster(event: Event) {
      if (disiapkan || !(event.target instanceof Element) ||
        !event.target.closest('nav[aria-label="Menu Central Kitchen"]')) return;
      if (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ") return;
      disiapkan = true;
      void Promise.allSettled([bahanCK(), kategoriCK(), produkCK(), satuanCK(), supplierCK()]);
    }
    document.addEventListener("pointerdown", siapkanMaster);
    document.addEventListener("keydown", siapkanMaster);
    const tunda = window.setTimeout(() => tampilkanGrafik(true), 1500);
    return () => {
      document.removeEventListener("pointerdown", siapkanMaster);
      document.removeEventListener("keydown", siapkanMaster);
      window.clearTimeout(tunda);
    };
  }, []);
  return (
    <section tabIndex={0} aria-labelledby="judul-beranda-ck"
      className="flex flex-1 flex-col gap-4 focus-visible:outline-2 focus-visible:outline-ring">
      <h1 id="judul-beranda-ck" className="text-2xl font-bold tracking-tight">Beranda Central Kitchen</h1>
      <SectionCards />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <div className="min-w-0 lg:col-span-4">
          <Suspense fallback={<KerangkaPembelian />}><AreaGraph /></Suspense>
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
    </section>
  );
}
