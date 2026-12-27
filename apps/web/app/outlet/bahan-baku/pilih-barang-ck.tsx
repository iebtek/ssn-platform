"use client";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "../../gaya/b/_ui/dialog";
import { KotakCari } from "../../central-kitchen/_bersama/kotak-cari";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { IsiTabelKosong } from "../../central-kitchen/_bersama/tabel";
import { cariSatuanCocok, formatRupiahOutlet, type PilihanCkItem } from "../_bersama/data-bahan";

const namaBeku = "sticky left-0 z-10 w-[min(9rem,48cqw)] min-w-[min(9rem,48cqw)] sm:w-44";

function kunciItem(item: { jenis_item: string; item_id: string }) {
  return `${item.jenis_item}:${item.item_id}`;
}

export function PilihBarangCk({
  daftarCk,
  bahanId,
  nilai,
  satuan,
  disabled,
  terapkan,
}: {
  daftarCk: PilihanCkItem[];
  bahanId?: string;
  nilai: PilihanCkItem | null;
  satuan: { satuan: string }[];
  disabled: boolean;
  terapkan: (item: PilihanCkItem) => void;
}) {
  const [buka, setBuka] = useState(false);
  const [cari, setCari] = useState("");
  const [pilihan, setPilihan] = useState("");

  const kata = cari.trim().toLowerCase();
  const daftar = daftarCk.map((barang) => {
    const kunci = kunciItem(barang);
    const dipakaiLain = barang.dipakai_oleh_id && barang.dipakai_oleh_id !== bahanId;
    const cocok = cariSatuanCocok(satuan, barang.satuan);
    const alasan = dipakaiLain
      ? `Dipakai ${barang.dipakai_oleh_nama}${barang.dipakai_oleh_status === "nonaktif" ? " (nonaktif)" : ""}`
      : cocok ? "" : `Satuan ${barang.satuan} belum ada di bahan ini`;
    return { barang, kunci, alasan, urutan: dipakaiLain ? 2 : cocok ? 0 : 1 };
  });

  const bisaDipilih = (kunci: string) => daftar.some((item) => item.kunci === kunci && !item.alasan);
  const hasil = daftar
    .filter(({ barang }) => `${barang.nama} ${barang.sku} ${barang.nama_varian ?? ""}`.toLowerCase().includes(kata))
    .sort((a, b) => a.urutan - b.urutan || (a.barang.nama ?? "").localeCompare(b.barang.nama ?? "", "id"));

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => {
          const awal = nilai ? kunciItem(nilai) : "";
          setPilihan(bisaDipilih(awal) ? awal : "");
          setCari("");
          setBuka(true);
        }}
      >
        {nilai ? "Ganti" : "Pilih barang CK"}
      </Button>
      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] min-w-0 grid-rows-[auto_auto_minmax(0,auto)_auto] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Pilih barang CK</DialogTitle>
            <DialogDescription>
              Pilih satu barang yang belum dipakai bahan lain. Satuannya harus ada di tabel Satuan bahan ini.
            </DialogDescription>
          </DialogHeader>
          <KotakCari
            aria-label="Cari barang CK"
            placeholder="Cari nama atau SKU…"
            className="sm:w-64"
            value={cari}
            onChange={(event) => setCari(event.target.value)}
          />
          <div className="@container min-h-0 max-h-[min(45dvh,100dvh-17rem)] min-w-0 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-full">
            <Table aria-label="Pilih barang CK">
              <TableHeader className="sticky top-0 z-20 bg-muted">
                <TableRow>
                  <TableHead>Pilih</TableHead>
                  <TableHead className={`${namaBeku} bg-muted`}>Nama</TableHead>
                  <TableHead>Satuan</TableHead>
                  <TableHead angka>Harga CK</TableHead>
                  <TableHead>Keterangan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hasil.map(({ barang, kunci, alasan }) => {
                  const dipilih = pilihan === kunci;
                  const label = barang.nama_varian && barang.nama_varian !== barang.nama
                    ? `${barang.nama} · ${barang.nama_varian}`
                    : barang.nama;
                  return (
                    <TableRow
                      key={kunci}
                      aria-disabled={!!alasan}
                      data-state={dipilih ? "selected" : undefined}
                      className={alasan ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer"}
                      onClick={() => { if (!alasan) setPilihan(kunci); }}
                    >
                      <TableCell>
                        <input
                          name="barang-ck"
                          type="radio"
                          aria-label={`${label} ${barang.sku}`}
                          className="size-4 align-middle accent-primary"
                          checked={dipilih}
                          disabled={!!alasan}
                          onChange={() => setPilihan(kunci)}
                        />
                      </TableCell>
                      <TableCell className={`${namaBeku} whitespace-normal font-medium ${dipilih ? "bg-muted" : "bg-card"}`}>
                        <span className="block">{label}</span>
                        <span className="block text-xs font-normal text-muted-foreground">{barang.sku}</span>
                      </TableCell>
                      <TableCell>{barang.satuan}</TableCell>
                      <TableCell angka>{formatRupiahOutlet(barang.harga_jual)}</TableCell>
                      <TableCell>
                        <span className="block w-[calc(52cqw-1.5rem)] whitespace-normal wrap-anywhere sm:w-auto sm:max-w-52">
                          {alasan || (dipilih ? "Terpilih" : "Tersedia")}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!hasil.length && (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <IsiTabelKosong
                        judul="Barang CK tidak ditemukan"
                        catatan="Coba ubah kata kunci pencarian."
                        reset={cari ? () => setCari("") : false}
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <DialogFooter className="flex-row justify-end">
            <Button type="button" variant="outline" onClick={() => setBuka(false)}>Batal</Button>
            <Button
              type="button"
              disabled={!bisaDipilih(pilihan)}
              onClick={() => {
                const dipilih = daftar.find((item) => item.kunci === pilihan);
                if (dipilih) terapkan(dipilih.barang);
                setBuka(false);
              }}
            >
              Terapkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
