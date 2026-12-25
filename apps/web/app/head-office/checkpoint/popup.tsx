"use client";

import { useId, useState, type ReactNode } from "react";
import { useDaftarDalamPopup } from "@ssn/ui/components/wadah-popup";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";

// Jumlah titipan diketik bebas ("2 dus"), jadi bisa berupa teks.
export type BarangLogistik = { nama: string; jumlah: number | string; satuan: string };

export const angkaLogistik = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });
export const jumlahLogistik = (jumlah: number | string) =>
  typeof jumlah === "number" ? angkaLogistik.format(jumlah) : jumlah;
export const jamLogistik = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export const waktuWibLogistik = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  dateStyle: "medium",
  timeStyle: "short",
});

const namaPeran: Record<string, string> = {
  owner: "Owner",
  manager: "Manager",
  purchasing: "Purchasing",
  logistik: "Logistik",
  ppic: "PPIC",
  produksi: "Produksi",
  packing: "Packing",
  inventory: "Inventory",
  finance: "Finance",
};

export function labelPeranLogistik(peran?: string | null) {
  if (!peran) return "—";
  return namaPeran[peran] ?? peran;
}

export function formatKoordinat(lintang?: number | null, bujur?: number | null, jarakMeter?: number | null, radiusMeter?: number | null) {
  if (lintang == null || bujur == null) return "Tidak terbaca";
  const titik = lintang.toFixed(5) + ", " + bujur.toFixed(5);
  if (jarakMeter == null) return titik;
  const jarak = angkaLogistik.format(Math.round(jarakMeter)) + " m";
  return radiusMeter == null
    ? titik + " · jarak " + jarak
    : titik + " · jarak " + jarak + " (radius " + angkaLogistik.format(Math.round(radiusMeter)) + " m)";
}

export function PopupLogistik({ judul, keterangan, berubah = false, sibuk = false, tutup, fokus, kaki, children }: {
  judul: string;
  keterangan: string;
  berubah?: boolean;
  sibuk?: boolean;
  tutup: () => void;
  fokus?: HTMLElement | null;
  kaki?: (batalkan: () => void) => ReactNode;
  children: ReactNode;
}) {
  const { batal, dialog } = useBatalUbah();
  const daftar = useDaftarDalamPopup();
  const batalkan = () => { if (!sibuk) batal(berubah, tutup); };
  return <Dialog open onOpenChange={(buka, rinci) => {
    if (sibuk) { rinci.cancel(); return; }
    const sasaran = rinci.event?.target;
    if (!buka) {
      if (rinci.reason === "escape-key" || rinci.reason === "outside-press") {
        const tahan = new Event("cancel", { cancelable: true });
        if (rinci.reason === "escape-key") daftar.tahanEscape(tahan);
        else daftar.tahanKlikLuar(tahan);
        if (tahan.defaultPrevented) { rinci.cancel(); return; }
      }
      if (!(sasaran instanceof Element && sasaran.closest("[role=alertdialog]"))) batalkan();
    }
  }}>
    <DialogContent
      showCloseButton={!sibuk}
      finalFocus={() => (fokus?.isConnected ? fokus : true)}
      className={"max-h-[85dvh] gap-3 sm:max-w-lg " +
        (kaki ? "grid-rows-[auto_minmax(0,1fr)_auto]" : "grid-rows-[auto_minmax(0,1fr)]")}
    >
      {daftar.isi(<>
        <DialogHeader className="border-b pb-3">
          <DialogTitle className="min-w-0 leading-tight wrap-anywhere">{judul}</DialogTitle>
          <DialogDescription>{keterangan}</DialogDescription>
        </DialogHeader>
        <div className="grid min-w-0 auto-rows-max content-start gap-3 overflow-y-auto px-1 py-1">{children}</div>
        {kaki && <DialogFooter className="max-sm:grid max-sm:grid-cols-2 max-sm:[&>:only-child]:col-span-2">{kaki(batalkan)}</DialogFooter>}
        {dialog}
      </>)}
    </DialogContent>
  </Dialog>;
}

export function TombolSisaBarang({ sisa, buka, ubah, kendali, className = "" }: {
  sisa: number;
  buka: boolean;
  ubah: (buka: boolean) => void;
  kendali: string;
  className?: string;
}) {
  if (sisa <= 0) return null;
  return <button
    type="button"
    aria-expanded={buka}
    aria-controls={kendali}
    onClick={() => ubah(!buka)}
    className={"w-fit rounded-sm text-left text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring " + className}
  >
    {buka ? "Ringkas" : "Lihat " + sisa + " barang lainnya"}
  </button>;
}

export function TabelBarangLogistik({ barang, label = "Barang" }: { barang: BarangLogistik[]; label?: string }) {
  const [semua, setSemua] = useState(false);
  const id = useId();
  if (!barang.length) return <p className="text-sm text-muted-foreground">Belum ada barang.</p>;
  return <div className="grid gap-1">
    <table id={id} aria-label={label} className="w-full table-fixed text-left text-sm [&_td]:border-b [&_td]:py-2 [&_th]:border-b [&_th]:pb-2">
      <colgroup><col /><col className="w-1/4" /><col className="w-1/4" /></colgroup>
      <thead>
        <tr>
          <th scope="col">Nama barang</th>
          <th scope="col" className="px-2 text-right">Jumlah</th>
          <th scope="col">Satuan</th>
        </tr>
      </thead>
      <tbody>
        {(semua ? barang : barang.slice(0, 5)).map((item, indeks) => <tr key={item.nama + "-" + indeks} className="align-top">
          <td className="wrap-anywhere">{item.nama}</td>
          <td className="px-2 text-right tabular-nums wrap-anywhere">{jumlahLogistik(item.jumlah)}</td>
          <td className="wrap-anywhere">{item.satuan}</td>
        </tr>)}
      </tbody>
    </table>
    <TombolSisaBarang sisa={barang.length - 5} buka={semua} ubah={setSemua} kendali={id} />
  </div>;
}
