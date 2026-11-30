"use client";

import { useState } from "react";
import { Eye, Flame, Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import { AksiBaris } from "../_bersama/aksi-baris";
import { ProductFilter } from "../_bersama/filter";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { RentangTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { TeksSel } from "../_bersama/tabel-dasar";
import { Status } from "../_bersama/status";
import { TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { jumlahSatuan, LencanaPrototipe, tabelLatar } from "../rencana-produksi/tampilan";
import { cariProduk } from "./contoh";
import { FormLog } from "./form-log";
import { logRencana, simpanSesi, statusLog, statusQC, tanggalID, useSesiProduksi, type Log, type Rencana } from "./sesi";

import { badge, LencanaLog, type StatusLog } from "./lencana";

type Dipilih = { logId?: string; rencana?: Rencana };

export default function LogProduksi() {
  const sesi = useSesiProduksi();
  const akses = useAkses();
  const pencatat = akses.status === "aktif" ? akses.nama : "Pengguna";
  const [periode, setPeriode] = useState<Periode>(["", ""]);
  const [status, setStatus] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [edit, setEdit] = useState<Dipilih>();
  const [pesan, setPesan] = useState("");
  const aktif = sesi.logs.find((l) => l.id === edit?.logId);
  if (edit) return <FormLog key={edit.rencana?.id ?? edit.logId ?? "baru"} log={aktif} rencana={edit.rencana}
    sesi={sesi} pencatat={pencatat} kembali={() => { setPesan(""); setEdit(undefined); }}
    simpan={(log: Log, msg: string) => {
      simpanSesi((s) => ({ ...s, logs: [...s.logs.filter((l) => l.id !== log.id), log] }));
      setEdit((lama) => ({ ...lama, logId: log.id }));
      setPesan(msg);
    }} pesan={pesan} />;

  const dasar = [
    ...sesi.logs.map((l) => ({ id: l.id, nama: cariProduk(l.produk).nama, tanggal: l.masak.tanggal, batch: l.masak.batch,
      hasil: jumlahSatuan(l.masak.hasil, cariProduk(l.produk).satuan), qc: statusQC(l), status: statusLog(l) as StatusLog, edit: { logId: l.id } })),
    ...sesi.rencana.filter((r) => !r.void && !logRencana(sesi, r.id)).map((r) => ({
      id: r.nomorLog ?? r.id, nama: cariProduk(r.produk).nama, tanggal: r.tanggal, batch: r.batch,
      hasil: "—", qc: "—", status: "Belum dicatat" as const, edit: { rencana: r },
    })),
  ].filter((r) => [r.id, r.nama].some((teks) => teks.toLowerCase().includes(cari.trim().toLowerCase())) &&
    (!periode[0] || r.tanggal >= periode[0] && r.tanggal <= periode[1]));
  const baris = dasar.filter((r) => !status.length || status.includes(r.status))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.id.localeCompare(b.id));
  return <section className={"flex min-w-0 flex-1 flex-col gap-4 " + tabelLatar}>
    <LencanaPrototipe />
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><KepalaDetail judul="Log Produksi" /><p className="text-sm text-muted-foreground">Catatan masak, packing, dan QC</p></div>
      <Button className={tombolUtamaHP} onClick={() => { setPesan(""); setEdit({}); }}>
        <Plus aria-hidden="true" /> Di luar rencana
      </Button>
    </header>
    <TabelCK judul="Log Produksi" kolom={["Nomor", "Tanggal masak", "Produk", "Batch", "Hasil", "QC", "Status"]} kolomAngka={["Batch", "Hasil"]}
      aksi page={halaman} setPage={setHalaman}
      cari={<Input aria-label="Cari nomor atau produk" placeholder="Cari nomor atau produk…" value={cari}
        onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<><RentangTanggal nilai={periode} semuaTanggal ubah={(a, b) => { setPeriode([a, b]); setHalaman(1); }} />
        <ProductFilter label="Status" statusBaris={dasar.map((r) => r.status)} values={Object.keys(badge)} selected={status} onChange={(v) => { setStatus(v); setHalaman(1); }} /></>}
      rows={baris.map((r) => ({
        id: r.id, sel: [<TeksSel key="nomor">{r.id}</TeksSel>, tanggalID(r.tanggal), <TeksSel key="produk">{r.nama}</TeksSel>, r.batch, r.hasil, r.qc, r.status === "Void" ? <Status key="status" nilai="Void" /> : <LencanaLog key="status" status={r.status} />],
        aksi: <AksiBaris nama={r.nama} jumlahMaks={1} tindakan={[{
          nama: r.status === "Belum dicatat" ? "Catat hasil masak" : "Lihat", ikon: r.status === "Belum dicatat" ? Flame : Eye,
          jalankan: () => { setPesan(""); setEdit(r.edit); },
        }]} />,
      }))} />
  </section>;
}
