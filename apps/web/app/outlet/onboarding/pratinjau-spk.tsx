"use client";

import Link from "next/link";
import { isiTemplateSPK, type BlokDokumen } from "../../../../../packages/domain/src/hrd/komunikasi";
import { Card } from "../../gaya/b/_ui/card";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { komunikasi } from "../../_hrd/komunikasi-data";
import { IsiDokumen } from "../../_hrd/komunikasi-ui";

type Template = { versi_id: string; isi: BlokDokumen[]; kolom: Parameters<typeof isiTemplateSPK>[1] };
const pratinjau = () => komunikasi<Template | null>("hrd_pratinjau_spk");

export function PratinjauSPK() {
  const hasil = useMuatDaftar(pratinjau);
  const spk = hasil.data;
  return <section className="grid gap-4">
    <Link href="/outlet/onboarding/" className="w-fit underline">Kembali ke Onboarding</Link>
    <header>
      <h1 className={judulHalaman}>Surat Perjanjian Kerja</h1>
      {spk && <p className="text-muted-foreground">{spk.kolom.nama} · {spk.kolom.jabatan} · {spk.kolom.outlet}</p>}
    </header>
    {hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} /> : hasil.menyegarkan ? <GarisMemuat /> : (
      spk ? <Card className={kartuIsian}><IsiDokumen isi={isiTemplateSPK(spk.isi, spk.kolom)} /></Card>
        : <p>Pratinjau SPK belum tersedia. Hubungi HRD.</p>
    )}
  </section>;
}
