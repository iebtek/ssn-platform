"use client";

import { ChevronRight, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { formatRupiah } from "../../central-kitchen/_bersama/format-rupiah";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Status } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { bacaBerkasMajoo } from "./baca-majoo";
import { angkaLokal, bacaBulan, type DataBulan } from "./data";

export type HasilMajoo = Awaited<ReturnType<typeof bacaBerkasMajoo>>;
export type BerkasMajoo = { nama: string } & ({ galat: string } | { hasil: HasilMajoo });
type JumlahHari = { baru: number; timpa: number; sama: number };

export async function periksaHariImpor(hasil: HasilMajoo[]) {
  const bulan = [...new Set(hasil.flatMap(({ impor }) => impor.hari.map(({ tanggal }) => tanggal.slice(0, 7) + "-01")))];
  const tersimpan = new Map<string, DataBulan["omzet"][number]>();
  for (let i = 0; i < bulan.length; i += 8) {
    const data = await Promise.all(bulan.slice(i, i + 8).map(bacaBulan));
    for (const { omzet } of data) {
      for (const baris of omzet) tersimpan.set(baris.outlet_id + "/" + baris.tanggal, baris);
    }
  }
  return new Map(hasil.map((berkas) => {
    const { outlet_id, impor } = berkas;
    const jumlah: JumlahHari = { baru: 0, timpa: 0, sama: 0 };
    for (const hari of impor.hari) {
      const lama = tersimpan.get(outlet_id + "/" + hari.tanggal);
      if (!lama) jumlah.baru++;
      else if (lama.omzet === hari.omzet && lama.transaksi === hari.transaksi) jumlah.sama++;
      else jumlah.timpa++;
    }
    return [berkas, jumlah];
  }));
}

export function statusBerkasMajoo(hasil: HasilMajoo, semua: HasilMajoo[]) {
  if (semua.filter((baris) => baris.outlet_id === hasil.outlet_id).length > 1) return "Outlet berulang";
  if (hasil.beda.omzet || hasil.beda.transaksi) return "Transaksi atau omzet berbeda dari ringkasan berkas.";
  if (!hasil.impor.hari.length) return "Tidak ada hari lengkap yang bisa disimpan.";
  return "";
}

export function KonfirmasiImpor({ daftar, semua, namaOutlet, hari, galat, sibuk, bolehSimpan, simpan, tutup, kembaliFokus, hapus }: {
  daftar: BerkasMajoo[]; semua: HasilMajoo[]; namaOutlet: Map<string, string>;
  hari?: Map<HasilMajoo, JumlahHari>; galat?: string; sibuk: boolean; bolehSimpan: boolean;
  simpan: () => void; tutup: () => void; kembaliFokus: () => void; hapus?: (indeks: number) => void;
}) {
  const adaMasalah = daftar.some((berkas) => "galat" in berkas || statusBerkasMajoo(berkas.hasil, semua));
  const semuaBaru = hari && [...hari.values()].some(({ baru }) => baru > 0) &&
    [...hari.values()].every(({ timpa, sama }) => timpa === 0 && sama === 0);
  const uang = (nilai: number) => formatRupiah(nilai, true);
  return <Dialog open={daftar.length > 0} onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} onCloseAutoFocus={(e) => { e.preventDefault(); kembaliFokus(); }}
      className="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-xl max-sm:inset-0 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:border-0 max-sm:p-4">
      <DialogHeader className="text-left">
        <DialogTitle>Konfirmasi impor omzet Majoo</DialogTitle>
        <DialogDescription>Cocokkan transaksi dan omzet dari {angkaLokal(daftar.length)} berkas sebelum menyimpan.</DialogDescription>
      </DialogHeader>
      <div className="grid min-h-0 min-w-0 content-start gap-3 overflow-y-auto">
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        {adaMasalah && <PesanInduk gagal>Impor belum bisa disimpan. Periksa berkas dengan status Beda.</PesanInduk>}
        {semuaBaru && !adaMasalah
          ? <PesanInduk>Semua hari di berkas adalah hari baru. Data yang tersimpan dan tanda Abaikan tetap.</PesanInduk>
          : hari && <PesanInduk menunggu>Data omzet lama pada tanggal dan Outlet yang sama akan ditimpa. Tanggal yang tidak ada di berkas tidak berubah. Tanda Abaikan tetap.</PesanInduk>}
        {daftar.map((berkas, i) => {
          const hasil = "hasil" in berkas ? berkas.hasil : undefined;
          const masalah = "galat" in berkas ? berkas.galat : statusBerkasMajoo(berkas.hasil, semua);
          const jumlah = hasil && hari?.get(hasil);
          return <details key={i} open={i === 0 || !!masalah} className="group min-w-0 rounded-lg border bg-card">
            <summary className="flex cursor-pointer list-none items-center gap-2 p-3 [&::-webkit-details-marker]:hidden">
              <ChevronRight aria-hidden className="size-4 shrink-0 group-open:rotate-90" />
              <span className="min-w-0 flex-1">
                <strong className="block truncate">{hasil ? namaOutlet.get(hasil.outlet_id) ?? hasil.outlet_id : "Berkas " + (i + 1)}</strong>
                <span className="block truncate text-xs text-muted-foreground" title={berkas.nama}>{berkas.nama}</span>
              </span>
              {hapus && <button type="button" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-destructive focus-visible:outline-2 focus-visible:outline-ring" aria-label={"Hapus " + (berkas.nama || "berkas")}
                disabled={sibuk} onClick={() => hapus(i)}><Trash2 aria-hidden className="size-4" /></button>}
              <Status nilai={masalah ? "Beda" : "Cocok"} varian={masalah ? "Gagal" : "Selesai"} />
            </summary>
            <div className="grid min-w-0 gap-3 border-t p-3">
              {masalah && <p className="text-sm text-muted-foreground">{masalah}</p>}
              {hasil && <TabelKartuRingkas judul="Perbandingan hitung dan berkas"
                kolom={["Ukuran", "Hitung", "Berkas"]} kolomAngka={["Hitung", "Berkas"]} rows={[
                  { id: "transaksi", nama: "Transaksi", sel: [angkaLokal(hasil.hitung.transaksi), angkaLokal(hasil.ringkasan.transaksi)] },
                  { id: "omzet", nama: "Omzet", sel: [uang(hasil.hitung.omzet), uang(hasil.ringkasan.omzet)] },
                ]} />}
              {jumlah && <dl className="grid grid-cols-3 gap-2 text-sm">
                {([["Hari baru", jumlah.baru], ["Akan menimpa", jumlah.timpa], ["Sama", jumlah.sama]] as const)
                  .map(([label, nilai]) => <div key={label}
                    className={"min-w-0 rounded-lg border p-2 " + (label === "Akan menimpa" && nilai ? "bg-warning text-warning-foreground" : "bg-muted")}>
                    <dt className="text-xs">{label}</dt><dd className="font-semibold">{angkaLokal(nilai)}</dd>
                  </div>)}
              </dl>}
              {!!hasil?.dilewati && <p className="text-xs text-muted-foreground">
                {angkaLokal(hasil.dilewati)} transaksi hari ini tidak disimpan karena harinya belum lengkap.
              </p>}
            </div>
          </details>;
        })}
      </div>
      <DialogFooter className="border-t pt-3 max-sm:grid max-sm:grid-cols-2">
        <TombolAksi aksi="batal" disabled={sibuk} onClick={tutup}>Batal</TombolAksi>
        <TombolAksi aksi="simpan" utama disabled={sibuk || !bolehSimpan} onClick={simpan}>Simpan</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
