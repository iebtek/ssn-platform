"use client";
import { useCallback } from "react";
import { labelOutlet } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TabelCetakPembelian } from "../../central-kitchen/purchase-order/cetak";
import { labelCek, rpcFaktur } from "./data";

// Detail diambil dengan cetak:true, sehingga server menolak Draf dan Void.
export function CetakFaktur({ id, tutup }: { id: string; tutup: () => void }) {
  const hasil = useMuatDaftar(useCallback(() => rpcFaktur("outlet_detail_faktur", { id, cetak: true }), [id]));
  const d = hasil.data;
  return <>
    {d && <TabelCetakPembelian kelas="fp-cetak" judul="Faktur Pembelian" unit="Outlet" merek="seblak-ngambek" tandaTangan={["Diperiksa", "Diterima"]}
      isian={[["Nomor", d.nomor], ["Outlet", labelOutlet(d.outlet_id, d.outlet_nama)], ["Tanggal", formatTanggal(d.tanggal)], ["Status", d.status],
        ["Pemeriksaan", labelCek(d.cek) ?? "—"], ["Supplier", d.supplier_nama],
        d.alasan_tanpa_nota ? ["Alasan tanpa nota", d.alasan_tanpa_nota] : ["Nomor nota", d.nomor_nota ?? "—"],
        ["Purchase Order", d.nomor_po ?? "Tanpa PO"], ["Catatan", d.catatan || "—"]]}
      baris={d.baris.map((b) => ({ nama: b.nama, jumlah: b.qty ?? 0, satuan: b.satuan, harga: b.harga_satuan, subtotal: b.subtotal }))} total={d.total} />}
    <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Cetak Faktur Pembelian</DialogTitle>
          <DialogDescription>{d ? "Cetak " + d.nomor + " dalam ukuran A4?" : "Menyiapkan dokumen."}</DialogDescription></DialogHeader>
        {hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa /> : !d && <GarisMemuat />}
        <DialogFooter><Button variant="outline" onClick={tutup}>Batal</Button>
          <Button disabled={!d} onClick={() => requestAnimationFrame(() => { window.print(); tutup(); })}>Ya, Lanjutkan</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
