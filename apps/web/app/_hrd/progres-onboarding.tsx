"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { namaLangkah, tanggalOnboarding, type Langkah, type OnboardingSaya } from "./onboarding-data";

const tujuan: Record<number, string> = {
  1: "/outlet/data-diri/", 2: "/outlet/panduan/", 3: "/outlet/panduan/", 4: "/outlet/spk/",
};
const tugasLama: Record<number, string> = {
  2: "Baca Peraturan Seblak Ngambek terbaru",
  3: "Baca SOP kelompok Anda",
  4: "Tanda tangan SPK versi 1",
};
const infoHRD: Record<number, string> = {
  5: "Dicentang saat seragam diserahkan",
  6: "Dicentang HRD",
  7: "Dicentang HRD",
};
const tanggal = (waktu: string) => tanggalOnboarding.format(new Date(waktu));

function namaTugas(langkah: Langkah, lama: boolean) {
  return lama ? tugasLama[langkah.langkah]
    : langkah.nama_kategori ? "Baca " + langkah.nama_kategori : namaLangkah[langkah.langkah - 1];
}

export function OnboardingBeranda({ data }: { data?: OnboardingSaya | null }) {
  if (!data?.langkah.length) return null;
  const milikKaryawan = data.langkah.filter((l) => l.langkah <= 4);
  const berikutnya = milikKaryawan.find((l) => !l.tuntas);
  if (!berikutnya) return null;
  const lama = !milikKaryawan.some((l) => l.langkah === 1);
  const total = milikKaryawan.length;
  const tuntas = milikKaryawan.filter((l) => l.tuntas).length;

  function baris(l: Langkah) {
    const sedang = l === berikutnya;
    const aktif = l.langkah <= 4;
    const tautan = l.bacaan_berikutnya
      ? tujuan[l.langkah] + "?id=" + encodeURIComponent(l.bacaan_berikutnya.id) : tujuan[l.langkah];
    const keterangan = l.selesai ? "Selesai " + tanggal(l.selesai)
      : !aktif ? infoHRD[l.langkah]
      : l.bacaan_berikutnya ? "Lanjut: " + l.bacaan_berikutnya.judul
      : l.langkah === 4 ? "Belum ditandatangani" : "Belum selesai";
    const isi = <>
      <span aria-hidden={!l.tuntas || undefined} className={"grid size-6 shrink-0 place-items-center rounded-full border" + (l.tuntas ? " bg-success text-success-foreground" : sedang ? " bg-muted border-primary text-primary" : " bg-muted")}>
        {l.tuntas ? <Check aria-label="Selesai" className="size-3 text-success-foreground" /> : lama ? l.langkah - 1 : l.langkah}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{namaTugas(l, lama)}
          {!!l.total && (l.tuntas ? " (" + l.total + " dokumen)" : " · " + (l.dibaca ?? 0) + "/" + l.total)}
        </span>
        <span className="block text-xs text-muted-foreground">{keterangan}</span>
      </span>
    </>;
    return <li key={l.langkah} aria-current={sedang ? "step" : undefined}>
      {aktif && !l.tuntas
        ? <Link className="flex items-center gap-2 py-2 text-sm hover:text-primary" href={tautan}>
          {isi}<ArrowRight aria-hidden className="size-4 shrink-0" />
        </Link>
        : <div className={"flex items-center gap-2 py-2 text-sm" + (aktif ? "" : " text-muted-foreground")}>{isi}</div>}
    </li>;
  }

  return <section aria-label="Progres onboarding" className="grid w-full gap-3 rounded-lg border bg-card p-4">
    <h2 className="font-semibold">{tuntas} dari {total} {lama ? "tugas" : "langkah Anda"} selesai</h2>
    <div role="progressbar" aria-label="Kemajuan onboarding" aria-valuemin={0} aria-valuemax={total}
      aria-valuenow={tuntas} className="h-2 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: (tuntas / total * 100) + "%" }} />
    </div>
    <p className="text-sm text-muted-foreground">Berikutnya: {namaTugas(berikutnya, lama)}</p>
    <ol className="grid gap-2">{milikKaryawan.map(baris)}</ol>
    {!lama && <section className="grid gap-2 rounded-lg border bg-muted p-3">
      <h3 className="text-sm font-semibold text-muted-foreground">Diurus HRD (info saja)</h3>
      <ol className="grid gap-2">{data.langkah.filter((l) => l.langkah >= 5).map(baris)}</ol>
    </section>}
  </section>;
}
