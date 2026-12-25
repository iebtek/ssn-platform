"use client";

import { useFinanceBacaSaja } from "../_bersama/finance-baca-saja";
import { useState } from "react";
import { CircleCheck, Clock, Flame } from "lucide-react";
import { formatNumber, jumlahRencana } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { ikonAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { SelBarang } from "../_bersama/sel-barang";
import { AksiBaris } from "../_bersama/aksi-baris";
import { ProductFilter } from "../_bersama/filter";
import { RentangTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { setelah } from "../_bersama/tanggal-ck";
import { Status, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { hariIni, tanggalID } from "../log-produksi/sesi";
import { daftarLog, daftarRencana, dataBarang, katalogKosong, muatKatalog } from "../log-produksi/data";
import { GalatMuat, useMuatDaftar } from "../_bersama/muat";
import { FormRencana } from "./form-rencana";
import { tabelLatar } from "./tampilan";

const statusRencana = {
  Draf: [Clock, "bg-muted text-muted-foreground"],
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
  const daftar = useMuatDaftar(daftarRencana, "produksi:rencana");
  const logs = useMuatDaftar(daftarLog, "produksi:log");
  const master = useMuatDaftar(muatKatalog, "produksi:katalog");
  const katalog = master.data ?? katalogKosong;
  const [periode, setPeriode] = useState<Periode>(["", ""]);
  const [status, setStatus] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const finance = useFinanceBacaSaja();
  const [buka, setBuka] = useState<{ tanggal: string; id?: string }>();
  if (buka) return <FormRencana master={master} tanggalAwal={buka.tanggal} idAwal={buka.id}
    daftar={daftar.data ?? []} logs={logs.data ?? []} kembali={() => { setBuka(undefined); daftar.segarkan(); logs.segarkan(); master.segarkan(); }} />;

  const galat = daftar.galat ?? logs.galat ?? master.galat;
  const menyegarkan = daftar.menyegarkan || logs.menyegarkan || master.menyegarkan;
  const kata = cari.trim().toLowerCase();
  const dasar = (daftar.data ?? []).map(({ id, tanggal, status, baris }) => {
    const aktif = baris.filter((r) => !r.void);
    const produk = aktif.length ? aktif : baris;
    const dimasak = (logs.data ?? []).filter((l) => !l.alasanVoid && aktif.some((r) => r.id === l.rencanaId))
      .reduce((total, l) => total + l.masak.batch, 0);
    const tahap = status !== "Aktif" ? status : dimasak ? "Berjalan" : "Direncanakan";
    return { id, tanggal, produk, dimasak, tahap, batch: jumlahRencana(produk.map((r) => r.batch)) } as const;
  }).filter((r) => (!periode[0] || r.tanggal >= periode[0] && r.tanggal <= periode[1]) &&
    [r.tanggal, tanggalID(r.tanggal), ...r.produk.map((p) => dataBarang(katalog, p.produk).nama)]
      .some((teks) => teks.toLowerCase().includes(kata)));
  const baris = dasar.filter((r) => !status.length || status.includes(r.tahap))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  const tombolBuat = !finance && <Button className={tombolUtamaHP} disabled={!daftar.data || !master.data || !!galat} onClick={() => {
        let tanggal = hariIni();
        while (daftar.data?.some((r) => r.tanggal === tanggal)) tanggal = setelah(tanggal, 1);
        master.segarkan();
        setBuka({ tanggal });
      }}><ikonAksi.tambah aria-hidden="true" /> Buat Rencana</Button>;
  return <section className={"relative flex min-h-0 min-w-0 flex-1 flex-col gap-4 " + tabelLatar}>
    {galat && <GalatMuat galat={galat} coba={() => { daftar.muat(); logs.muat(); master.muat(); }} ulangGalatBiasa />}
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold tracking-tight">Rencana Produksi</h1>
      {tombolBuat}
    </header>
    <TabelCK judul="Rencana Produksi" kolom={["Tanggal produksi", "Produk", "Total produk", "Total batch", "Sudah dimasak", "Status"]}
      kosong={{ judul: "Belum ada rencana produksi", catatan: "Buat rencana untuk mulai menjadwalkan produksi.", aksi: tombolBuat,
        reset: !!(cari.trim() || status.length || periode[0] || periode[1]) && (() => {
          setCari(""); setStatus([]); setPeriode(["", ""]); setHalaman(1);
        }) }}
      kolomAngka={["Total produk", "Total batch", "Sudah dimasak"]} aksi page={halaman} setPage={setHalaman}
      cari={<Input aria-label="Cari tanggal atau produk" placeholder="Cari tanggal atau produk…" value={cari}
        onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<><RentangTanggal nilai={periode} semuaTanggal ubah={(a, b) => { setPeriode([a, b]); setHalaman(1); }} />
        <ProductFilter label="Status" varianStatus={{ Draf: "Direncanakan" }} statusBaris={dasar.map((r) => r.tahap)} values={[...Object.keys(statusRencana), "Void"]} selected={status}
          onChange={(v) => { setStatus(v); setHalaman(1); }} /></>}
      memuat={(!daftar.data || !master.data) && menyegarkan && !galat}
      menyegarkan={!!daftar.data && menyegarkan && !galat} rows={baris.map((r) => {
        const tanggalTampil = tanggalID(r.tanggal);
        const lihat = () => { master.segarkan(); setBuka({ tanggal: r.tanggal, id: r.id }); };
        const jumlah = formatNumber(r.produk.length);
        return {
          id: r.id,
          sel: [tanggalTampil, <SelBarang key="produk" barang={r.produk.map((p) => dataBarang(katalog, p.produk).nama)} cari={cari} />,
            jumlah, formatNumber(r.batch), formatNumber(r.dimasak) + "/" + formatNumber(r.batch) + " batch", <LencanaRencana key="status" status={r.tahap} />],
          aksi: <AksiBaris nama={"rencana " + tanggalTampil} jumlahMaks={1} tindakan={[{ nama: "Lihat", ikon: ikonAksi.lihat, jalankan: lihat }]} />,
        };
      })} />
  </section>;
}
