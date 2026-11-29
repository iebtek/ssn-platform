"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Badge } from "../../gaya/b/_ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "../../gaya/b/_ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "../../gaya/b/_ui/empty";
import { bulan, setelah, tanggal } from "../_bersama/tanggal-ck";
import type { Nota } from "../penjualan-ke-outlet/contoh";
import { ringkasMingguan, seriPenjualan, tanggalPendek, type DataBeranda, type ringkasanProduksi } from "./data";
import { Angka, gridAngka, gridDaftar, Kaki, KartuDataBelumSiap, Kosong, Lencana, teksMerah, type CobaDataBeranda } from "./kartu";

const Grafik = lazy(() => import("./grafik"));
const mataUangRingkas = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });
const namaBulan = (hari: string, month: "long" | "short") =>
  new Intl.DateTimeFormat("id-ID", { month, timeZone: "UTC" }).format(tanggal(hari));
const rupiah = (n: number) => (n < 0 ? "−" : "") + "Rp" + mataUangRingkas.format(Math.abs(n));
const persen = (n: number, tanda = false) => (n > 0 && tanda ? "+" : "") + formatNumber(Math.round(n * 10) / 10) + "%";

function Perubahan({ kini, lalu, warna }: { kini: number; lalu: number; warna?: boolean }) {
  const Ikon = kini < lalu ? TrendingDown : TrendingUp;
  return <Badge variant="outline" className={warna && lalu > 0 && kini > lalu ? "bg-success text-success-foreground" : undefined}>
    {lalu > 0 ? <><Ikon aria-hidden="true" />{persen((kini - lalu) / lalu * 100, true)}</> : "—"}
  </Badge>;
}

function KerangkaGrafik() {
  return (
    <div data-kerangka-pembelian aria-busy="true" role="status" className="h-44 w-full rounded-lg bg-muted motion-safe:animate-pulse sm:h-52">
      <span className="sr-only">Memuat grafik</span>
    </div>
  );
}

export function GrafikPenjualan({ seri }: { seri: ReturnType<typeof seriPenjualan> }) {
  const [rentang, setRentang] = useState("30");
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const idle = window.requestIdleCallback(() => setSiap(true), { timeout: 1500 });
      return () => window.cancelIdleCallback(idle);
    }
    const timer = window.setTimeout(() => setSiap(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);
  const titik = seri.slice(-Number(rentang));
  const jual = titik.reduce((sum, t) => sum + t.penjualan, 0);
  const beli = titik.reduce((sum, t) => sum + t.pembelian, 0);
  const pilihan = (kelas: string) => (
    <ToggleGroup type="single" variant="outline" size="sm" aria-label="Rentang grafik"
      className={kelas} value={rentang} onValueChange={(value) => { if (value) setRentang(value); }}>
      <ToggleGroupItem value="7">7 hari</ToggleGroupItem>
      <ToggleGroupItem value="30">30 hari</ToggleGroupItem>
      <ToggleGroupItem value="90">3 bulan</ToggleGroupItem>
    </ToggleGroup>
  );
  return (
    <Card className="min-w-0 lg:col-span-4" data-grafik-penjualan>
      <CardHeader>
        <CardTitle>Penjualan vs pembelian</CardTitle>
        <CardDescription>Penjualan Final dan Faktur Pembelian harian</CardDescription>
        <CardAction className="hidden xl:block">{pilihan("")}</CardAction>
      </CardHeader>
      <CardContent className="min-w-0 space-y-3">
        {pilihan("xl:hidden")}
        <div className="-mx-4 grid grid-cols-3 divide-x border-y">
          {([
            ["Total penjualan", jual, "bg-chart-1"],
            ["Total pembelian", beli, "bg-chart-2"],
            ["Selisih", jual - beli, ""],
          ] as const).map(([label, nilai, warna]) => (
            <div className="min-w-0 px-3 py-2.5 lg:px-4" key={label}>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {warna && <span aria-hidden="true" className={"size-2.5 shrink-0 rounded-xs " + warna} />}{label}
              </p>
              <p title={rupiah(nilai)} className="truncate text-base font-semibold tabular-nums lg:text-lg">{rupiah(nilai)}</p>
            </div>
          ))}
        </div>
        {siap ? <Suspense fallback={<KerangkaGrafik />}><Grafik data={rentang === "90" ? ringkasMingguan(titik) : titik} /></Suspense> : <KerangkaGrafik />}
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-chart-1" />Penjualan [Contoh]</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-xs bg-chart-2" />Pembelian</span>
        </div>
      </CardContent>
    </Card>
  );
}

