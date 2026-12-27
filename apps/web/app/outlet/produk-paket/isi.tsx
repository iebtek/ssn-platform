"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { cn } from "@ssn/ui/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../gaya/b/_ui/dialog";
import { KotakCari } from "../../central-kitchen/_bersama/kotak-cari";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { Status } from "../../central-kitchen/_bersama/status";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TeksSel,
} from "../../central-kitchen/_bersama/tabel-dasar";
import { CentangTabel } from "../../central-kitchen/_bersama/tabel-pilihan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { BahanProduk, IsiPaketBaris, MasterResepItem, UtamaItem } from "../_bersama/data-produk";
import { formatHargaTeks, formatModalRentang, modalResepLintasOutlet, normalTeks } from "../_bersama/produk-logika";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";
const beku = "sticky left-0 z-10 w-32 min-w-32 max-w-32 sm:w-auto sm:min-w-48 sm:max-w-64";

export function jumlahIsiSah(jumlah: number): boolean {
  return Number.isInteger(jumlah) && jumlah >= 1;
}

export function IsiPaket({
  daftarUtama,
  daftarBahan = [],
  daftarMaster = [],
  outletIds = [],
  isi,
  ubah,
  boleh,
}: {
  daftarUtama: UtamaItem[];
  daftarBahan?: BahanProduk[];
  daftarMaster?: MasterResepItem[];
  outletIds?: string[];
  isi: IsiPaketBaris[];
  ubah: (baru: IsiPaketBaris[]) => void;
  boleh: boolean;
}) {
  const [buka, setBuka] = useState(false);
  const [cari, setCari] = useState("");
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [teksJumlah, setTeksJumlah] = useState<Record<string, string>>({});

  function ubahDaftarIsi(baru: IsiPaketBaris[]) {
    const tetapAda = new Set(baru.map((row) => row.produk_utama_id));
    setTeksJumlah((lama) => Object.fromEntries(
      Object.entries(lama).filter(([id]) => tetapAda.has(id)),
    ));
    ubah(baru);
  }

  const hasil = daftarUtama.filter((m) =>
    normalTeks(m.berlaku.nama + " " + m.berlaku.sku).includes(normalTeks(cari)),
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">
          Kasir memilih level dan ekstra lain untuk tiap isi. Tambahan harganya ditambahkan ke harga paket.
        </p>
        {boleh && (
          <TombolAksi
            type="button"
            aksi="tambah"
            onClick={() => {
              setPilihan(isi.map((i) => i.produk_utama_id));
              setCari("");
              setBuka(true);
            }}
          >
            Tambah produk
          </TombolAksi>
        )}
      </div>

      {isi.length > 0 ? (
        <div className="min-w-0 overflow-hidden rounded-lg border bg-background">
          <Table aria-label="Isi paket" className={tabelPutih + " max-sm:min-w-max"}>
            <TableHeader className="[&_th]:bg-muted">
              <TableRow>
                <TableHead className={beku + " bg-muted"}>Produk</TableHead>
                <TableHead angka className="w-32">Jumlah</TableHead>
                <TableHead angka className="w-36">Harga satuan</TableHead>
                <TableHead angka className="w-36">Harga modal</TableHead>
                {boleh && (
                  <TableHead className="w-14">
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isi.map((item) => {
                const m = daftarUtama.find((u) => u.id === item.produk_utama_id);
                const nama = m?.berlaku.nama ?? "Produk tidak ditemukan";
                const nilaiTeks = teksJumlah[item.produk_utama_id] ?? (item.jumlah === 0 ? "" : String(item.jumlah));
                const sah = jumlahIsiSah(item.jumlah);
                return (
                  <TableRow key={item.produk_utama_id}>
                    <TableCell className={beku + " bg-background font-medium"}>
                      <TeksSel bukaSaatDiketuk>{nama}</TeksSel>
                      <span className="block truncate text-xs text-muted-foreground">{m?.berlaku.sku}</span>
                    </TableCell>
                    <TableCell
                      angka
                      aria-invalid={!sah}
                      className={cn("w-28 min-w-28 [&_input]:text-right max-sm:[&_input]:min-h-11")}
                    >
                      <Angka
                        positif
                        desimal={0}
                        wajib
                        disabled={!boleh}
                        value={nilaiTeks}
                        ubah={(v) => {
                          setTeksJumlah((lama) => ({ ...lama, [item.produk_utama_id]: v }));
                          const bersih = v.trim();
                          const angka = bersih === "" ? 0 : Number(bersih);
                          ubah(
                            isi.map((row) =>
                              row.produk_utama_id === item.produk_utama_id
                                ? { ...row, jumlah: Number.isFinite(angka) ? angka : 0 }
                                : row,
                            ),
                          );
                        }}
                      />
                      {!sah && (
                        <p className="mt-1 whitespace-normal text-left text-xs text-destructive sm:hidden">
                          Bilangan bulat min. 1.
                        </p>
                      )}
                    </TableCell>
                    <TableCell angka>{m ? formatHargaTeks(m.berlaku.harga.kasir, true) : "—"}</TableCell>
                    <TableCell angka>
                      {m && outletIds.length
                        ? formatModalRentang(
                            modalResepLintasOutlet(m.berlaku.resep, outletIds, daftarBahan, daftarMaster).map((n) =>
                              n === null || !sah ? null : n * item.jumlah,
                            ),
                          )
                        : "Belum ada harga"}
                    </TableCell>
                    {boleh && (
                      <TableCell angka>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="max-sm:size-11"
                          aria-label={"Hapus " + nama}
                          onClick={() => ubahDaftarIsi(isi.filter((row) => row.produk_utama_id !== item.produk_utama_id))}
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Belum ada produk dalam paket.</p>
      )}

      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] min-w-0 grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:w-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Tambah produk</DialogTitle>
            <DialogDescription>Pilih satu atau beberapa Produk Utama. Jumlah yang sudah diisi tetap tersimpan.</DialogDescription>
          </DialogHeader>
          <KotakCari
            classNameInput={latarIsian}
            aria-label="Cari produk"
            placeholder="Cari nama atau SKU"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
          <div className="min-h-0 overflow-auto rounded-lg border">
            <Table aria-label="Pilihan Produk Utama" className={tabelPutih}>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead className="w-12">Pilih</TableHead>
                  <TableHead>Produk</TableHead>
                  <TableHead angka>Harga satuan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hasil.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>
                      <CentangTabel
                        label={"Pilih " + m.berlaku.nama}
                        terpilih={pilihan.includes(m.id)}
                        ubah={(aktif) =>
                          setPilihan(aktif ? [...pilihan, m.id] : pilihan.filter((id) => id !== m.id))
                        }
                      />
                    </TableCell>
                    <TableCell className="min-w-32 max-w-52 font-medium">
                      <TeksSel>{m.berlaku.nama}</TeksSel>
                      <span className="block text-xs text-muted-foreground">{m.berlaku.sku}</span>
                      {!m.tampil && <Status nilai="Tidak tampil" />}
                    </TableCell>
                    <TableCell angka>{formatHargaTeks(m.berlaku.harga.kasir, true)}</TableCell>
                  </TableRow>
                ))}
                {!hasil.length && (
                  <TableRow>
                    <TableCell colSpan={3}>Produk tidak ditemukan.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <DialogFooter className="flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setBuka(false)}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => {
                ubahDaftarIsi(pilihan.map((id) => isi.find((row) => row.produk_utama_id === id) ?? { produk_utama_id: id, jumlah: 1 }));
                setBuka(false);
              }}
            >
              Terapkan ({pilihan.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
