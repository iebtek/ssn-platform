"use client";

import Link from "next/link";
import { ArrowRight, Check, ClipboardList } from "lucide-react";
import { KartuRingkasHariIni } from "../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { warnaLangkah } from "../_kerangka/warna-langkah";
import { namaLangkah, tanggalOnboarding, type Langkah, type OnboardingSaya } from "./onboarding-data";

const tujuan: Record<number, string> = {
  1: "/outlet/data-diri/", 2: "/outlet/panduan/", 3: "/outlet/panduan/", 4: "/outlet/spk/",
};
const infoHRD: Record<number, string> = {
  5: "Dicentang saat seragam diserahkan",
  6: "Dicentang HRD",
  7: "Dicentang HRD",
};
const tanggal = (waktu: string) => tanggalOnboarding.format(new Date(waktu));

function namaTugas(langkah: Langkah, judulSPK?: string | null) {
  if (langkah.langkah === 4 && judulSPK) return "Tanda tangan SPK · " + judulSPK;
  return langkah.nama_kategori ? "Baca " + langkah.nama_kategori : namaLangkah[langkah.langkah - 1];
}

export function OnboardingBeranda({ data }: { data?: OnboardingSaya | null }) {
  if (!data?.langkah.length) return null;
  const milikKaryawan = data.langkah.filter((l) => l.langkah <= 4);
  const berikutnya = milikKaryawan.find((l) => !l.tuntas);
  if (!berikutnya) return null;
  const lama = !milikKaryawan.some((l) => l.langkah === 1);
  const total = milikKaryawan.length;
  const judulSPK = data.judul_spk;
  const tuntas = milikKaryawan.filter((l) => l.tuntas).length;

  function baris(l: Langkah) {
    const sedang = l === berikutnya;
    const aktif = l.langkah <= 4;
    const tautan = l.bacaan_berikutnya
      ? tujuan[l.langkah] + "?id=" + encodeURIComponent(l.bacaan_berikutnya.id) : tujuan[l.langkah];
    const keterangan = lama && l.total === 0 ? "Tidak ada bacaan yang perlu dikonfirmasi"
      : l.selesai ? "Selesai " + tanggal(l.selesai)
      : !aktif ? infoHRD[l.langkah]
      : l.bacaan_berikutnya ? "Lanjut: " + l.bacaan_berikutnya.judul
      : l.langkah === 4 ? "Belum ditandatangani" : "Belum selesai";
    const isi = <>
      <span aria-hidden={!l.tuntas || undefined} className={"grid size-6 shrink-0 place-items-center rounded-full border " +
        warnaLangkah[l.tuntas ? "selesai" : sedang ? "sekarang" : "belum"]}>
        {l.tuntas ? <Check aria-label="Selesai" className="size-3" /> : lama ? l.langkah - 1 : l.langkah}
      </span>
      <span className="min-w-0 flex-1">
        <span className={"block " + (sedang ? "font-bold" : "font-medium")}>{namaTugas(l, judulSPK)}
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

  return <KartuRingkasHariIni kunci="progres-onboarding" judul="Progres onboarding" ikon={<ClipboardList />}
    selaluTerbuka nilai={tuntas} total={total} satuan={lama ? "tugas" : "langkah"}
    segmen={[{ label: "selesai", jumlah: tuntas, warna: "success" },
      { label: "belum selesai", jumlah: total - tuntas, warna: "muted" }]}>
    <p className="text-sm text-muted-foreground">Berikutnya: {namaTugas(berikutnya, judulSPK)}</p>
    <ol className="grid gap-2">{milikKaryawan.map(baris)}</ol>
    {!lama && <section className="mt-3 grid gap-2 border-t pt-3">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Hubungi HRD untuk follow up item di bawah ini</h3>
      <ol className="grid gap-2">{data.langkah.filter((l) => l.langkah >= 5).map(baris)}</ol>
    </section>}
  </KartuRingkasHariIni>;
}
