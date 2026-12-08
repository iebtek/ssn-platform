"use client";

import { type ReactNode } from "react";
import { ReceiptText } from "lucide-react";
import { KartuRingkasHariIni } from "../_bersama/kartu-ringkas-hari-ini";
import { AksiKartuRingkas, KartuRingkasBertab, TabelKartuRingkas, UmurKartuRingkas } from "../_bersama/kartu-ringkas-bertab";
import { alamatCekHarga, nilaiSelisih } from "./data-nota";
import type { Dok } from "../purchase-order/data";

export function RingkasanFaktur({ daftar, namaSupplier, po, jumlahPO }: {
  daftar?: Dok[];
  namaSupplier: (f: Dok) => string;
  po: ReactNode;
  jumlahPO: number;
}) {
  const cek = (daftar ?? []).filter((f) => f.status === "Diterima" && f.statusBayar === "perlu_cek")
    .sort((a, b) => (b.umurCek ?? 0) - (a.umurCek ?? 0));
  const lama = cek.filter((f) => (f.umurCek ?? 0) > 2);
  const lainnya = cek.filter((f) => (f.umurCek ?? 0) <= 2);
  const belum = lainnya.filter((f) => f.alasanBayar === "Nota belum terbaca");
  const segmen = [
    { label: "lama", jumlah: lama.length, warna: "destructive" as const },
    { label: "harga beda", jumlah: lainnya.length - belum.length, warna: "warning" as const },
    { label: "tidak terbaca", jumlah: belum.length, warna: "blue" as const },
  ];
  const periksa = <KartuRingkasHariIni kunci="po-belum-difakturkan" judul="Perlu cek harga" ikon={<ReceiptText />}
    keterangan="harga atau jumlah nota beda" keteranganBolehTurun nilai={cek.length} satuan="Faktur" segmen={segmen}
    memuat={!daftar} diam={!!daftar && !cek.length}>
    {!!cek.length && <TabelKartuRingkas judul="Faktur perlu cek harga"
      kolom={["Faktur", "Supplier", "Umur", "Yang beda", "Selisih"]} kolomAngka={["Selisih"]} bungkusRingkasanHP
      rows={cek.map((f) => {
        const beda = f.ringkasanCek ?? f.alasanBayar;
        const umur = <UmurKartuRingkas umur={f.umurCek ?? 0} batas={2} />;
        return {
          id: f.id, nama: f.nomor, sel: [namaSupplier(f), umur, beda, nilaiSelisih(f.selisihCek)],
          ringkas: [namaSupplier(f), beda].filter(Boolean).join(" · "),
          kanan: nilaiSelisih(f.selisihCek), bawah: umur,
          aksi: <AksiKartuRingkas href={alamatCekHarga(f.id)}>Cek harga<span className="sr-only"> {f.nomor}</span></AksiKartuRingkas>,
        };
      })} />}
  </KartuRingkasHariIni>;
  return <KartuRingkasBertab judul="Ringkasan Faktur" kunci="ssn:faktur:ringkasan-tab"
    acuan={{ judul: "PO belum difakturkan", keterangan: "10 hari terakhir" }}
    tabs={[
      { id: "po", label: "PO belum difakturkan", singkat: "PO belum faktur", jumlah: jumlahPO, isi: po },
      { id: "cek", label: "Perlu cek harga", singkat: "Cek harga", jumlah: cek.length, isi: periksa },
    ]} />;
}
