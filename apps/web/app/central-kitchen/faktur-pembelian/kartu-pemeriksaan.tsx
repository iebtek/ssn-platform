"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { ReceiptText } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { KartuRingkasHariIni } from "../_bersama/kartu-ringkas-hari-ini";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { alamatCekHarga, nilaiSelisih } from "./data-nota";
import type { Dok } from "../purchase-order/data";

const simpan = "ssn:faktur:ringkasan-tab";
const tanpaLangganan = () => () => {};
const bacaTab = () => { try { return localStorage.getItem(simpan) === "cek" ? "cek" : "po"; } catch { return "po"; } };
const bawaan = () => "po" as const;
const teksMerah = "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";
export function RingkasanFaktur({ daftar, namaSupplier, po, jumlahPO }: {
  daftar: Dok[];
  namaSupplier: (f: Dok) => string;
  po: ReactNode;
  jumlahPO: number;
}) {
  const tersimpan = useSyncExternalStore(tanpaLangganan, bacaTab, bawaan);
  const [pilihan, pilih] = useState<"po" | "cek">();
  const tab = pilihan ?? tersimpan;
  const cek = daftar.filter((f) => f.status === "Diterima" && f.statusBayar === "perlu_cek")
    .sort((a, b) => (b.umurCek ?? 0) - (a.umurCek ?? 0));
  const lama = cek.filter((f) => (f.umurCek ?? 0) > 2);
  const lainnya = cek.filter((f) => (f.umurCek ?? 0) <= 2);
  const belum = lainnya.filter((f) => f.alasanBayar === "Nota belum terbaca");
  const segmen = [
    { label: "lama", jumlah: lama.length, warna: "destructive" as const },
    { label: "harga beda", jumlah: lainnya.length - belum.length, warna: "warning" as const },
    { label: "tidak terbaca", jumlah: belum.length, warna: "blue" as const },
  ];
  function pilihTab(nilai: "po" | "cek") {
    pilih(nilai);
    try { localStorage.setItem(simpan, nilai); } catch {}
  }
  function pindah(e: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const baru = e.key === "Home" ? "po" : e.key === "End" ? "cek" : tab === "po" ? "cek" : "po";
    pilihTab(baru);
    document.getElementById("tab-faktur-" + baru)?.focus();
  }
  const aksi = (f: Dok) => <Link className="inline-flex min-h-9 items-center whitespace-nowrap font-semibold text-primary"
    href={alamatCekHarga(f.id)}>Cek harga<span className="sr-only"> {f.nomor}</span></Link>;
  const umur = (f: Dok) => <span className={(f.umurCek ?? 0) > 2 ? teksMerah : "text-muted-foreground"}>
    {(f.umurCek ?? 0) > 2 && "Lama · "}{f.umurCek ? formatNumber(f.umurCek) + " hari" : "hari ini"}
  </span>;
  return (
    <section aria-label="Ringkasan Faktur" className="min-w-0 overflow-hidden rounded-xl border bg-linear-to-t from-primary/7 to-card shadow-md">
      <div role="tablist" aria-label="Ringkasan Faktur" className="flex items-center gap-1 border-b px-2 pt-1 sm:px-4">
        {([["po", "PO belum difakturkan", "PO belum faktur", jumlahPO], ["cek", "Perlu cek harga", "Cek harga", cek.length]] as const)
          .map(([k, label, singkat, jumlah]) => (
            <button type="button" role="tab" id={"tab-faktur-" + k} key={k} tabIndex={tab === k ? 0 : -1}
              aria-selected={tab === k} aria-controls={"panel-faktur-" + k} onClick={() => pilihTab(k)} onKeyDown={pindah}
              className={"inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap border-b-2 px-2 text-sm font-semibold sm:px-3 " +
                (tab === k ? "border-primary text-foreground" : "border-transparent text-muted-foreground")}>
              <span className="sm:hidden">{singkat}</span><span className="max-sm:hidden">{label}</span>
              <span className={"rounded-full px-2 py-0.5 text-xs tabular-nums " + (tab === k ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{formatNumber(jumlah)}</span>
            </button>
          ))}
      </div>
      <div role="tabpanel" id="panel-faktur-po" aria-labelledby="tab-faktur-po" hidden={tab !== "po"}
        className="[&>[data-slot=card]]:rounded-none [&>[data-slot=card]]:border-0 [&>[data-slot=card]]:bg-none [&>[data-slot=card]]:shadow-none">
        {tab === "po" && po}
      </div>
      <div role="tabpanel" id="panel-faktur-cek" aria-labelledby="tab-faktur-cek" hidden={tab !== "cek"}
        className="[&>[data-slot=card]]:rounded-none [&>[data-slot=card]]:border-0 [&>[data-slot=card]]:bg-none [&>[data-slot=card]]:shadow-none">
        {tab === "cek" && <KartuRingkasHariIni kunci="po-belum-difakturkan" judul="Perlu cek harga" ikon={<ReceiptText />}
          keterangan="harga atau jumlah nota beda" nilai={cek.length} satuan="Faktur" segmen={segmen}
          kosong={!cek.length ? "Semua Faktur sudah diperiksa" : undefined}>
          {cek.length > 0 && <>
            <div className="hidden max-h-[238px] overflow-auto overscroll-contain rounded-lg border bg-card md:block [&>[data-slot=table-container]]:overflow-visible">
              <Table aria-label="Faktur perlu cek harga">
                <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
                  {["Faktur", "Supplier", "Umur", "Yang beda", "Selisih", "Aksi"].map((label) =>
                    <TableHead key={label} scope="col" angka={label === "Selisih"}>{label}</TableHead>)}
                </TableRow></TableHeader>
                <TableBody>{cek.map((f) => <TableRow key={f.id}>
                  <TableCell className="font-medium">{f.nomor}</TableCell><TableCell>{namaSupplier(f)}</TableCell>
                  <TableCell>{umur(f)}</TableCell><TableCell>{f.ringkasanCek ?? f.alasanBayar}</TableCell>
                  <TableCell angka>{nilaiSelisih(f.selisihCek)}</TableCell><TableCell>{aksi(f)}</TableCell>
                </TableRow>)}</TableBody>
              </Table>
            </div>
            <ul aria-label="Faktur perlu cek harga" className="max-h-[290px] divide-y overflow-y-auto overscroll-contain rounded-lg border bg-card px-3 md:hidden">
              {cek.map((f) => <li key={f.id} className="grid gap-0.5 py-2">
                <div className="flex items-center justify-between gap-2"><strong>{f.nomor}</strong>{nilaiSelisih(f.selisihCek)}</div>
                <p className="text-xs text-muted-foreground">{namaSupplier(f)} · {f.ringkasanCek ?? f.alasanBayar}</p>
                <div className="flex items-center justify-between gap-2 text-xs">{umur(f)}{aksi(f)}</div>
              </li>)}
            </ul>
          </>}
        </KartuRingkasHariIni>}
      </div>
    </section>
  );
}

export function KartuTanpaNota({ daftar, namaSupplier }: { daftar: Dok[]; namaSupplier: (f: Dok) => string }) {
  const kini = new Date();
  const bulan = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", month: "long" }).format(kini);
  const periode = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(kini).slice(0, 7);
  const perSupplier = new Map<string, { nama: string; jumlah: number }>();
  const faktur = daftar.filter((d) => d.status === "Diterima" && d.alasanTanpaNota != null && d.tanggal.startsWith(periode));
  for (const d of faktur) {
    const lama = perSupplier.get(d.supplier);
    perSupplier.set(d.supplier, { nama: namaSupplier(d), jumlah: (lama?.jumlah ?? 0) + 1 });
  }
  const pemasok = [...perSupplier.values()].sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, "id"));
  return <KartuRingkasHariIni kunci="faktur-tanpa-nota" judul={"Tanpa nota · " + bulan} ikon={<ReceiptText />}
    keterangan="Faktur tanpa nota per supplier bulan ini" nilai={faktur.length} satuan="Faktur" segmen={[]}
    kosong={!faktur.length ? "Belum ada Faktur tanpa nota bulan ini" : undefined}>
    <ul aria-label="Faktur tanpa nota per supplier" className="max-h-56 divide-y overflow-y-auto rounded-lg border bg-card px-3">
      {pemasok.map((s, i) => <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
        <span>{s.nama}</span><span className="shrink-0 font-medium tabular-nums">{formatNumber(s.jumlah)} Faktur</span>
      </li>)}
    </ul>
  </KartuRingkasHariIni>;
}
