"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CircleCheck, Eye, Pencil, TriangleAlert } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { BilahFilter } from "../_bersama/bilah-filter";
import { AksiBaris } from "../_bersama/aksi-baris";
import { formatNumber, formatTanggal } from "../_bersama/isian";
import { KartuCatatan, kartuIsian } from "../_bersama/kartu-catatan";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Pilihan } from "../_bersama/pilihan";
import { RentangTanggal, pilihanCepatTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { Status } from "../_bersama/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { formHalaman, judulHalaman } from "../_bersama/tabel";
import { Kembali } from "../daftar-stok/tampilan";
import { hariIni } from "../_bersama/tanggal-ck";
import { logContoh, type Log } from "./contoh";

const gulir = "min-w-0 overflow-hidden rounded-lg border";
const kepalaBeku = "sticky left-0 z-10 bg-muted";
const selBeku = "sticky left-0 z-[1] bg-background";

function TabelLog({ judul, kolom, rows }: { judul: string; kolom: string[]; rows: { id: string; isi: ReactNode[] }[] }) {
  return (
    <div className={gulir}>
      <Table aria-label={judul} tabIndex={0}>
        <TableHeader className="bg-muted"><TableRow>
          {kolom.map((k, i) => <TableHead key={k} scope="col" className={i === 0 ? kepalaBeku : k === "Aksi" ? "sticky right-0 bg-muted" : undefined}>{k}</TableHead>)}
        </TableRow></TableHeader>
        <TableBody>
          {rows.map(({ id, isi }) => <TableRow key={id}>
            {isi.map((v, i) => <TableCell key={kolom[i]} className={i === 0 ? selBeku : kolom[i] === "Aksi" ? "sticky right-0 bg-background" : undefined}>{v}</TableCell>)}
          </TableRow>)}
          {!rows.length && <TableRow><TableCell colSpan={kolom.length} className="h-24 text-center">Tidak ada log yang cocok dengan filter.</TableCell></TableRow>}
        </TableBody>
      </Table>
    </div>
  );
}

function qc(label: string) {
  if (label === "—") return label;
  const lolos = label === "Lolos";
  const Ikon = lolos ? CircleCheck : TriangleAlert;
  return <span className={"inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium " +
    (lolos ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground")}>
    <Ikon aria-hidden="true" className="size-3 shrink-0" /> {label}
  </span>;
}

function Detail({ log, kembali }: { log: Log; kembali: () => void }) {
  const { item, hasil } = log;
  const selisih = hasil === null ? null : hasil - item.standar!;
  const waste = hasil === null ? null : Math.max(0, log.baseline - hasil);
  const fakta = [
    ["Produk", item.nama], ["Tanggal", formatTanggal(log.tanggal)], ["Dibuat oleh", log.dibuat],
    ["Jumlah batch", formatNumber(log.batch)], ["Versi resep", "v" + log.versi],
    ["Status produksi", <Status key="produksi" nilai={log.status} />], ["QC olah", qc(log.qcOlah)],
    ["QC packing", log.packing.length ? qc(log.qc) : "—"], ["Sesuai resep", hasil === null ? "—" : "Ya"],
  ] as const;
  return (
    <section className={formHalaman}>
      <p className="w-fit rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">Prototipe · data contoh, belum tersimpan</p>
      <KepalaDetail judul="Daftar Log" status={log.dokumen} identitas={log.id} kembali={
        <Kembali href="/central-kitchen/daftar-log/" asal="Daftar Log" buka={kembali} />
      } />
      <Card className={kartuIsian}>
        <h2 className="font-semibold">Informasi Log</h2>
        <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
          {fakta.map(([label, nilai]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{nilai}</dd></div>)}
        </dl>
      </Card>
      <Card className={kartuIsian}>
        <h2 className="font-semibold">Hasil produksi</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div><dt>Hasil aktual</dt><dd>{hasil === null ? "—" : formatNumber(hasil) + " " + item.satuan}</dd></div>
          <div><dt>Selisih standar</dt><dd>{selisih === null ? "—" : (selisih > 0 ? "+" : "") + formatNumber(selisih) + " " + item.satuan}</dd></div>
          <div><dt>Waste</dt><dd>{waste === null ? "—" : <Status nilai={formatNumber(waste) + " " + item.satuan + " · " + formatNumber(100 * waste / log.baseline) + "%"} />}</dd></div>
          <div><dt>Sumber baseline</dt><dd>{hasil === null ? "—" : log.sumberBaseline}</dd></div>
        </dl>
      </Card>
      {log.packing.length > 0 && <Card className={kartuIsian}>
        <h2 className="font-semibold">Riwayat lanjutan packing</h2>
        <TabelLog judul="Riwayat packing" kolom={["Tanggal", "Hasil packing", "Status", "QC"]} rows={log.packing.map((p) => ({
          id: p.tanggal, isi: [formatTanggal(p.tanggal), formatNumber(p.jumlah) + " pack", <Status key="status" nilai={p.status} />, qc(p.qc)],
        }))} />
        <p className="text-sm text-muted-foreground">Total packing {formatNumber(log.packing.reduce((jumlah, p) => jumlah + p.jumlah, 0))} pack.</p>
      </Card>}
      <KartuCatatan value={log.catatan} bacaSaja />
    </section>
  );
}

export default function DaftarLog() {
  const [hari] = useState(hariIni);
  const [periode, setPeriode] = useState<Periode>(() => pilihanCepatTanggal(hari)["Bulan Ini"]);
  const [cari, setCari] = useState("");
  const [voidTampil, setVoid] = useState(false);
  const [ukuran, setUkuran] = useState(10);
  const [halaman, setHalaman] = useState(1);
  const [detail, setDetail] = useState<Log>();
  const q = cari.trim().toLowerCase();
  const rows = logContoh(hari).filter((r) =>
    (voidTampil || r.dokumen !== "Void") &&
    (!periode[0] || r.tanggal >= periode[0]) && (!periode[1] || r.tanggal <= periode[1]) &&
    [r.item.nama, r.id, r.catatan].some((nilai) => nilai.toLowerCase().includes(q)),
  );
  const total = Math.max(1, Math.ceil(rows.length / ukuran));
  if (detail) return <Detail log={detail} kembali={() => setDetail(undefined)} />;
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <header>
        <p className="mb-2 w-fit rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">Prototipe · data contoh, belum tersimpan</p>
        <h1 className={judulHalaman}>Daftar Log</h1>
        <p className="text-muted-foreground">Riwayat produksi, draf, dan lanjutan packing</p>
      </header>
      <BilahFilter label="Pencarian dan filter log" kolom={null}
        cari={<Input type="search" aria-label="Cari log" placeholder="Cari produk, ID Log, atau catatan…" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
        filter={<>
          <RentangTanggal nilai={periode} semuaTanggal ubah={(mulai, akhir) => { setPeriode([mulai, akhir]); setHalaman(1); }} />
          <label className="flex min-h-8 items-center gap-2 text-sm">
            <input type="checkbox" checked={voidTampil} onChange={(e) => { setVoid(e.target.checked); setHalaman(1); }} /> Tampilkan Void
          </label>
        </>}
      />
      <TabelLog judul="Daftar Log" kolom={["Produk", "Tanggal", "ID Log", "Hasil aktual", "Status produksi", "QC", "Status dokumen", "Catatan", "Dibuat oleh", "Aksi"]}
        rows={rows.slice((halaman - 1) * ukuran, halaman * ukuran).map((r) => ({
          id: r.id,
          isi: [r.item.nama, formatTanggal(r.tanggal), r.id, r.hasil === null ? "—" : formatNumber(r.hasil) + " " + r.item.satuan,
            <Status key="produksi" nilai={r.status} />, qc(r.qc), <Status key="dok" nilai={r.dokumen} />,
            r.catatan || "—", r.dibuat,
            <div key="aksi" className="flex items-center gap-1">
              <AksiBaris nama={r.id} jumlahMaks={2} tindakan={[{ nama: "Lihat detail", ikon: Eye, jalankan: () => setDetail(r) }]} />
              {r.dokumen === "Draf" && <Button asChild variant="ghost" size="icon" className="size-8" aria-label={"Lanjutkan " + r.id} title="Lanjutkan"><Link href="/central-kitchen/log-produksi/"><Pencil /></Link></Button>}
            </div>],
        }))} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2">Baris per halaman <Pilihan label="Baris per halaman" value={String(ukuran)} ubah={(v) => { setUkuran(Number(v)); setHalaman(1); }}
          opsi={[10, 25, 50].map((n) => ({ label: String(n), value: String(n) }))} /></div>
        <div className="flex items-center gap-1">
          <span>{formatNumber(halaman)} dari {formatNumber(total)}</span>
          <Button variant="outline" size="icon" aria-label="Halaman sebelumnya" disabled={halaman === 1} onClick={() => setHalaman(halaman - 1)}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" aria-label="Halaman berikutnya" disabled={halaman >= total} onClick={() => setHalaman(halaman + 1)}><ChevronRight /></Button>
        </div>
      </div>
    </section>
  );
}