function GrafikWaste({ waste }: { waste: ReturnType<typeof ringkasanProduksi>["waste"] }) {
  const batas = waste.every((b) => b.toleransi === waste[0].toleransi) ? waste[0].toleransi : null;
  const maksimum = Math.max(10, ...waste.map((b) => Math.max(b.persen, b.toleransi) + 2));
  return (
    <div className="relative pb-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bottom-10 flex flex-col justify-between">
        {[0, 1, 2].map((i) => <span key={i} className="border-t border-dashed" />)}
        {batas !== null && (
          <div className="absolute inset-x-0 border-t border-dashed border-destructive" style={{ bottom: batas / maksimum * 100 + "%" }}>
            <span className={"absolute right-0 bottom-1 text-xs " + teksMerah}>toleransi {persen(batas)}</span>
          </div>
        )}
      </div>
      <ul className="relative grid h-36 sm:h-44" style={{ gridTemplateColumns: `repeat(${waste.length}, minmax(0, 1fr))` }}>
        {waste.map((b) => {
          const nama = b.nama.replace(/^\[Contoh\] /, "");
          return (
            <li key={b.id} className="relative flex min-w-0 flex-col items-center justify-end text-xs tabular-nums"
              aria-label={`${nama}: ${persen(b.persen)}, toleransi ${persen(b.toleransi)}`}>
              <span className={b.diAtas ? teksMerah : "text-muted-foreground"}>{persen(b.persen)}</span>
              <span aria-hidden="true" className={"w-1/2 rounded-t " + (b.diAtas ? "bg-destructive" : "bg-chart-3")}
                style={{ height: b.persen / maksimum * 100 + "%" }} />
              <span title={nama} className="absolute top-full mt-2 w-full truncate px-1 text-center text-muted-foreground">{nama}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Ringkasan({ data, hari, produksi, nota, status }: {
  data?: DataBeranda; hari: string; produksi: ReturnType<typeof ringkasanProduksi>; nota: readonly Nota[]; status: CobaDataBeranda;
}) {
  const { nilaiStok = null, nilaiLalu = null, naik = [], terbuang = null } = data ?? {};
  const { kini, batchLalu, waste } = produksi;
  const seri = seriPenjualan(hari, data?.pembelian ?? [], nota);
  const mulai = bulan(hari, 0);
  const lalu = bulan(hari, -1);
  const bulanIni = seri.filter((t) => t.tanggal >= mulai);
  const omset = bulanIni.reduce((sum, t) => sum + t.penjualan, 0);
  const pembelian = bulanIni.reduce((sum, t) => sum + t.pembelian, 0);
  const penjualanLalu = seri.filter((t) => t.tanggal >= lalu && t.tanggal < mulai).reduce((sum, t) => sum + t.penjualan, 0);
  const menyimpang = waste.filter((p) => p.diAtas).length;
  const beda = (nilaiStok ?? 0) - (nilaiLalu ?? 0);
  const nilaiWaste = waste.length ? waste.reduce((sum, p) => sum + p.persen, 0) / waste.length : 0;
  return (
    <>
      <h2 className="text-base font-semibold">Ringkasan CK</h2>
      <div className={gridAngka} data-kisi-angka>
        {data ? <Angka judul="Nilai stok" nilai={nilaiStok === null ? "—" : rupiah(nilaiStok)}
          badge={<Perubahan kini={nilaiStok ?? 0} lalu={nilaiLalu ?? 0} />}
          baris1={nilaiStok === null ? "Harga modal tidak tersedia" : `${beda < 0 ? "Turun " : beda > 0 ? "Naik " : ""}${rupiah(Math.abs(beda))} dari ${tanggalPendek(setelah(hari, -7))}`}
          baris2="Saldo × harga modal" /> : <KartuDataBelumSiap judul="Nilai stok" status={status} />}
        <Angka judul={`Penjualan ${namaBulan(hari, "short")}`} nilai={rupiah(omset)}
          badge={<Perubahan kini={omset} lalu={penjualanLalu} warna />}
          baris1={data ? `Pembelian ${rupiah(pembelian)}` : "[Contoh] Penjualan Final"}
          baris2={data ? `[Contoh] Selisih ${rupiah(omset - pembelian)}` : "Pembelian belum tersedia"} />
        <Angka judul="Waste 7 hari" nilai={persen(nilaiWaste)}
          badge={<Lencana jenis="peringatan">{menyimpang} produk</Lencana>}
          baris1={`[Contoh] ${menyimpang} produk > toleransi`} baris2={data ? `Terbuang ${namaBulan(hari, "short")} ${terbuang === null ? "—" : rupiah(terbuang)}` : "Data Terbuang belum tersedia"} />
        <Angka judul={`Produksi ${namaBulan(hari, "short")}`} nilai={formatNumber(kini.batch)} unit="batch"
          badge={<Perubahan kini={kini.batch} lalu={batchLalu} />}
          baris1={`${kini.produk.size} produk · ${kini.selesai} Log Selesai`}
          baris2={`[Contoh] ${namaBulan(lalu, "long")} ${batchLalu} batch`} />
      </div>
      <div className={gridDaftar}>
        {data ? <GrafikPenjualan seri={seri} />
          : <KartuDataBelumSiap judul="Penjualan vs pembelian" status={status} className="lg:col-span-4" />}
        {data ? <Card className="min-w-0 lg:col-span-3">
          <CardHeader><CardTitle>Harga bahan naik</CardTitle><CardDescription>Kenaikan harga modal terbesar, 30 hari</CardDescription></CardHeader>
          <CardContent>
            {naik.length === 0 ? <Kosong>Belum ada kenaikan harga.</Kosong> : (
              <ul className="space-y-3">
                {naik.slice(0, 5).map((b, i) => (
                  <li key={b.id} className={"grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-1 " + (i >= 3 ? "hidden lg:grid" : "")}>
                    <span className="truncate" title={b.nama}>{b.nama}</span>
                    <span className={"font-medium tabular-nums " + teksMerah}>{persen(b.persen, true)}</span>
                    <span aria-hidden="true" className="col-span-full h-2 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-chart-1/85" style={{ width: (b.persen / Math.max(1, naik[0].persen) * 100) + "%" }} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
          <Kaki tautan={[["Buka Bahan Baku", "bahan-baku"]]} />
        </Card> : <KartuDataBelumSiap judul="Harga bahan naik" status={status} className="lg:col-span-3" />}
        <Card className="min-w-0 lg:col-span-4">
          <CardHeader><CardTitle>Waste per produk</CardTitle><CardDescription>7 hari terakhir · merah = di atas toleransi · [Contoh]</CardDescription></CardHeader>
          <CardContent>
            {waste.length === 0 ? <Kosong>Belum ada Log Produksi.</Kosong> : (
              <GrafikWaste waste={waste} />
            )}
          </CardContent>
        </Card>
        <Empty className="border border-dashed lg:col-span-3">
          <EmptyHeader><EmptyDescription>Ruang untuk kartu audit dan kinerja tim (menunggu bahasan owner).</EmptyDescription></EmptyHeader>
        </Empty>
      </div>
    </>
  );
}
