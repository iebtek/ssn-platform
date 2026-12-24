"use client";

import { useState } from "react";
import { InfoCetak, LembarCetak } from "../central-kitchen/_bersama/kop-cetak";
import { BilahAksi } from "../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { komunikasi, waktu } from "./komunikasi-data";
import { IsiDokumen } from "./komunikasi-ui";
import type { BlokDokumen } from "../../../../packages/domain/src/hrd/komunikasi";

export type SPKTersimpan = { id: string; versi?: number; isi: BlokDokumen[]; png: string; ditandatangani: string; sidik: string };
export const bacaSPK = () => komunikasi<SPKTersimpan | null>("hrd_spk_saya");

function IsiSPK({ spk }: { spk: SPKTersimpan }) {
  return <>
    <IsiDokumen isi={spk.isi} />
    <figure>
      <figcaption>Tanda tangan karyawan</figcaption>
      {/* PNG tersimpan, dimuat langsung dari RPC milik karyawan. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="Tanda tangan karyawan" src={"data:image/png;base64," + spk.png} className="h-auto w-48 max-w-full" />
    </figure>
    <InfoCetak isian={[["Ditandatangani", waktu(spk.ditandatangani) + " WIB"]]} />
    <p>Sidik SHA-256 <span className="break-all">{spk.sidik}</span></p>
  </>;
}

export function PratinjauSalinanSPK({ spk }: { spk: SPKTersimpan }) {
  return <LembarCetak unit="HRD" merek="seblak-ngambek" pratinjau judul="Surat Perjanjian Kerja" label="Pratinjau cetak SPK"><IsiSPK spk={spk} /></LembarCetak>;
}

export function LembarSalinanSPK({ spk }: { spk: SPKTersimpan }) {
  return <LembarCetak unit="HRD" merek="seblak-ngambek" judul="Surat Perjanjian Kerja" label="Lembar cetak SPK"><IsiSPK spk={spk} /></LembarCetak>;
}

export function SalinanSPK({ spk }: { spk: SPKTersimpan }) {
  const [buka, aturBuka] = useState(false);
  return <section data-merek="seblak" className="grid gap-3">
    <h2 className="font-semibold">Salinan SPK</h2>
    <p className="text-sm text-muted-foreground">Versi {spk.versi ?? 1} · Ditandatangani {waktu(spk.ditandatangani)} WIB</p>
    {buka && <PratinjauSalinanSPK spk={spk} />}
    <LembarSalinanSPK spk={spk} />
    <BilahAksi sekunder={[{ aksi: "lihat", label: buka ? "Tutup salinan" : "Lihat salinan SPK", jalankan: () => aturBuka(!buka) }]}
      utama={<TombolAksi aksi="cetak" onClick={() => window.print()}>Cetak SPK</TombolAksi>} />
  </section>;
}

export function SalinanSPKDataDiri() {
  const hasil = useMuatDaftar(bacaSPK);
  if (hasil.galat) return <GalatMuat galat={hasil.galat} coba={hasil.muat} />;
  return hasil.data ? <SalinanSPK spk={hasil.data} /> : null;
}
