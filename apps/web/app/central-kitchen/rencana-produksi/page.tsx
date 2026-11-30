"use client";

import { useState } from "react";
import { CircleCheck, Clock, Eye, Flame, Plus } from "lucide-react";
import { formatNumber, jumlahRencana, statusRencanaProduksi } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { SelBarang } from "../_bersama/sel-barang";
import { AksiBaris } from "../_bersama/aksi-baris";
import { ProductFilter } from "../_bersama/filter";
import { RentangTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { setelah } from "../_bersama/tanggal-ck";
import { Status, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { hariIni, logRencana, tanggalID, useSesiProduksi, type Rencana } from "../log-produksi/sesi";
import { cariProduk } from "./contoh";
import { FormRencana } from "./form-rencana";
import { LencanaPrototipe, tabelLatar } from "./tampilan";

const statusRencana = {
  Direncanakan: [Clock, "bg-muted text-muted-foreground"],
  Berjalan: [Flame, "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"],
  Selesai: [CircleCheck, "bg-success text-success-foreground"],
} as const;

function LencanaRencana({ status }: { status: keyof typeof statusRencana | "Void" }) {
  if (status === "Void") return <Status nilai="Void" />;
  const [Ikon, warna] = statusRencana[status];
  return <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium " + warna}>
    <Ikon aria-hidden="true" className="size-3" />{status}
  </span>;
}

export default function RencanaProduksi() {
  const sesi = useSesiProduksi();
  const [periode, setPeriode] = useState<Periode>(["", ""]);
  const [status, setStatus] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [buka, setBuka] = useState<{ tanggal: string; baru: boolean }>();
  if (buka) return <FormRencana sesi={sesi} tanggalAwal={buka.tanggal} baru={buka.baru} kembali={() => setBuka(undefined)} />;

  const perTanggal = new Map<string, Rencana[]>();
  for (const r of sesi.rencana) {
    const semua = perTanggal.get(r.tanggal);
    if (semua) semua.push(r);
    else perTanggal.set(r.tanggal, [r]);
  }
  const kata = cari.trim().toLowerCase();
  const dasar = [...perTanggal].map(([tanggal, semua]) => {
    const aktif = semua.filter((r) => !r.void);
    const produk = aktif.length ? aktif : semua;
    const logs = aktif.map((r) => logRencana(sesi, r.id));
    const dimasak = logs.filter(Boolean).length;
    const tahap = !aktif.length ? "Void" : statusRencanaProduksi(true, logs.map((l) => l ? { status: "Tersimpan", selesai: l.selesai } : null)) === "Selesai" ? "Selesai" : dimasak ? "Berjalan" : "Direncanakan";
    return { tanggal, produk, dimasak, tahap, batch: jumlahRencana(produk.map((r) => r.batch)) } as const;
  }).filter((r) => (!periode[0] || r.tanggal >= periode[0] && r.tanggal <= periode[1]) &&
    [r.tanggal, tanggalID(r.tanggal), ...r.produk.map((p) => cariProduk(p.produk).nama)]
      .some((teks) => teks.toLowerCase().includes(kata)));
  const baris = dasar.filter((r) => !status.length || status.includes(r.tahap))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  return <section className={"flex min-w-0 flex-1 flex-col gap-4 " + tabelLatar}>
    <LencanaPrototipe />
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold tracking-tight">Rencana Produksi</h1>
      <Button className={tombolUtamaHP} onClick={() => {
        let tanggal = hariIni();
        while (perTanggal.has(tanggal)) tanggal = setelah(tanggal, 1);
        setBuka({ tanggal, baru: true });
      }}><Plus aria-hidden="true" /> Buat Rencana</Button>
    </header>
    <TabelCK judul="Rencana Produksi" kolom={["Tanggal produksi", "Produk", "Total produk", "Total batch", "Sudah dimasak", "Status"]}
      kolomAngka={["Total produk", "Total batch", "Sudah dimasak"]} aksi page={halaman} setPage={setHalaman}
      cari={<Input aria-label="Cari tanggal atau produk" placeholder="Cari tanggal atau produk…" value={cari}
        onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<><RentangTanggal nilai={periode} semuaTanggal ubah={(a, b) => { setPeriode([a, b]); setHalaman(1); }} />
        <ProductFilter label="Status" statusBaris={dasar.map((r) => r.tahap)} values={[...Object.keys(statusRencana), "Void"]} selected={status}
          onChange={(v) => { setStatus(v); setHalaman(1); }} /></>}
      rows={baris.map((r) => {
        const tanggalTampil = tanggalID(r.tanggal);
        const lihat = () => setBuka({ tanggal: r.tanggal, baru: false });
        const jumlah = formatNumber(r.produk.length);
        return {
          id: r.tanggal,
          sel: [tanggalTampil, <SelBarang key="produk" barang={r.produk.map((p) => cariProduk(p.produk).nama)} cari={cari} />,
            jumlah, formatNumber(r.batch), formatNumber(r.dimasak) + "/" + jumlah, <LencanaRencana key="status" status={r.tahap} />],
          aksi: <AksiBaris nama={"rencana " + tanggalTampil} jumlahMaks={1} tindakan={[{ nama: "Lihat", ikon: Eye, jalankan: lihat }]} />,
        };
      })} />
  </section>;
}
