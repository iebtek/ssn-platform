"use client";
import { useCallback } from "react";
import { Receipt } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { AksiKartuRingkas, TabelKartuRingkas, UmurKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Status } from "../../central-kitchen/_bersama/status";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { rpcPO, type POBelum } from "./data";

export function KartuPOBelumDifaktur({ outlet, bolehUbah }: { outlet: string; bolehUbah: boolean }) {
  const hasil = useMuatDaftar(useCallback(() => rpcPO("outlet_po_belum_difaktur", { outlet_id: outlet }), [outlet]));
  const baris = hasil.data?.baris ?? [];
  return <KartuRingkasHariIni kunci="outlet-po-belum-difaktur" judul="PO belum difakturkan" ikon={<Receipt aria-hidden />}
    keterangan="PO yang masih memiliki sisa penerimaan" nilai={baris.length} satuan="PO" segmen={[
      { label: "lama", jumlah: baris.filter((p) => p.umur_hari > 10).length, warna: "destructive" },
      { label: "ada draf faktur", jumlah: baris.filter((p) => p.faktur_draf_id).length, warna: "muted" },
      { label: "diterima sebagian", jumlah: baris.filter((p) => p.barang_diterima > 0).length, warna: "blue" },
    ]} memuat={!hasil.data}>
    {baris.length > 0 && <TabelKartuRingkas judul="PO belum difakturkan" labelRincian="Rincian PO belum difakturkan"
      kolom={["Nomor PO", "Supplier", "Tanggal", "Umur", "Barang", "Status"]}
      rows={baris.map((po: POBelum) => ({
        id: po.id, nama: po.nomor,
        sel: [po.supplier_nama, po.tanggal, <UmurKartuRingkas key="umur" umur={po.umur_hari} batas={10} />, `${formatNumber(po.barang_diterima)} dari ${formatNumber(po.barang_total)} diterima`, <Status key="status" nilai={po.status} />],
        aksi: po.faktur_draf_id
          ? <AksiKartuRingkas href={`/outlet/faktur-pembelian/?id=${encodeURIComponent(po.faktur_draf_id)}`} ikon="ubah">Lanjutkan Faktur</AksiKartuRingkas>
          : bolehUbah ? <AksiKartuRingkas href={`/outlet/faktur-pembelian/?po=${encodeURIComponent(po.id)}`} ikon="faktur">Buat Faktur</AksiKartuRingkas> : undefined,
      }))} />}
  </KartuRingkasHariIni>;
}
