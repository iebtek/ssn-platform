"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./tabel-dasar";
import { TabelGeser } from "./tabel-geser";
import { KotakCari } from "./kotak-cari";
import { JudulKelompok, type KelompokTabel } from "./kelompok-tabel";
import { GalatMuat } from "./muat";
import { Pagination } from "./pagination";
import { ukuranAwalDetail } from "./paging-detail";

export type BarisPopupPilih<T> = { id: string; teksCari: string; isi: T; kelompok?: KelompokTabel };
type KolomPopup = ReactNode | { judul: ReactNode; className?: string; angka?: boolean };
const pilihanUkuran = [ukuranAwalDetail, 25, 50, 100];
// Baris baru memisahkan kolom di teksCari, jadi tidak ikut diringkas.
const rapikan = (teks: string) => teks.replace(/[^\S\n]+/g, " ").toLocaleLowerCase("id");

export function PopupPilihBarang<T>({
  buka,
  ubahBuka,
  judul = "Atur Barang",
  deskripsi = "Pilih barang yang akan ditambahkan.",
  labelCari = `Cari ${judul.toLowerCase()}`,
  placeholderCari = "Cari nama atau SKU",
  labelTabel = judul,
  baris,
  terpilih,
  ubahTerpilih,
  kolom,
  render,
  saringanKategori,
  pagination,
  pakaiPagination,
  tampilkanJumlah,
  pesanKosong,
  catatan,
  galat,
  bekukanKolom,
  resetPaginationKey,
}: {
  buka: boolean;
  ubahBuka: (buka: boolean) => void;
  judul?: string;
  deskripsi?: string;
  labelCari?: string;
  placeholderCari?: string;
  labelTabel?: string;
  baris: BarisPopupPilih<T>[];
  terpilih: string[];
  ubahTerpilih: (ids: string[]) => void;
  kolom: KolomPopup[];
  render: (baris: BarisPopupPilih<T>, pilih: boolean, ubah: (pilih: boolean) => void) => ReactNode;
  saringanKategori?: ReactNode;
  pagination?: ReactNode;
  /** Beri semua baris hasil saringan Kategori. Pencarian dijalankan sebelum membagi halaman. */
  pakaiPagination?: boolean;
  tampilkanJumlah?: boolean;
  pesanKosong?: ReactNode | ((cari: string, resetCari: () => void) => ReactNode);
  catatan?: ReactNode;
  galat?: { pesan: string; coba: () => void };
  /** Bekukan dua kolom pertama (Pilih dan Nama) saat tabel digeser di HP. */
  bekukanKolom?: boolean;
  resetPaginationKey?: string;
}) {
  const [cari, setCari] = useState("");
  const [draf, setDraf] = useState(terpilih);
  const [bukaLalu, setBukaLalu] = useState(buka);
  const [halaman, setHalaman] = useState(1);
  const [ukuran, setUkuran] = useState(ukuranAwalDetail);
  const [paginationKeyLalu, setPaginationKeyLalu] = useState(resetPaginationKey);
  if (resetPaginationKey !== paginationKeyLalu) {
    setPaginationKeyLalu(resetPaginationKey);
    setHalaman(1);
  }
  if (buka !== bukaLalu) {
    setBukaLalu(buka);
    if (buka) {
      setCari("");
      setDraf(terpilih);
      setHalaman(1);
    }
  }
  function tutup(next: boolean) {
    if (next) setDraf(terpilih);
    if (!next) {
      setCari("");
      setDraf(terpilih);
    }
    ubahBuka(next);
  }
  function ubahCari(teks: string) {
    setCari(teks);
    setHalaman(1);
  }
  const kata = rapikan(cari.trim());
  const hasil = baris.filter((baris) => rapikan(baris.teksCari).includes(kata));
  const jumlahHalaman = Math.max(1, Math.ceil(hasil.length / ukuran));
  const halamanAktif = Math.min(halaman, jumlahHalaman);
  const awal = pakaiPagination ? (halamanAktif - 1) * ukuran : 0;
  const terlihat = pakaiPagination ? hasil.slice(awal, awal + ukuran) : hasil;
  const tabel = (
    <Table aria-label={labelTabel}>
      <TableHeader className="sticky top-0 z-10 bg-muted">
        <TableRow>
          {kolom.map((kepala, i) => typeof kepala === "object" && kepala !== null && "judul" in kepala
            ? <TableHead key={i} scope="col" className={kepala.className} angka={kepala.angka}>{kepala.judul}</TableHead>
            : <TableHead key={i} scope="col">{kepala}</TableHead>)}
        </TableRow>
      </TableHeader>
      <TableBody>
        {terlihat.map((item, i) => {
          const kelompok = item.kelompok;
          const sama = kelompok && hasil[awal + i - 1]?.kelompok?.id === kelompok.id;
          return (
            <Fragment key={item.id}>
              {kelompok && (!i || !sama) && <JudulKelompok kolom={kolom.length} kelompok={kelompok} lanjutan={!i && sama} />}
              {render(item, draf.includes(item.id), (pilih) =>
                setDraf((lama) => pilih ? (lama.includes(item.id) ? lama : [...lama, item.id]) : lama.filter((id) => id !== item.id)))}
            </Fragment>
          );
        })}
        {!hasil.length && !galat && (
          <TableRow><TableCell colSpan={kolom.length} className="whitespace-normal">
            {typeof pesanKosong === "function" ? pesanKosong(kata, () => ubahCari("")) : pesanKosong ?? "Tidak ada hasil"}
          </TableCell></TableRow>
        )}
      </TableBody>
    </Table>
  );
  return (
    <Dialog open={buka} onOpenChange={tutup}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] min-w-0 flex-col sm:max-w-3xl">
        <DialogHeader className="shrink-0">
          <DialogTitle>{judul}</DialogTitle>
          <DialogDescription>{deskripsi}</DialogDescription>
        </DialogHeader>
        <div className="flex shrink-0 flex-wrap gap-2">
          <KotakCari type="search" className="min-w-28 flex-1" aria-label={labelCari} placeholder={placeholderCari}
            value={cari} onChange={(e) => ubahCari(e.target.value)} />
          {saringanKategori && <div className="flex shrink-0 gap-2">{saringanKategori}</div>}
        </div>
        {galat && <GalatMuat galat={galat.pesan} coba={galat.coba} ulangGalatBiasa />}
        <div className="@container flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border [&_[data-slot=table-container]]:min-h-0 [&_[data-slot=table-container]]:overflow-auto">
          {bekukanKolom ? <TabelGeser pemilih>{tabel}</TabelGeser> : tabel}
        </div>
        {pakaiPagination
          ? <Pagination totalBaris={hasil.length} halaman={halamanAktif} jumlah={jumlahHalaman} ukuran={ukuran}
              setHalaman={setHalaman} setUkuran={setUkuran} pilihanUkuran={pilihanUkuran} />
          : pagination && <div className="shrink-0">{pagination}</div>}
        {tampilkanJumlah && <p className="shrink-0 text-sm">{formatNumber(draf.length)} dipilih</p>}
        {catatan && <div className="shrink-0 text-sm text-muted-foreground">{catatan}</div>}
        <DialogFooter className="shrink-0 flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => tutup(false)}>Batal</Button>
          <Button type="button" onClick={() => { ubahTerpilih(draf); tutup(false); }}>Terapkan ({draf.length})</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
