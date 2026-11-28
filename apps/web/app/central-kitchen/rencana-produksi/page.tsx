"use client";

import { useState } from "react";
import { Ban, BookOpen, Eye, Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { AksiBaris } from "../_bersama/aksi-baris";
import { TeksSel } from "../_bersama/tabel-dasar";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { Status } from "../_bersama/status";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { formHalaman, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { kartuIsian, latarIsian } from "../_bersama/kartu-catatan";
import { setelah } from "../_bersama/tanggal-ck";
import { desimal, hariIni, idBaru, logOlah, simpanSesi, useSesiProduksi, type Rencana } from "../log-produksi/sesi";
import { produksi, cariProduk, kebutuhan, prioritas } from "./contoh";
import { Angka, Isian, jumlahSatuan, Kembali, LencanaPrototipe, opsi, Pesan, Pilih, TabelProduksi } from "./tampilan";

const maksPic = 40;

type BarisForm = { id?: string; produk: string; batch: string; pic: string; prioritas: string };

export default function RencanaProduksi() {
  const sesi = useSesiProduksi();
  const [tanggal, setTanggal] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [form, setForm] = useState<BarisForm[]>();
  const [pilih, setPilih] = useState<string[]>();
  const [cari, setCari] = useState("");
  const [hapusId, setHapusId] = useState("");
  const [detailId, setDetailId] = useState("");
  const [voidId, setVoidId] = useState("");
  const [alasan, setAlasan] = useState("");
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const hari = tanggal || hariIni();
  const baris = sesi.rencana.filter((r) => r.tanggal === hari);
  const terkunci = (id?: string) => !!id && logOlah(sesi, id)?.status === "Tersimpan";
  const bukaForm = (rencana: Rencana[]) => {
    setGalat("");
    setPesan("");
    setForm(rencana.map((r) => ({ ...r, batch: formatNumber(r.batch) })));
  };
  const kembali = () => { setForm(undefined); setDetailId(""); setGalat(""); setPesan(""); };
  function ubahTanggal(nilai: string) {
    setTanggal(nilai);
    setHalaman(1);
    setPesan("");
    setGalat(nilai < hariIni() ? "Tanggal rencana sebelum hari ini tidak boleh disimpan." : "");
  }
  function ubah(id: string, nilai: Partial<BarisForm>) {
    setForm((lama) => lama?.map((r) => r.produk === id ? { ...r, ...nilai } : r));
  }
  function simpan(status: "Aktif" | "Draf") {
    if (hari < hariIni()) return setGalat("Tanggal rencana sebelum hari ini tidak boleh disimpan.");
    if (!form?.length) return setGalat("Pilih minimal satu produk.");
    const invalid = form.find((r) => {
      const n = desimal(r.batch);
      return !n || n < 1 || !r.prioritas || r.pic.length > maksPic || (status === "Aktif" && !r.pic.trim());
    });
    if (invalid) {
      const syarat = status === "Aktif" ? "batch minimal 1, PIC, dan prioritas" : "batch minimal 1 dan prioritas";
      return setGalat("Lengkapi " + syarat + " untuk " + cariProduk(invalid.produk)?.nama + ".");
    }
    const data = form.map((r): Rencana => {
      const lama = sesi.rencana.find((x) => x.id === r.id);
      if (lama && terkunci(lama.id)) return lama;
      return { ...r, id: r.id ?? idBaru("RP", hari), status, tanggal: hari, batch: desimal(r.batch)!, pic: r.pic.trim() };
    });
    simpanSesi((lama) => ({
      rencana: [...lama.rencana.filter((r) => !data.some((x) => x.id === r.id)), ...data],
      logs: lama.logs.map((l) => {
        if (l.status !== "Draf" || l.asal) return l;
        const rp = data.find((r) => r.id === l.rencanaId);
        const semula = lama.rencana.find((r) => r.id === l.rencanaId);
        return rp && semula && rp.batch !== semula.batch
          ? { ...l, isian: { ...l.isian, batch: formatNumber(rp.batch) } }
          : l;
      }),
    }));
    kembali();
    setPesan(status === "Draf" ? "Draf rencana tersimpan." : "Rencana produksi tersimpan.");
  }
  function voidRencana() {
    simpanSesi((lama) => ({ ...lama,
      rencana: lama.rencana.map((r) => r.id === voidId ? { ...r, status: "Void", alasan: alasan.trim() } : r),
    }));
    setVoidId("");
    setPesan("Rencana produksi di-Void.");
  }
  const detail = sesi.rencana.find((r) => r.id === detailId);
  const isianSatu = form?.length === 1 ? sesi.rencana.find((r) => r.id === form[0].id) : undefined;
  const bahan = kebutuhan((form ?? []).map((r) => ({ ...r, batch: desimal(r.batch) ?? 0 }))).filter((r) => r.mentah > 0);
  const pilihanTampil = produksi.filter((p) => p.nama.toLocaleLowerCase("id").includes(cari.trim().toLocaleLowerCase("id")));
  const tanggalField = <Isian id="tanggal-rencana" label="Tanggal Produksi">
    <PilihTanggal id="tanggal-rencana" nilai={hari} ubah={ubahTanggal} disabled={!!form?.some((r) => r.id)} />
  </Isian>;

  return <section className={form || detail ? formHalaman : "grid min-w-0 gap-4"}>
    <LencanaPrototipe />
    <KepalaDetail judul="Rencana Produksi" status={detail?.status ?? isianSatu?.status ?? (form ? "Draf" : undefined)}
      identitas={detail?.id ?? isianSatu?.id ?? (form ? nomorOtomatis : undefined)}
      kembali={form || detail ? <Kembali href="/central-kitchen/rencana-produksi/" judul="Rencana Produksi" aksi={kembali} /> : undefined} />
    {pesan && <Pesan>{pesan}</Pesan>}
    {galat && <Pesan jenis="galat">{galat}</Pesan>}
    {!form && detail ? <Card className={kartuIsian}>
      <h2 className="font-semibold">{cariProduk(detail.produk)?.nama}</h2>
      <dl className="grid gap-2 sm:grid-cols-3">
        <div><dt className="text-muted-foreground">Batch</dt><dd>{formatNumber(detail.batch)}</dd></div>
        <div><dt className="text-muted-foreground">PIC</dt><dd className="break-all">{detail.pic || "—"}</dd></div>
        <div><dt className="text-muted-foreground">Prioritas</dt><dd>{detail.prioritas}</dd></div>
      </dl>
      {detail.alasan && <p>Alasan Void: {detail.alasan}</p>}
      {terkunci(detail.id) && <p className="text-muted-foreground">Log Tersimpan · terkunci.</p>}
      {detail.status !== "Void" && !terkunci(detail.id) && <Button variant="outline" className="w-fit"
        onClick={() => { setDetailId(""); bukaForm([detail]); }}>Ubah</Button>}
    </Card> : !form ? <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full max-w-64">{tanggalField}</div>
        <Button className={tombolUtamaHP} onClick={() => {
          if (baris.some((r) => r.status !== "Void")) bukaForm(baris.filter((r) => r.status !== "Void"));
          else {
            if (hari < hariIni()) setTanggal(setelah(hariIni(), 1));
            bukaForm([]);
          }
        }}><Plus aria-hidden="true" />{baris.some((r) => r.status !== "Void") ? "Atur Rencana" : "Buat Dokumen"}</Button>
      </div>
      <TabelCK judul="Rencana berdasarkan tanggal" kolom={["Produk", "Batch", "PIC", "Prioritas", "Status"]}
        kolomAngka={["Batch"]} toolbar={null} aksi page={halaman} setPage={setHalaman}
        pesan="Belum ada rencana pada tanggal ini." rows={baris.map((r) => {
          const nama = cariProduk(r.produk)?.nama ?? "";
          return { id: r.id, sel: [nama, formatNumber(r.batch), <TeksSel key="pic">{r.pic || "—"}</TeksSel>, r.prioritas, <Status key="status" nilai={r.status} />],
            aksi: <AksiBaris nama={nama} jumlahMaks={2} tindakan={[
              { nama: "Lihat", ikon: Eye, jalankan: () => { setPesan(""); setGalat(""); setDetailId(r.id); } },
              ...(r.status === "Aktif" ? [{ nama: "Void", ikon: Ban, jalankan: () => { setVoidId(r.id); setAlasan(""); } }] : []),
              ...(r.status === "Draf" ? [{ nama: "Hapus", ikon: Trash2, jalankan: () => setHapusId(r.id) }] : []),
            ]} />,
          };
        })} />
    </> : <>
      <Card className={kartuIsian}>
        <h2 className="font-semibold">Informasi Rencana</h2>
        <div className="grid gap-3 md:grid-cols-2">{tanggalField}</div>
      </Card>
      <Card className={kartuIsian}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Produk Dipilih</h2>
          <Button variant="outline" onClick={() => { setCari(""); setPilih(form.map((r) => r.produk)); }}>
            <Plus aria-hidden="true" /> Atur Barang
          </Button>
        </div>
        {form.length ? <TabelProduksi nama="Produk Dipilih" angka={["Batch"]} kolom={["Produk", "Batch", "PIC", "Prioritas", "Aksi"]}
          baris={form.map((r) => {
            const p = cariProduk(r.produk)!;
            const kunci = terkunci(r.id);
            return { id: r.produk, nilai: [
              <div key="produk" className="w-24 truncate md:w-auto md:min-w-32 md:max-w-48" title={p.nama}>
                <p className="truncate">{p.nama}</p>
                <p className="truncate text-xs text-muted-foreground">{kunci ? "Log Tersimpan · terkunci" : r.id ?? ("Resep v" + p.versi)}</p>
              </div>,
              <div key="batch" className="ml-auto w-20"><Angka label={"Batch " + p.nama} nilai={r.batch} ubah={(batch) => ubah(r.produk, { batch })} disabled={kunci} /></div>,
              <div key="pic" className="relative w-40 md:w-44">
                <Input aria-label={"PIC " + p.nama} aria-describedby={"panjang-pic-" + p.id}
                  value={r.pic} maxLength={maksPic} disabled={kunci} placeholder="Nama PIC"
                  className={latarIsian + " pr-12"}
                  onChange={(e) => ubah(r.produk, { pic: e.target.value.slice(0, maksPic) })} />
                <span id={"panjang-pic-" + p.id}
                  className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-muted-foreground tabular-nums">
                  {r.pic.length}/{maksPic}
                </span>
              </div>,
              <div key="prioritas" className="w-28"><Pilih label={"Prioritas " + p.nama} nilai={r.prioritas} ubah={(prioritas) => ubah(r.produk, { prioritas })} pilihan={opsi(prioritas)} disabled={kunci} /></div>,
              r.id ? "—" : <Button key="lepas" variant="ghost" size="icon" aria-label={"Lepas " + p.nama} onClick={() => setForm(form.filter((x) => x.produk !== r.produk))}><Trash2 aria-hidden="true" /></Button>,
            ] };
          })} /> : <p className="text-sm text-muted-foreground">Belum ada produk yang dipilih.</p>}
      </Card>
      <Card className={kartuIsian}>
        <h2 className="flex items-center gap-2 font-semibold"><BookOpen aria-hidden="true" className="size-4" /> Kebutuhan Bahan</h2>
        {bahan.length ? <TabelProduksi nama="Kebutuhan Bahan" kolom={["Bahan", "Siapkan Mentah", "Perkiraan Bersih"]}
          angka={["Siapkan Mentah", "Perkiraan Bersih"]} baris={bahan.map((r) => ({ id: r.id, nilai: [
            r.nama, jumlahSatuan(r.mentah, r.satuan), jumlahSatuan(r.bersih, r.satuan),
          ] }))} /> : <p className="text-sm text-muted-foreground">Isi batch untuk melihat kebutuhan bahan.</p>}
      </Card>
      <div className="flex flex-wrap justify-end gap-2">
        <Button className={tombolUtamaHP} variant="outline" disabled={!!form.length && form.every((r) => terkunci(r.id))}
          onClick={() => simpan("Draf")}>Simpan Draf</Button>
        <Button className={tombolUtamaHP} disabled={!!form.length && form.every((r) => terkunci(r.id))}
          onClick={() => simpan("Aktif")}>Simpan Rencana</Button>
      </div>
    </>}
    <Dialog open={!!pilih} onOpenChange={(buka) => { if (!buka) setPilih(undefined); }}>
      <DialogContent>
        <DialogTitle>Atur Barang</DialogTitle>
        <DialogDescription>Pilih produk yang akan diproduksi.</DialogDescription>
        <Input aria-label="Cari produk" placeholder="Cari produk…" value={cari} onChange={(e) => setCari(e.target.value)} />
        <ul className="grid max-h-64 gap-1 overflow-y-auto">
          {pilihanTampil.map((p) => {
            const ada = form?.find((r) => r.produk === p.id);
            const sudahAda = baris.some((r) => r.produk === p.id && r.status !== "Void");
            return <li key={p.id}><label className="flex min-h-11 items-center gap-2 rounded-md border px-3">
              <input type="checkbox" checked={pilih?.includes(p.id) ?? false} disabled={sudahAda || !!ada?.id}
                onChange={(e) => setPilih((lama) => e.target.checked ? [...(lama ?? []), p.id] : lama?.filter((id) => id !== p.id))} />
              {p.nama}
            </label></li>;
          })}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => setPilih(undefined)}>Batal</Button>
          <Button onClick={() => {
            setForm((pilih ?? []).map((id) => form?.find((r) => r.produk === id) ??
              { produk: id, batch: "", pic: "", prioritas: "Normal" }));
            setPilih(undefined);
          }}>Terapkan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <AlertDialog open={!!hapusId} onOpenChange={(buka) => { if (!buka) setHapusId(""); }}>
      <AlertDialogContent>
        <AlertDialogTitle>Hapus Draf Rencana?</AlertDialogTitle>
        <AlertDialogDescription>Draf akan dihapus dari daftar.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction onClick={() => {
            simpanSesi((lama) => ({ ...lama, rencana: lama.rencana.filter((r) => r.id !== hapusId) }));
            setHapusId("");
            setPesan("Draf rencana dihapus.");
          }}>Ya, Hapus</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <AlertDialog open={!!voidId} onOpenChange={(buka) => { if (!buka) setVoidId(""); }}>
      <AlertDialogContent>
        <AlertDialogTitle>Void Rencana?</AlertDialogTitle>
        <AlertDialogDescription>Rencana batal dan tetap tercatat di daftar.</AlertDialogDescription>
        <Isian id="alasan-rencana" label="Alasan Void"><Input id="alasan-rencana" value={alasan} onChange={(e) => setAlasan(e.target.value)} /></Isian>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction disabled={!alasan.trim()} onClick={voidRencana}>Void Rencana</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}
