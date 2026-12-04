"use client";

import { type ReactNode, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, Clock, Info, Plus, Receipt, TriangleAlert } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { buatSimpananKartu, KartuRingkasHariIni, useDataKartuTerakhir } from "../_bersama/kartu-ringkas-hari-ini";
import { GalatMuat, useMuatDaftar } from "../_bersama/muat";
import { Status } from "../_bersama/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { tanggal } from "../_bersama/tanggal-ck";
import type { Dok } from "./data";
import { bacaPOBelumDifaktur, type BarisPOBelumDifaktur, type DataPOBelumDifaktur } from "./data-po-belum-difaktur";
import { hitungSegmenPO } from "./segmen-po-belum-difaktur";

const judul = "PO belum difakturkan";
const simpanan = buatSimpananKartu<DataPOBelumDifaktur>();
const tgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const teksMerah = "text-[color-mix(in_srgb,var(--primary)_75%,var(--foreground))] dark:text-sidebar-accent-foreground";
const aksi = "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-primary hover:underline dark:text-sidebar-accent-foreground";
const namaSupplier = (po: BarisPOBelumDifaktur) => po.supplier ?? "Supplier terhapus";
const barangDiterima = (po: BarisPOBelumDifaktur) =>
  formatNumber(po.barang_diterima) + " dari " + formatNumber(po.barang_total) + " diterima";
const umurHari = (umur: number) => umur === 0 ? "hari ini" : formatNumber(umur) + " hari";

function Umur({ umur }: { umur: number }) {
  const lama = umur > 7;
  const Ikon = lama ? TriangleAlert : Clock;
  return <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium "
    + (lama ? "bg-destructive/10 " + teksMerah : "bg-muted text-muted-foreground")}>
    <Ikon aria-hidden className="size-3" />{umurHari(umur)}
  </span>;
}

function AksiFaktur({ po, draf, lanjutkan, sibuk }: {
  po: BarisPOBelumDifaktur; draf?: Dok; lanjutkan: (draf: Dok) => void; sibuk: boolean;
}) {
  return po.draf_faktur_id
    ? <button className={aksi + " disabled:opacity-50"} type="button"
        disabled={!draf || sibuk} onClick={() => { if (draf) lanjutkan(draf); }}>
      <ArrowRight aria-hidden className="size-4" />Lanjutkan
    </button>
    : <Link className={aksi} href={"/central-kitchen/faktur-pembelian/?po=" + encodeURIComponent(po.id)} prefetch={false}>
      <Plus aria-hidden className="size-4" />Buat faktur
    </Link>;
}

function LebihLama({ jumlah }: { jumlah: number }) {
  if (!jumlah) return null;
  return <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted-foreground">
    <Info aria-hidden className="size-4 shrink-0" />
    <span>+{formatNumber(jumlah)} PO lebih dari 10 hari belum difakturkan</span>
    <span aria-hidden>·</span>
    <Link href="/central-kitchen/purchase-order/?status=Menunggu&status=Diproses" className={aksi}>Lihat</Link>
  </div>;
}

export type MuatDaftarFaktur = { galat: string; coba: () => void };

