"use client";

import Link from "next/link";
import { Clock, CookingPot, Eye, Flame, Maximize, Package, RefreshCw } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { buatSimpananKartu, KartuRingkasHariIni, useDataKartuTerakhir, type SegmenHariIni } from "../_bersama/kartu-ringkas-hari-ini";
import { GalatMuat } from "../_bersama/muat";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { tanggalPendek } from "../beranda/data";
import { useFinanceBacaSaja } from "../_bersama/finance-baca-saja";
import { alamatLayarProduksi } from "./alamat";
import { jamProduksi, useProduksiHariIni, type ProduksiHariIni } from "./hari-ini";
import { LencanaLog } from "./lencana";
import type { AksiProduksi, BarisProduksi } from "./ringkasan-harian";

const simpanan = buatSimpananKartu<ProduksiHariIni>();
const segmen: { status: keyof ProduksiHariIni["batch"]; warna: SegmenHariIni["warna"] }[] = [
  { status: "Selesai", warna: "success" }, { status: "Dipacking", warna: "warning" },
  { status: "Dimasak", warna: "blue" }, { status: "Belum dicatat", warna: "muted" },
];

function labelAksi(aksi: AksiProduksi) {
  return aksi.jenis === "masak" ? "Catat hasil masak" : aksi.jenis === "packing" ? "Tambah packing" : "Lihat " + aksi.nomor;
}

