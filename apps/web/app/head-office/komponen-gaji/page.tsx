"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { GarisMemuat } from "../../central-kitchen/_bersama/muat";
import { judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TarifGaji } from "../pengaturan-gaji/tarif-gaji";
import { SeblakBerkah } from "../seblak-berkah/seblak-berkah";

function KomponenGaji() {
  const query = useSearchParams();
  const tab = query.get("tab") === "seblak-berkah" ? "seblak-berkah" : "tarif-gaji";

  function pilihTab(nilai: string) {
    const berikut = new URLSearchParams(query);
    berikut.set("tab", nilai);
    window.history.pushState(null, "", "?" + berikut);
  }

  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>Komponen Gaji</h1>
    <Tabs value={tab} activationMode="manual" onValueChange={pilihTab} className="min-h-0 min-w-0 flex-1 gap-4">
      <div className="border-b">
        <TabsList variant="line" aria-label="Komponen Gaji">
          <TabsTrigger value="tarif-gaji">Tarif gaji</TabsTrigger>
          <TabsTrigger value="seblak-berkah">Seblak Berkah</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="tarif-gaji" className="min-h-0 min-w-0 data-[state=active]:flex data-[state=active]:flex-col">
        <TarifGaji />
      </TabsContent>
      <TabsContent value="seblak-berkah" className="min-h-0 min-w-0 data-[state=active]:flex data-[state=active]:flex-col">
        <SeblakBerkah />
      </TabsContent>
    </Tabs>
  </section>;
}

export default function KomponenGajiPage() {
  return <Suspense fallback={<GarisMemuat />}><KomponenGaji /></Suspense>;
}
