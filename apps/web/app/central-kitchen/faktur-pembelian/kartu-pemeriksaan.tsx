"use client";

import { type ReactNode } from "react";
import { ReceiptText } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { KartuRingkasHariIni } from "../_bersama/kartu-ringkas-hari-ini";
import { AksiKartuRingkas, KartuRingkasBertab, TabelKartuRingkas } from "../_bersama/kartu-ringkas-bertab";
import { alamatCekHarga, nilaiSelisih } from "./data-nota";
import type { Dok } from "../purchase-order/data";

const teksMerah = "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";
export function RingkasanFaktur({ daftar, namaSupplier, po, jumlahPO }: {
  daftar: Dok[];
  namaSupplier: (f: Dok) => string;
  po: ReactNode;
  jumlahPO: number;
}) {
  const cek = daftar.filter((f) => f.status === "Diterima" && f.statusBayar === "perlu_cek")
    .sort((a, b) => (b.umurCek ?? 0) - (a.umurCek ?? 0));
  const lama = cek.filter((f) => (f.umurCek ?? 0) > 2);
  const lainnya = cek.filter((f) => (f.umurCek ?? 0) <= 2);
  const belum = lainnya.filter((f) => f.alasanBayar === "Nota belum terbaca");
  const segmen = [
    { label: "lama", jumlah: lama.length, warna: "destructive" as const },
    { label: "harga beda", jumlah: lainnya.length - belum.length, warna: "warning" as const },
    { label: "tidak terbaca", jumlah: belum.length, warna: "blue" as const },
  ];
  const umur = (f: Dok) => <span className={(f.umurCek ?? 0) > 2 ? teksMerah : "text-muted-foreground"}>
    {(f.umurCek ?? 0) > 2 && "Lama · "}{f.umurCek ? formatNumber(f.umurCek) + " hari" : "hari ini"}
  </span>;
  const periksa = <KartuRingkasHariIni kunci="po-belum-difakturkan" judul="Perlu cek harga" ikon={<ReceiptText />}
    keterangan={<span className="lg:text-[11px] lg:tracking-tight">harga atau jumlah nota beda</span>} nilai={cek.length} satuan="Faktur" segmen={segmen}
    sejajarkanSegmen="faktur" diam={!cek.length}>
    {!!cek.length && <TabelKartuRingkas judul="Faktur perlu cek harga"
      kolom={["Faktur", "Supplier", "Umur", "Yang beda", "Selisih"]} kolomAngka={["Selisih"]} bungkusRingkasanHP
      rows={cek.map((f) => ({
        id: f.id, nama: f.nomor, sel: [namaSupplier(f), umur(f), f.ringkasanCek ?? f.alasanBayar, nilaiSelisih(f.selisihCek)],
        ringkas: [namaSupplier(f), f.ringkasanCek ?? f.alasanBayar].filter(Boolean).join(" · "),
        kanan: nilaiSelisih(f.selisihCek), bawah: <span className="text-xs">{umur(f)}</span>,
        aksi: <AksiKartuRingkas sentuh href={alamatCekHarga(f.id)}>Cek harga<span className="sr-only"> {f.nomor}</span></AksiKartuRingkas>,
      }))} />}
  </KartuRingkasHariIni>;
  return <KartuRingkasBertab judul="Ringkasan Faktur" kunci="ssn:faktur:ringkasan-tab"
    tabs={[
      { id: "po", label: "PO belum difakturkan", singkat: "PO belum faktur", jumlah: jumlahPO, isi: po },
      { id: "cek", label: "Perlu cek harga", singkat: "Cek harga", jumlah: cek.length, isi: periksa },
    ]} />;
}
