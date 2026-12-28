"use client";
import { useCallback } from "react";
import { ArrowRight, Plus, Receipt, ReceiptText } from "lucide-react";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { AksiKartuRingkas, KartuRingkasBertab, TabelKartuRingkas, tanggalRingkas, UmurKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Status } from "../../central-kitchen/_bersama/status";
import { formatRupiah } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { rpcPO } from "../purchase-order/data";
import type { AksiFaktur, PerluCek } from "./data";

const judul = "PO belum difakturkan";
const keterangan = "Semua PO terbuka";
const supplierRingkas = (nama: string) => <span key="s" className="block max-w-35 truncate" title={nama}>{nama}</span>;
const beda = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + formatRupiah(Math.abs(n));

export function Kartu({ outlet, periksa, cek, memuat, buka }: {
  outlet: string; periksa: boolean; cek: PerluCek[]; memuat: boolean;
  buka: (id: string, aksi: AksiFaktur, po?: string) => void;
}) {
  const hasil = useMuatDaftar(useCallback(() => rpcPO("outlet_po_belum_difaktur", { outlet_id: outlet }), [outlet]));
  const baris = hasil.data?.baris ?? [];
  const baru = baris.filter((p) => p.umur_hari <= 7);
  const belumDraf = baru.filter((p) => !p.faktur_draf_id);
  const po = <KartuRingkasHariIni kunci="outlet-po-belum-difaktur" judul={judul} ikon={<Receipt aria-hidden />}
    keterangan={keterangan} nilai={baris.length} satuan="PO" memuat={!hasil.data && !hasil.galat} segmen={[
      { label: "lama", jumlah: baris.length - baru.length, warna: "destructive" },
      { label: "ada draf faktur", jumlah: baru.length - belumDraf.length, warna: "muted" },
      { label: "diterima sebagian", jumlah: belumDraf.filter((p) => p.status === "Diproses").length, warna: "blue" },
      { label: "menunggu", jumlah: belumDraf.filter((p) => p.status === "Menunggu").length, warna: "warning" },
    ]}>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
    {baris.length > 0 && <TabelKartuRingkas judul={judul} labelRincian={"Rincian " + judul}
      kolom={["Nomor PO", "Supplier", "Tanggal", "Umur", "Barang", "Status"]}
      rows={baris.map((p) => ({ id: p.id, nama: p.nomor,
        sel: [supplierRingkas(p.supplier_nama), tanggalRingkas(p.tanggal), <UmurKartuRingkas key="u" umur={p.umur_hari} batas={7} />,
          p.barang_tersisa + " tersisa", <Status key="p" nilai={p.status} />],
        aksi: p.faktur_draf_id
          ? <AksiKartuRingkas ikon="ubah" jalankan={() => buka(p.faktur_draf_id!, "ubah")}><ArrowRight />Lanjutkan</AksiKartuRingkas>
          : <AksiKartuRingkas ikon="faktur" jalankan={() => buka("", "ubah", p.id)}><Plus aria-hidden className="size-4" />Buat Faktur</AksiKartuRingkas> }))} />}
  </KartuRingkasHariIni>;
  if (!periksa) return po;
  const lama = cek.filter((d) => d.umur_hari > 2).length;
  const manual = cek.filter((d) => d.umur_hari <= 2 && d.selisih === null).length;
  const harga = <KartuRingkasHariIni kunci="outlet-po-belum-difaktur" judul="Perlu cek harga" ikon={<ReceiptText aria-hidden />}
    keterangan="harga atau jumlah nota beda" keteranganBolehTurun nilai={cek.length} satuan="Faktur" memuat={memuat}
    diam={!memuat && !cek.length} segmen={[
      { label: "lama", jumlah: lama, warna: "destructive" },
      { label: "harga beda", jumlah: cek.length - lama - manual, warna: "warning" },
      { label: "cek manual", jumlah: manual, warna: "blue" },
    ]}>
    {!!cek.length && <TabelKartuRingkas judul="Faktur perlu cek harga" kolom={["Faktur", "Supplier", "Umur", "Yang beda", "Selisih"]} kolomAngka={["Selisih"]}
      rows={cek.map((d) => ({ id: d.id, nama: d.nomor,
        sel: [supplierRingkas(d.supplier_nama), <UmurKartuRingkas key="u" umur={d.umur_hari} batas={2} />, d.beda, d.selisih === null ? "—" : beda(d.selisih)],
        aksi: <AksiKartuRingkas ikon="lihat" jalankan={() => buka(d.id, "cek")}>Cek harga<span className="sr-only"> {d.nomor}</span></AksiKartuRingkas> }))} />}
  </KartuRingkasHariIni>;
  return <KartuRingkasBertab judul="Ringkasan Faktur" kunci="ssn:outlet:faktur:ringkasan-tab" acuan={{ judul, keterangan }} tabs={[
    { id: "po", label: judul, singkat: "PO belum faktur", jumlah: baris.length, isi: po },
    { id: "cek", label: "Perlu cek harga", singkat: "Cek harga", jumlah: cek.length, isi: harga },
  ]} />;
}
