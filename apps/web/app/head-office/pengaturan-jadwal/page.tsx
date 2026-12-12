"use client";

import { Suspense, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { bacaPengaturan } from "./data";
import { Denda } from "./denda";
import { Butuh } from "./butuh";
import { Omzet } from "./omzet";
import { JamKerja } from "./jam-kerja";
import { Kebutuhan } from "./kebutuhan";
import { TanggalMerahJadwal } from "./tanggal-merah";
import type { TabJadwal } from "./tabel-jadwal";

function PengaturanJadwal({ tabAwal }: { tabAwal: TabJadwal }) {
  const hasil = useMuatDaftar(bacaPengaturan);
  const [tab, pilihTab] = useState<TabJadwal>(tabAwal);
  const Layar = { jam: JamKerja, denda: Denda, kebutuhan: Kebutuhan, omzet: Omzet, butuh: Butuh, merah: TanggalMerahJadwal }[tab];
  return <section className={formHalaman + " min-h-0 min-w-0"}>
    <Link href="/head-office/jadwal/" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden />Kembali ke Jadwal
    </Link>
    <h1 className={judulHalaman}>Pengaturan jadwal</h1>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.segarkan} ulangGalatBiasa />}
    {!hasil.data && hasil.menyegarkan && <GarisMemuat />}
    {hasil.data && <Layar tab={tab} pilihTab={pilihTab} data={hasil.data}
      segarkan={hasil.segarkan} menyegarkan={hasil.menyegarkan} />}
  </section>;
}

function PengaturanJadwalDariTautan() {
  const tabAwal = useSearchParams().get("tab") === "omzet" ? "omzet" : "jam";
  return <PengaturanJadwal key={tabAwal} tabAwal={tabAwal} />;
}

export default function PengaturanJadwalPage() {
  return <Suspense fallback={<GarisMemuat />}><PengaturanJadwalDariTautan /></Suspense>;
}