function TombolProduk({ nama, aksi, jalankan }: { nama: string; aksi: AksiProduksi; jalankan: () => void }) {
  const finance = useFinanceBacaSaja();
  if (finance && aksi.jenis !== "lihat") return null;
  const Ikon = aksi.jenis === "masak" ? Flame : aksi.jenis === "packing" ? Package : Eye;
  return <button type="button" className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm text-[13px] font-medium text-primary focus-visible:ring-2 focus-visible:ring-ring"
    aria-label={labelAksi(aksi) + " · " + nama} onClick={jalankan}><Ikon aria-hidden size={15} />{labelAksi(aksi)}</button>;
}
function TeksBatch({ baris }: { baris: BarisProduksi }) {
  const { dicatat, target } = baris;
  return <>{formatNumber(dicatat)}{target === null ? "" : "/" + formatNumber(target)} batch</>;
}
function DaftarProduk({ data, buka }: { data: ProduksiHariIni; buka: (aksi: AksiProduksi) => void }) {
  return <>
    <div className="hidden max-h-60 overflow-y-auto overscroll-contain rounded-lg border [scrollbar-width:thin] sm:block">
      <Table aria-label="Produksi hari ini" className="w-full">
        <TableHeader className="sticky top-0 bg-muted">
          <TableRow>
            <TableHead scope="col">Produk</TableHead><TableHead scope="col">Batch</TableHead>
            <TableHead scope="col">Status</TableHead><TableHead scope="col"><span className="sr-only">Aksi</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.baris.map((b) => <TableRow key={b.id}>
            <TableCell><TeksSel className="font-medium">{b.nama}</TeksSel>{b.target === null && <span className="ml-2 rounded-full border px-1.5 text-[11px] font-medium text-muted-foreground">Di luar rencana</span>}</TableCell>
            <TableCell><div className="flex items-center gap-2 whitespace-nowrap">
              {b.target !== null && <span className="h-1.5 w-24 overflow-hidden rounded-full bg-muted xl:w-30"><span className="block h-full rounded-full bg-success-foreground" style={{ width: Math.min(b.dicatat / b.target * 100, 100) + "%" }} /></span>}
              <span className="font-medium tabular-nums"><TeksBatch baris={b} /></span>
            </div></TableCell>
            <TableCell><LencanaLog status={b.status} /></TableCell>
            <TableCell className="text-right"><TombolProduk nama={b.nama} aksi={b.aksi} jalankan={() => buka(b.aksi)} /></TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
    </div>
    <ul aria-label="Produk hari ini" className="max-h-67 divide-y overflow-y-auto overscroll-contain [scrollbar-width:thin] sm:hidden">
      {data.baris.map((b) => <li key={b.id}>
        <button type="button" className="flex w-full items-center justify-between gap-2 rounded-none py-2.5 text-left focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={labelAksi(b.aksi) + " · " + b.nama} onClick={() => buka(b.aksi)}>
          <span className="min-w-0"><span className="block truncate font-medium">{b.nama}</span>
            <span className="block text-xs text-muted-foreground"><TeksBatch baris={b} />{b.target === null && " · di luar rencana"}</span>
          </span>
          <LencanaLog status={b.status} />
        </button>
      </li>)}
    </ul>
  </>;
}

function Sisa({ data, buka }: { data: ProduksiHariIni; buka: (aksi: AksiProduksi) => void }) {
  return <div className="rounded-lg border border-warning-foreground/20 bg-warning/50 px-3 py-1 text-[13px]">
    <h3 className="flex items-center gap-1.5 pt-2 pb-1.5 font-semibold text-warning-foreground"><Package aria-hidden size={15} />Belum dikemas dari hari sebelumnya</h3>
    {data.sisa.map((b) => {
      const aksi: AksiProduksi = { jenis: b.bisaPacking ? "packing" : "lihat", id: b.id, nomor: b.nomor };
      return <div key={b.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-warning-foreground/15 py-2 sm:flex-nowrap">
        <p className="min-w-0 basis-full sm:basis-auto sm:flex-1">
          <span className="font-medium">{b.nama}</span>{" "}<span className="text-muted-foreground">sisa {formatNumber(b.sisa)} {b.satuan} · {b.nomor} · masak {tanggalPendek(b.tanggal)}</span>
        </p>
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-warning px-2 py-0.5 text-xs text-warning-foreground"><Clock size={13} aria-hidden />{formatNumber(b.umur)} hari</span>
        <TombolProduk nama={b.nama} aksi={aksi} jalankan={() => buka(aksi)} />
      </div>;
    })}
  </div>;
}

export function KartuProduksi({ buka }: { buka: (aksi: AksiProduksi) => void }) {
  const hasil = useProduksiHariIni();
  const data = useDataKartuTerakhir(simpanan, hasil.data);
  const tanpaRencana = data?.total === 0;
  return <div data-kartu-produksi className="min-w-0 shrink-0 space-y-2 max-lg:[&_div:has(>[data-aksi-layar])]:hidden">
    <KartuRingkasHariIni kunci="produksi" judul="Produksi hari ini" ikon={<CookingPot aria-hidden />}
      keterangan={!data && hasil.galat ? undefined : "diperbarui " + (data ? jamProduksi(data.waktu) : "—")}
      memuat={!data && !hasil.galat ? { tinggiIsi: "h-67 sm:h-60", aksiLaptop: true } : undefined}
      segarkan={<Button type="button" variant="ghost" size="icon-sm" className="size-6 text-muted-foreground"
        aria-label="Segarkan" title="Segarkan" disabled={hasil.menyegarkan} onClick={hasil.segarkan}><RefreshCw aria-hidden className="size-3.5" /></Button>}
      nilai={data?.dicatat ?? 0} total={data?.total ?? 0} satuan="batch"
      kosong={tanpaRencana ? "Belum ada Rencana Produksi hari ini" : !data && hasil.galat ? "Data produksi belum tersedia" : undefined}
      segmen={segmen.map(({ status, warna }) => ({ label: status.toLowerCase(), warna, jumlah: data?.batch[status] ?? 0 }))}
      tambahanLegenda={!!data?.jumlahLuar && <span className="lg:hidden">+{formatNumber(data.jumlahLuar)} di luar rencana</span>}
      aksi={<Button variant="outline" asChild size="sm" className="whitespace-nowrap">
        <Link data-aksi-layar href={alamatLayarProduksi}><Maximize aria-hidden />Layar penuh</Link>
      </Button>}>
      {data && (data.baris.length > 0 || data.sisa.length > 0) && <div className="grid min-w-0 gap-3">
        {data.baris.length > 0 && <DaftarProduk data={data} buka={buka} />}
        {data.sisa.length > 0 && <Sisa data={data} buka={buka} />}
      </div>}
    </KartuRingkasHariIni>
    {hasil.galat && <GalatMuat galat="Data produksi belum berhasil dimuat." coba={hasil.segarkan} ulangGalatBiasa />}
  </div>;
}
