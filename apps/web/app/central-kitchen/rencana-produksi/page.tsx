"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { formatNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "../../gaya/b/_ui/dialog";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Status } from "../_bersama/status";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { tombolUtamaHP } from "../_bersama/tabel";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { desimal, hariIni, idBaru, logRencana, simpanSesi, statusLog, stokKini, useSesiProduksi, type Rencana } from "../log-produksi/sesi";
import { produk, cariProduk, totalBahan, prioritas } from "./contoh";
import { Angka, Isian, jumlahSatuan, LencanaPrototipe, opsi, Pesan, PIC, Pilih, TabelProduksi } from "./tampilan";
import { DuaKolom } from "./dua-kolom";

type Baris = Omit<Rencana, "batch"> & { batch: string };

export default function RencanaProduksi() {
  const sesi = useSesiProduksi();
  const [tanggal, setTanggal] = useState("");
  const [edit, setEdit] = useState<Baris[]>();
  const [pilih, setPilih] = useState<string[]>();
  const [cari, setCari] = useState("");
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const hari = tanggal || hariIni();
  const tersimpan = sesi.rencana.filter((r) => r.tanggal === hari && !r.void);
  const baris = edit ?? tersimpan.map((r) => ({ ...r, batch: formatNumber(r.batch) }));
  const dikunci = (r: Baris) => !!logRencana(sesi, r.id);
  const bisaVoid = tersimpan.some((r) => !logRencana(sesi, r.id));
  const saldo = stokKini(sesi);
  const batch = (r: Baris) => desimal(r.batch) ?? 0;
  const kebutuhan = totalBahan(baris.map((r) => ({ ...r, batch: batch(r) }))).map((r) => ({
    ...r, kurang: Math.max(0, r.butuh - saldo[r.id]),
  }));
  const kurang = kebutuhan.filter((r) => r.kurang > 0);

  function lupas() { setEdit(undefined); setGalat(""); setPesan(""); }
  function ubah(id: string, nilai: Partial<Baris>) {
    setEdit(baris.map((r) => r.produk === id ? { ...r, ...nilai } : r));
    setPesan("");
    setGalat("");
  }
  function simpan() {
    if (hari < hariIni()) return setGalat("Tanggal produksi sebelum hari ini tidak boleh disimpan.");
    if (!baris.length) return setGalat("Pilih minimal satu produk.");
    const salah = baris.find((r) => batch(r) < 1 || !Number.isInteger(batch(r)));
    if (salah) return setGalat("Batch minimal 1 dan harus bilangan bulat untuk " + cariProduk(salah.produk).nama + ".");
    if (baris.some((r) => !dikunci(r) && !r.pic.trim())) return setGalat("Isi PIC untuk setiap produk yang akan dimasak.");
    const data = baris.map((r): Rencana => ({ ...r, id: r.id || idBaru("RP", hari), nomorLog: r.nomorLog ?? idBaru("LP", hari), tanggal: hari, batch: batch(r), pic: r.pic.trim() }));
    simpanSesi((s) => ({ ...s, rencana: [
      ...s.rencana.filter((r) => r.tanggal !== hari || r.void || logRencana(s, r.id) && !data.some((x) => x.id === r.id)),
      ...data,
    ] }));
    lupas();
    setPesan("Rencana produksi tersimpan.");
  }

  return <DuaKolom kepala={<>
    <LencanaPrototipe />
    <KepalaDetail judul="Rencana Produksi" />
    <p className="text-sm text-muted-foreground">Rencana masak per tanggal</p>
    {pesan && <Pesan>{pesan}</Pesan>}
    {galat && <Pesan jenis="galat">{galat}</Pesan>}
  </>} isi={<>
    <Card className={kartuIsian}>
      <div className="max-w-64"><Isian id="tanggal-rencana" label="Tanggal Produksi">
        <PilihTanggal id="tanggal-rencana" nilai={hari} ubah={(v) => {
          lupas(); setTanggal(v);
          if (v < hariIni()) setGalat("Tanggal produksi sebelum hari ini tidak boleh disimpan.");
        }} />
      </Isian></div>
    </Card>
    <Card className={kartuIsian}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Produk yang Dimasak</h2>
        <Button variant="outline" onClick={() => { setPilih(baris.map((r) => r.produk)); setCari(""); }}><Plus aria-hidden="true" className="size-4" /> Atur Produk</Button>
      </div>
      {baris.length ? <TabelProduksi nama="Produk yang Dimasak" kolom={["Produk", "Batch", "PIC", "Prioritas"]} angka={["Batch"]}
        baris={baris.map((r) => {
          const p = cariProduk(r.produk);
          const kunci = dikunci(r);
          return { id: r.produk, nilai: [
            <div key="produk" className="w-28 truncate sm:w-48" title={p.nama}><p className="truncate">{p.nama}</p>
              <p className="truncate text-xs text-muted-foreground">± {jumlahSatuan(p.standar * batch(r), p.satuan)} · {statusLog(logRencana(sesi, r.id))}{kunci && ", terkunci"}</p></div>,
            <div key="batch" className="ml-auto w-20"><Angka label={"Batch " + p.nama} nilai={r.batch} disabled={kunci} ubah={(batch) => ubah(r.produk, { batch })} /></div>,
            <div key="pic" className="w-40"><PIC label={"PIC " + p.nama} nilai={r.pic} disabled={kunci} ubah={(pic) => ubah(r.produk, { pic })} /></div>,
            <div key="prioritas" className="w-28"><Pilih label={"Prioritas " + p.nama} nilai={r.prioritas} disabled={kunci}
              pilihan={opsi(prioritas)} ubah={(prioritas) => ubah(r.produk, { prioritas })} /></div>,
          ] };
        })} /> : <p className="text-sm text-muted-foreground">Belum ada produk pada tanggal ini.</p>}
    </Card>
    <Card className={kartuIsian}>
      <h2 className="font-semibold">Total Kebutuhan Bahan</h2>
      {kebutuhan.length ? <TabelProduksi nama="Total Kebutuhan Bahan" kolom={["Bahan", "Stok tersedia", "Dibutuhkan", "Kurang"]}
        angka={["Stok tersedia", "Dibutuhkan", "Kurang"]} baris={kebutuhan.map((r) => ({ id: r.id, nilai: [
          r.nama, jumlahSatuan(saldo[r.id], r.satuan), jumlahSatuan(r.butuh, r.satuan),
          r.kurang ? <span key="kurang" className="font-medium text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]">{jumlahSatuan(r.kurang, r.satuan)}</span> : "—",
        ] }))} /> : <p className="text-sm text-muted-foreground">Pilih produk untuk melihat kebutuhan bahan.</p>}
    </Card>
    <Dialog open={!!pilih} onOpenChange={(open) => { if (!open) setPilih(undefined); }}>
      <DialogContent>
        <DialogTitle>Atur Produk</DialogTitle><DialogDescription>Pilih produk yang akan dimasak.</DialogDescription>
        <Input aria-label="Cari produk" placeholder="Cari produk…" value={cari} onChange={(e) => setCari(e.target.value)} />
        <div className="grid gap-1">
          {produk.filter((p) => p.nama.toLowerCase().includes(cari.trim().toLowerCase())).map((p) => {
            const ada = baris.find((r) => r.produk === p.id);
            return <label key={p.id} className="flex min-h-11 items-center gap-2 rounded-md border px-3">
              <input type="checkbox" checked={pilih?.includes(p.id) ?? false} disabled={!!ada && dikunci(ada)}
                onChange={(e) => setPilih(e.target.checked ? [...(pilih ?? []), p.id] : pilih?.filter((v) => v !== p.id))} />
              {p.nama}
            </label>;
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setPilih(undefined)}>Batal</Button>
          <Button onClick={() => {
            setEdit((pilih ?? []).map((p) => baris.find((r) => r.produk === p) ??
              { id: "", tanggal: hari, produk: p, batch: "1", pic: "", prioritas: "Sedang" }));
            setPilih(undefined); setPesan(""); setGalat("");
          }}>Terapkan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <AlertDialog open={konfirmasi} onOpenChange={setKonfirmasi}>
      <AlertDialogContent>
        <AlertDialogTitle>Void Rencana?</AlertDialogTitle>
        <AlertDialogDescription>Produk yang belum dimasak dibatalkan. Log yang sudah tercatat tetap tersedia.</AlertDialogDescription>
        <AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><AlertDialogAction onClick={() => {
          simpanSesi((s) => ({ ...s, rencana: s.rencana.map((r) => r.tanggal === hari && !logRencana(s, r.id) ? { ...r, void: true } : r) }));
          lupas(); setPesan("Rencana produksi di-Void.");
        }}>Void Rencana</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>} ringkasan={<Card className={kartuIsian} aria-label="Ringkasan rencana">
    <h2 className="font-semibold">Ringkasan Rencana</h2>
    <dl className="grid grid-cols-[1fr_auto] gap-2 text-sm">
      <dt>Produk</dt><dd>{baris.length}</dd>
      <dt>Total batch</dt><dd>{formatNumber(baris.reduce((n, r) => n + batch(r), 0))}</dd>
      <dt>Sudah dimasak</dt><dd>{baris.filter(dikunci).length}</dd>
      <dt className="border-t pt-2">Bahan kurang</dt><dd className="border-t pt-2 font-semibold">{kurang.length}</dd>
    </dl>
    {kurang.map((r) => <div key={r.id} className="space-y-1"><Status nilai="Menipis" />
      <p className="text-sm">{r.nama} kurang {jumlahSatuan(r.kurang, r.satuan)}</p></div>)}
    {kurang.length > 0 && <p className="text-xs text-muted-foreground">Rencana tetap bisa disimpan.</p>}
  </Card>} angka={{ label: "Bahan kurang", nilai: formatNumber(kurang.length) }} tindakan={<>
    <Button variant="outline" className={tombolUtamaHP + " border-destructive/35 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))] hover:bg-destructive/10"} disabled={!bisaVoid} onClick={() => setKonfirmasi(true)}>Void</Button>
    <Button variant="outline" className={tombolUtamaHP} onClick={lupas}>Batal</Button>
    <Button className={tombolUtamaHP + " col-span-2"} onClick={simpan}>Simpan</Button>
  </>} />;
}
