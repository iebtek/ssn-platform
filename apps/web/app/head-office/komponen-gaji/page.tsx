"use client";

import { Activity, Suspense, useEffect, useRef, useState } from "react";
import { db } from "@ssn/db";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { GarisMemuat } from "../../central-kitchen/_bersama/muat";
import { judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { useAkses } from "../../masuk/sesi";
import { TarifGaji } from "../pengaturan-gaji/tarif-gaji";
import { SeblakBerkah } from "../seblak-berkah/seblak-berkah";
import type { TabGaji } from "../pengaturan-gaji/tabel-pengaturan";

function KomponenGaji() {
  const query = useSearchParams();
  const tab = query.get("tab") === "seblak-berkah" ? "seblak-berkah" : "tarif-gaji";

  const subDiAlamat = query.get("sub");
  const sub = subDiAlamat === "karyawan" ? "karyawan" : "umum";
  const subTerakhir = useRef<TabGaji>(sub);
  useEffect(() => {
    if (tab === "tarif-gaji" || subDiAlamat !== null) subTerakhir.current = sub;
  }, [sub, subDiAlamat, tab]);

  function pilihTab(nilai: string) {
    const berikut = new URLSearchParams(query);
    berikut.set("tab", nilai);
    if (nilai === "tarif-gaji") berikut.set("sub", subTerakhir.current);
    else berikut.delete("sub");
    window.history.pushState(null, "", "?" + berikut);
  }

  function pilihSub(nilai: TabGaji) {
    const berikut = new URLSearchParams(query);
    berikut.set("tab", "tarif-gaji");
    berikut.set("sub", nilai);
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
      <TabsContent forceMount value="tarif-gaji" className="min-h-0 min-w-0 data-[state=inactive]:hidden data-[state=active]:flex data-[state=active]:flex-col">
        <Activity mode={tab === "tarif-gaji" ? "visible" : "hidden"}>
          <TarifGaji aktif={tab === "tarif-gaji"} tab={sub} pilihTab={pilihSub} />
        </Activity>
      </TabsContent>
      <TabsContent forceMount value="seblak-berkah" className="min-h-0 min-w-0 data-[state=inactive]:hidden data-[state=active]:flex data-[state=active]:flex-col">
        <Activity mode={tab === "seblak-berkah" ? "visible" : "hidden"}>
          <SeblakBerkah aktif={tab === "seblak-berkah"} />
        </Activity>
      </TabsContent>
    </Tabs>
  </section>;
}

export default function KomponenGajiPage() {
  const akses = useAkses();
  const [akun, setAkun] = useState<string>();
  useEffect(() => {
    const { data: { subscription } } = db().auth.onAuthStateChange((_, sesi) => setAkun(sesi?.user.id));
    return () => subscription.unsubscribe();
  }, []);

  if (!akun || akses.status !== "aktif") return <GarisMemuat />;
  return <Suspense fallback={<GarisMemuat />}><KomponenGaji key={akun + ":" + akses.peran} /></Suspense>;
}
