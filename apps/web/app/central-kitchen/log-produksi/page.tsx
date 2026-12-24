"use client";

import { useFinanceBacaSaja } from "../_bersama/finance-baca-saja";
import { useCallback, useEffect, useState } from "react";
import { Flame } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { ikonAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../_bersama/aksi-baris";
import { ProductFilter } from "../_bersama/filter";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { RentangTanggal, type Periode } from "../_bersama/rentang-tanggal";
import { TeksSel } from "../_bersama/tabel-dasar";
import { Status } from "../_bersama/status";
import { TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { jumlahSatuan, Kembali, tabelLatar } from "../rencana-produksi/tampilan";
import { FormLog } from "./form-log";
import { statusLog, tahapLog, tanggalID, type Rencana } from "./sesi";
import { daftarLog, daftarRencana, dataBarang, detailLog, katalogKosong, kunciKatalogProduksi, muatKatalog, resepProduksi, type KatalogProduksi } from "./data";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../_bersama/muat";

import { KartuProduksi } from "./kartu-produksi";
import { badge, LencanaLog, type StatusLog } from "./lencana";

type Dipilih = { logId?: string; rencana?: Rencana; packingLangsung?: boolean };

export default function LogProduksi() {
  const finance = useFinanceBacaSaja();
  const daftar = useMuatDaftar(daftarLog, "produksi:log");
  const rencana = useMuatDaftar(daftarRencana, "produksi:rencana");
  const master = useMuatDaftar(muatKatalog, kunciKatalogProduksi);
  const katalog = master.data ?? katalogKosong;
  const [periode, setPeriode] = useState<Periode>(["", ""]);
  const [status, setStatus] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [edit, setEdit] = useState<Dipilih>();
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) return;
    const timer = window.setTimeout(() => setEdit({ logId: id }), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const semuaRencana = (rencana.data ?? []).flatMap((r) => r.baris);
  function kembali() {
    if (location.search) history.replaceState(null, "", location.pathname);
    setEdit(undefined);
    daftar.segarkan();
    rencana.segarkan();
    master.segarkan();
  }
  if (edit) return <BukaLog key={edit.rencana?.id ?? edit.logId ?? "baru"} pilihan={edit} master={master} rencana={semuaRencana} kembali={kembali} bukaTersimpan={(logId) => setEdit({ logId })} />;

  const galat = daftar.galat ?? rencana.galat ?? master.galat;
  const menyegarkan = daftar.menyegarkan || rencana.menyegarkan || master.menyegarkan;
  const siap = !!daftar.data && !!rencana.data && !!master.data;
  const dimasak = new Map<string, number>();
  for (const l of daftar.data ?? []) {
    if (l.rencanaId && statusLog(l) !== "Void") dimasak.set(l.rencanaId, (dimasak.get(l.rencanaId) ?? 0) + l.masak.batch);
  }
  const dasar = [
    ...(daftar.data ?? []).map((l) => ({ id: l.id, nomor: l.nomor ?? "—", nama: dataBarang(katalog, l.produk).nama,
      tanggal: l.masak.tanggal, batch: l.masak.batch, hasil: jumlahSatuan(l.masak.hasil, dataBarang(katalog, l.produk).satuan),
      qc: l.qc === "Lolos" ? "Layak jual" : l.qc === "Tidak lolos" ? "Tidak layak" : l.qc ? "Sebagian layak" : "—", status: tahapLog(l, resepProduksi(katalog, l.produk, l.versiId)?.jenis) as StatusLog, edit: { logId: l.id } })),
    ...(rencana.data ?? []).filter((h) => h.status === "Aktif").flatMap((h) =>
      h.baris.map((r) => ({ ...r, sisaBatch: r.batch - (r.batchVoid ?? 0) - (dimasak.get(r.id) ?? 0) }))
        .filter((r) => !r.void && r.sisaBatch > 0).map((r) => ({
        id: r.id, nomor: "—", nama: dataBarang(katalog, r.produk).nama, tanggal: r.tanggal, batch: r.sisaBatch,
        hasil: "—", qc: "—", status: "Belum dicatat" as const, edit: { rencana: r },
      }))),
  ].filter((r) => [r.nomor, r.nama].some((teks) => teks.toLowerCase().includes(cari.trim().toLowerCase())) &&
    (!periode[0] || r.tanggal >= periode[0] && r.tanggal <= periode[1]));
  const baris = dasar.filter((r) => !status.length || status.includes(r.status))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.nomor.localeCompare(b.nomor));
  return <section className={"relative flex min-h-0 min-w-0 flex-1 flex-col gap-4 " + tabelLatar}>
    {galat && <GalatMuat galat={galat} coba={() => { daftar.muat(); rencana.muat(); master.muat(); }} ulangGalatBiasa />}
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><KepalaDetail judul="Log Produksi" /><p className="text-sm text-muted-foreground">Catatan masak dan packing</p></div>
      {!finance && <Button className={tombolUtamaHP} disabled={!master.data || !!galat} onClick={() => { master.segarkan(); setEdit({}); }}>
        <ikonAksi.tambah aria-hidden="true" /> Di luar rencana
      </Button>}
    </header>
    <KartuProduksi buka={(aksi) => {
      master.segarkan();
      if (aksi.jenis === "masak") {
        const sisaBatch = Math.max(0, aksi.rencana.batch - (aksi.rencana.batchVoid ?? 0) -
          (dimasak.get(aksi.rencana.id) ?? 0));
        setEdit({ rencana: daftar.data ? { ...aksi.rencana, sisaBatch } : aksi.rencana });
      } else setEdit({ logId: aksi.id, packingLangsung: aksi.jenis === "packing" });
    }} />
    <TabelCK judul="Log Produksi" kolom={["Nomor", "Tanggal masak", "Produk", "Batch", "Hasil", "Kelayakan", "Status"]} kolomAngka={["Batch", "Hasil"]}
      kosong={{ judul: "Belum ada log produksi", catatan: "Hasil produksi yang dicatat akan muncul di sini.",
        reset: !!(cari.trim() || status.length || periode[0] || periode[1]) && (() => {
          setCari(""); setStatus([]); setPeriode(["", ""]); setHalaman(1);
        }) }}
      aksi page={halaman} setPage={setHalaman}
      cari={<Input aria-label="Cari nomor atau produk" placeholder="Cari nomor atau produk…" value={cari}
        onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<><RentangTanggal nilai={periode} semuaTanggal ubah={(a, b) => { setPeriode([a, b]); setHalaman(1); }} />
        <ProductFilter label="Status" statusBaris={dasar.map((r) => r.status)} values={Object.keys(badge).filter((s) => s !== "Dimasak")} selected={status} onChange={(v) => { setStatus(v); setHalaman(1); }} /></>}
      memuat={!siap && menyegarkan && !galat}
      menyegarkan={siap && menyegarkan && !galat} rows={(siap ? baris : []).map((r) => ({
        id: r.id, sel: [<TeksSel key="nomor">{r.nomor}</TeksSel>, tanggalID(r.tanggal), <TeksSel key="produk">{r.nama}</TeksSel>, r.batch, r.hasil, r.qc, r.status === "Void" ? <Status key="status" nilai="Void" /> : <LencanaLog key="status" status={r.status} />],
        aksi: <AksiBaris nama={r.nama} jumlahMaks={1} tindakan={finance && r.status === "Belum dicatat" ? [] : [{
          nama: r.status === "Belum dicatat" ? "Catat hasil masak" : "Lihat", ikon: r.status === "Belum dicatat" ? Flame : ikonAksi.lihat,
          jalankan: () => { master.segarkan(); setEdit(r.edit); },
        }]} />,
      }))} />
  </section>;
}

function BukaLog({ pilihan, master, rencana, kembali, bukaTersimpan }: {
  pilihan: Dipilih; master: ReturnType<typeof useMuatDaftar<KatalogProduksi>>; rencana: Rencana[];
  kembali: () => void; bukaTersimpan: (id: string) => void;
}) {
  const id = pilihan.logId;
  const detail = useMuatDaftar(useCallback(async () => id ? detailLog(id) : undefined, [id]), id ? "produksi:log:" + id : undefined);
  if ((id && !detail.data) || !master.data) return <section className="relative flex min-w-0 flex-1 flex-col gap-4">
    <Kembali href="/central-kitchen/log-produksi/" judul="Log Produksi" aksi={kembali} />
    {detail.galat || master.galat ? <GalatMuat galat={detail.galat ?? master.galat!}
      coba={() => { detail.muat(); master.muat(); }} ulangGalatBiasa /> : <GarisMemuat />}
  </section>;
  return <FormLog awal={detail.data} packingLangsung={pilihan.packingLangsung} rencana={pilihan.rencana} katalog={master.data}
    rencanaDisimpan={rencana.find((r) => r.id === detail.data?.rencanaId)} kembali={kembali}
    bukaTersimpan={bukaTersimpan} segarkanKatalog={master.segarkan} memuat={master.menyegarkan || (!!id && detail.menyegarkan)} />;
}