export function KartuPOBelumDifaktur({ daftar, lanjutkan, sibuk, muatDaftar, bungkus }: {
  daftar: readonly Dok[]; lanjutkan: (draf: Dok) => void; sibuk: boolean; muatDaftar: MuatDaftarFaktur;
  bungkus?: (kartu: ReactNode, jumlah: number) => ReactNode;
}) {
  const hasil = useMuatDaftar(bacaPOBelumDifaktur, "pembelian:po-belum-difakturkan");
  const { galat, muat, segarkan } = hasil;
  const data = useDataKartuTerakhir(simpanan, hasil.data);
  useEffect(() => {
    window.addEventListener("ssn:mutasi-ck", segarkan);
    return () => window.removeEventListener("ssn:mutasi-ck", segarkan);
  }, [segarkan]);
  const galatGabungan = muatDaftar.galat || galat;
  if (galatGabungan) return <GalatMuat galat={galatGabungan} ulangGalatBiasa coba={() => {
    muatDaftar.coba();
    muat();
  }} />;
  const baris = data?.baris ?? [];
  const lebih_lama = data?.lebih_lama ?? 0;
  const { lama, draf, sebagian, menunggu } = hitungSegmenPO(baris);
  const drafTersedia = new Map(daftar.filter((dok) => dok.status === "Draf").map((dok) => [dok.id, dok]));
  const aksiBaris = (po: BarisPOBelumDifaktur) => <AksiFaktur po={po} sibuk={sibuk} lanjutkan={lanjutkan}
    draf={po.draf_faktur_id ? drafTersedia.get(po.draf_faktur_id) : undefined} />;

  const kartu = <KartuRingkasHariIni kunci="po-belum-difakturkan" judul={judul} ikon={<Receipt aria-hidden />}
      keterangan="10 hari terakhir" nilai={baris.length} satuan="PO"
      memuat={data ? undefined : { tinggiIsi: "h-[290px] md:h-[238px]" }}
      segmen={[
        { label: "lama", jumlah: lama, warna: "destructive" },
        { label: "ada draf faktur", jumlah: draf, warna: "muted" },
        { label: "diterima sebagian", jumlah: sebagian, warna: "blue" },
        { label: "menunggu", jumlah: menunggu, warna: "warning" },
      ]}
      kosong={!data || baris.length ? undefined : <div className="mt-1 grid gap-3">
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <CircleCheck aria-hidden className="size-4 shrink-0" />Semua PO sudah difakturkan
        </p>
        <LebihLama jumlah={lebih_lama} />
      </div>}>
      {baris.length > 0 && <div className="grid min-w-0 gap-3">
        <div tabIndex={0} role="region" aria-label="Rincian PO belum difakturkan"
          className="hidden max-h-[238px] overflow-auto overscroll-contain rounded-lg border bg-card [scrollbar-width:thin] md:block [&>[data-slot=table-container]]:overflow-visible">
          <Table aria-label={judul} className="bg-card">
            <TableHeader className="sticky top-0 z-10 bg-muted">
              <TableRow>{["Nomor PO", "Supplier", "Tanggal", "Umur", "Barang", "Status", "Aksi"].map((label) =>
                <TableHead key={label} scope="col" className="h-9 text-muted-foreground">
                  {label === "Aksi" ? <span className="sr-only">{label}</span> : label}
                </TableHead>)}</TableRow>
            </TableHeader>
            <TableBody>{baris.map((po) => <TableRow key={po.id} className="h-10 bg-card">
              <TableCell className="font-medium">{po.nomor}</TableCell>
              <TableCell><span className="block max-w-35 truncate" title={namaSupplier(po)}>{namaSupplier(po)}</span></TableCell>
              <TableCell>{tgl.format(tanggal(po.tanggal))}</TableCell>
              <TableCell><Umur umur={po.umur} /></TableCell>
              <TableCell>{barangDiterima(po)}</TableCell>
              <TableCell><Status nilai={po.status} /></TableCell>
              <TableCell className="text-right">{aksiBaris(po)}</TableCell>
            </TableRow>)}</TableBody>
          </Table>
        </div>
        <ul tabIndex={0} aria-label="Rincian PO belum difakturkan"
          className="max-h-[290px] divide-y overflow-y-auto overscroll-contain rounded-lg border bg-card px-3 [scrollbar-width:thin] md:hidden">
          {baris.map((po) => {
            const ringkas = namaSupplier(po) + " · " + tgl.format(tanggal(po.tanggal)) + " · " + barangDiterima(po);
            return <li key={po.id} className="grid h-18 min-w-0 content-center gap-0.5">
              <div className="flex items-center justify-between gap-2">
                <b className="min-w-0 truncate font-medium" title={po.nomor}>{po.nomor}</b><Status nilai={po.status} />
              </div>
              <p className="truncate text-xs text-muted-foreground" title={ringkas}>{ringkas}</p>
              <div className="flex items-center justify-between gap-2">
                <span className={"text-xs " + (po.umur > 7 ? teksMerah : "text-muted-foreground")}>
                  {po.umur > 7 && "Lama · "}{umurHari(po.umur)}
                </span>
                {aksiBaris(po)}
              </div>
            </li>;
          })}
        </ul>
        <LebihLama jumlah={lebih_lama} />
      </div>}
    </KartuRingkasHariIni>;
  return bungkus ? bungkus(kartu, baris.length) : kartu;
}
