"use client";

import { useState, type ReactNode } from "react";
import { CircleCheck, Plus, TriangleAlert } from "lucide-react";
import { formatNumber, formatRupiah } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "../../gaya/b/_ui/dialog";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { KartuCatatan, kartuIsian } from "../_bersama/kartu-catatan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { tombolUtamaHP } from "../_bersama/tabel";
import { DuaKolom } from "../rencana-produksi/dua-kolom";
import { Angka, Isian, jumlahSatuan, Kembali, LencanaPrototipe, Pesan, PIC, Pilih, TabelProduksi } from "../rencana-produksi/tampilan";
import { hitungWaste, modalAktual, sisaCurah, susut } from "./aturan";
import { acuanPacking, bahan, cariProduk, produk, totalBahan, type Bahan, type JenisKemasan } from "./contoh";
import { desimal, hariIni, idBaru, statusLog, statusQC, stokKini, tanggalID, ukuranPacking, type Log, type Packing, type Rencana, type Sesi } from "./sesi";
import { LencanaLog } from "./lencana";
import style from "./form.module.css";

type IsianPacking = { tanggal: string; pic: string; baris: { id: JenisKemasan; jumlah: string; gagal: string }[]; dibuang: string; catatan: string; indeks: number };
const n = (v: string) => desimal(v) ?? 0;
const persen = (v: number) => formatNumber(Math.round(v * 10) / 10) + "%";
const uang = (v: number) => formatRupiah(Math.round(v));

function isianPacking(produkId: string, tanggal: string, indeks: number, lama?: Packing): IsianPacking {
  return {
    tanggal: lama?.tanggal ?? tanggal, pic: lama?.pic ?? "",
    dibuang: lama ? formatNumber(lama.dibuang) : "", catatan: lama?.catatan ?? "", indeks,
    baris: lama?.baris.map((r) => ({ id: r.id, jumlah: formatNumber(r.jumlah), gagal: formatNumber(r.gagal) }))
      ?? cariProduk(produkId).kemasan.map((r) => ({ id: r.id, jumlah: "", gagal: "" })),
  };
}

export function FormLog({ log, rencana, sesi, pencatat, kembali, simpan, pesan }: {
  log?: Log; rencana?: Rencana; sesi: Sesi; pencatat: string; kembali: () => void;
  simpan: (log: Log, pesan: string) => void; pesan: string;
}) {
  const [produkId, setProduk] = useState(log?.produk ?? rencana?.produk ?? "");
  const [tanggal, setTanggal] = useState(log?.masak.tanggal ?? rencana?.tanggal ?? hariIni());
  const [batch, setBatch] = useState(formatNumber(log?.masak.batch ?? rencana?.batch ?? 1));
  const [real, setReal] = useState(log ? formatNumber(log.masak.hasil) : "");
  const [pic, setPic] = useState(log?.masak.pic ?? rencana?.pic ?? "");
  const [catatan, setCatatan] = useState(log?.masak.catatan ?? "");
  const [timbang, setTimbang] = useState<Partial<Record<Bahan, string>>>({});
  const [formPacking, setFormPacking] = useState<IsianPacking>();
  const [kemasanDipilih, setKemasanDipilih] = useState<JenisKemasan[]>();
  const [dialog, setDialog] = useState<"masak" | "packing" | "selesai" | "void">();
  const [alasan, setAlasan] = useState("");
  const [catatanSelesai, setCatatanSelesai] = useState("");
  const [galat, setGalat] = useState("");
  const p = produk.find((r) => r.id === produkId);
  const status = statusLog(log);
  const baca = !!log?.selesai || !!log?.alasanVoid;
  const hasilMasak = log?.masak.hasil ?? n(real);
  const jBatch = log?.masak.batch ?? n(batch);
  const satuan = p?.satuan ?? "";
  const qty = (v: number) => jumlahSatuan(v, satuan);
  const satuanModal = p?.satuan === "g" || p?.satuan === "ml" ? 100 : 1;
  const labelModal = "Per " + (satuanModal === 100 ? "100 " : "") + satuan;
  const kebutuhan = p ? totalBahan([{ produk: p.id, batch: jBatch }]) : [];
  const biaya = kebutuhan.reduce((total, r) => total + r.harga * r.butuh, 0);
  const modal = modalAktual(biaya, p?.biaya ?? 0, hasilMasak, satuanModal);
  const saldo = stokKini(sesi);
  const kurang = kebutuhan.filter((r) => saldo[r.id] < r.butuh);
  const semuaPacking = log?.packing ?? [];
  const membuatPackingAwal = !!log && !baca && !!p?.kemasan.length && semuaPacking.length === 0 && formPacking === undefined;
  const pending = formPacking ?? (membuatPackingAwal ? isianPacking(log.produk, log.masak.tanggal, 0) : undefined);
  const tahapAktif = baca ? 2 : pending || semuaPacking.length > 0 ? 1 : 0;
  const dataPending: Packing | undefined = pending && {
    tanggal: pending.tanggal, pic: pending.pic.trim(), dibuang: n(pending.dibuang), catatan: pending.catatan.trim(),
    baris: pending.baris.map((r) => ({ id: r.id, jumlah: n(r.jumlah), gagal: n(r.gagal) }))
      .filter((r) => r.jumlah > 0 || r.gagal > 0),
  };
  const proyeksi = [...semuaPacking];
  if (pending && dataPending && p) proyeksi[pending.indeks] = dataPending;
  const angkaPacking = p ? proyeksi.map((r) => ukuranPacking(p.id, r)) : [];
  const sisa = sisaCurah(hasilMasak, angkaPacking.map((r) => r.terpakai));
  const gagal = angkaPacking.reduce((jumlah, r) => jumlah + r.gagal, 0);
  const wasteMasak = hitungWaste(p?.standar ?? 0, jBatch, hasilMasak, 0, p?.toleransi ?? 5);
  const waste = hitungWaste(p?.standar ?? 0, jBatch, hasilMasak, gagal, p?.toleransi ?? 5);
  const qc = log && statusQC({ ...log, packing: proyeksi });
  const setelah = (id: Bahan, butuh: number) => timbang[id] ?? (p?.resep.find((t) => t.bahan === id)?.susut ? "" : formatNumber(butuh));
  const statusToleransi = (melampaui: boolean) => <LencanaHasil peringatan={melampaui}>
    {melampaui ? "Di atas" : "Dalam"} toleransi {p?.toleransi ?? 5}%
  </LencanaHasil>;
  const kemasan = (id: JenisKemasan) => p?.kemasan.find((k) => k.id === id);
  const ubahPacking = (ubah: (isi: IsianPacking) => IsianPacking) => {
    if (pending) setFormPacking(ubah(pending));
    setGalat("");
  };

  function periksaMasak() {
    if (!p || !tanggal || !jBatch || !Number.isInteger(jBatch) || hasilMasak <= 0)
      return setGalat("Pilih produk dan tanggal, isi batch minimal 1 dan hasil real lebih dari 0.");
    if (kebutuhan.some((r) => p.resep.some((t) => t.bahan === r.id && t.susut) && setelah(r.id, r.butuh) &&
      (desimal(setelah(r.id, r.butuh)) ?? Infinity) > r.butuh))
      return setGalat("Takaran setelah ditimbang tidak boleh melebihi takaran sebelum ditimbang.");
    if (wasteMasak.diAtas && !catatan.trim()) return setGalat("Isi Catatan bila waste di atas toleransi.");
    setGalat(""); setDialog("masak");
  }
  function periksaPacking() {
    if (!pending || !log || !p || !dataPending) return;
    if (!pending.tanggal || pending.tanggal < log.masak.tanggal) return setGalat("Tanggal packing tidak boleh sebelum tanggal masak.");
    if (pending.baris.some((r) => !Number.isInteger(n(r.jumlah)) || !Number.isInteger(n(r.gagal)) || n(r.gagal) > n(r.jumlah)))
      return setGalat("Jumlah packing harus bulat. Tidak lolos QC tidak boleh melebihi jumlah dipacking.");
    const ukuran = ukuranPacking(p.id, dataPending);
    if (ukuran.terpakai <= 0) return setGalat("Isi jumlah dipacking atau curah dibuang.");
    if (sisa < 0) {
      const tersedia = sisa + ukuran.terpakai;
      const [jenis] = dataPending.baris;
      const batas = dataPending.baris.length === 1
        ? " Paling banyak " + Math.max(0, Math.floor((tersedia - dataPending.dibuang) / kemasan(jenis.id)!.isi)) +
          " kemasan " + acuanPacking[jenis.id].nama + "."
        : "";
      return setGalat("Melebihi sisa curah Log ini. Tersedia " + qty(tersedia) + ", dibutuhkan " + qty(ukuran.terpakai) + "." + batas);
    }
    if ((ukuran.gagal > 0 || waste.diAtas) && !pending.catatan.trim()) return setGalat("Isi Catatan QC bila ada yang tidak lolos atau waste di atas toleransi.");
    setGalat(""); setDialog("packing");
  }
  function konfirmasi() {
    if (dialog === "masak" && p) {
      const masak = { tanggal, batch: jBatch, hasil: hasilMasak, pic: pic.trim(), catatan: catatan.trim(),
        timbang: Object.fromEntries(kebutuhan.flatMap((r) => timbang[r.id] ? [[r.id, n(timbang[r.id]!)]] : [])) };
      const nomorRencana = rencana?.nomorLog;
      const id = nomorRencana && tanggal === rencana?.tanggal && !sesi.logs.some((l) => l.id === nomorRencana)
        ? nomorRencana : idBaru("LP", tanggal);
      simpan({ id, rencanaId: rencana?.id, produk: p.id, pencatat, masak, packing: [] },
        id + " tersimpan sebagai Dimasak." + (kurang.length ? " " + kurang.map((r) => r.nama + " minus " + jumlahSatuan(r.butuh - saldo[r.id], r.satuan)).join(" · ") : ""));
    }
    if (log && dialog === "packing" && pending && dataPending) {
      const qcGagal = ukuranPacking(log.produk, dataPending).gagal;
      simpan({ ...log, packing: proyeksi }, "Packing ke-" + (pending.indeks + 1) + " tersimpan." +
        (qcGagal ? " Stok Terbuang Gagal QC · " + qty(qcGagal) + " · " + tanggalID(dataPending.tanggal) + "." : ""));
      setFormPacking(undefined);
    }
    if (log && dialog === "selesai")
      simpan({ ...log, selesai: true, catatanSelesai: catatanSelesai.trim() }, "Log Produksi selesai.");
    if (log && dialog === "void")
      simpan({ ...log, alasanVoid: alasan.trim() }, "Log Produksi di-Void.");
    setDialog(undefined);
  }

  const cardMasak = <Card className={kartuIsian}>
    <div className="flex flex-wrap justify-between gap-2">
      <h2 className="font-semibold">Hasil Masak</h2>
      {log && <p className="text-sm text-muted-foreground">{tanggalID(log.masak.tanggal)} · tersimpan</p>}
    </div>
    {log ? <dl className="grid gap-3 sm:grid-cols-3">
      <div><dt className="text-muted-foreground">Batch</dt><dd className="font-semibold">{log.masak.batch}</dd></div>
      <div><dt className="text-muted-foreground">Hasil real</dt><dd className="font-semibold">{qty(log.masak.hasil)}</dd></div>
      <div className="min-w-0"><dt className="text-muted-foreground">PIC</dt><dd className="break-words font-semibold">{log.masak.pic || "—"}</dd></div>
    </dl> : <div className="grid gap-3 sm:grid-cols-2">
      {!rencana && <Isian id="produk-masak" label="Produk"><Pilih id="produk-masak" label="Produk" nilai={produkId}
        pilihan={produk.map((x) => ({ label: x.nama, value: x.id }))} ubah={(v) => { setProduk(v); setTimbang({}); }} /></Isian>}
      <Isian id="tanggal-masak" label="Tanggal Masak"><PilihTanggal id="tanggal-masak" nilai={tanggal} ubah={setTanggal} /></Isian>
      <Isian id="batch-masak" label="Batch"><Angka id="batch-masak" label="Batch" nilai={batch} ubah={setBatch} /></Isian>
      <Isian id="real-masak" label={"Hasil Real" + (satuan ? " (" + satuan + ")" : "")}>
        <Angka id="real-masak" label="Hasil Real" nilai={real} ubah={setReal} />
      </Isian>
      <Isian id="pic-masak" label="PIC"><PIC id="pic-masak" nilai={pic} ubah={setPic} /></Isian>
    </div>}
  </Card>;

  return <div className={style.log}>
    <DuaKolom kepala={<>
      <LencanaPrototipe />
      <Kembali href="/central-kitchen/log-produksi/" judul="Log Produksi" aksi={kembali} />
      <div className={style.kepala}>
        <KepalaDetail judul="Log Produksi" identitas={(log?.id ?? rencana?.nomorLog ?? nomorOtomatis) + (p ? " · " + p.nama : "")} />
        <LencanaLog status={status} />
      </div>
      <ol aria-label="Tahap Log Produksi" className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {(["Dimasak", "Dipacking", "Selesai"] as const).map((tahap, i) => (
          <li key={tahap} aria-current={i === tahapAktif ? "step" : undefined} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true" className="text-xs text-muted-foreground">›</span>}
            <LencanaLog status={tahap} pudar={i > tahapAktif} />
          </li>
        ))}
      </ol>
      {pesan && <Pesan>{pesan}</Pesan>}
      {galat && <Pesan jenis="galat">{galat}</Pesan>}
    </>} isi={<>
      {!log && p && <Card className={kartuIsian}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Kebutuhan Bahan</h2>
          <p className="text-xs text-muted-foreground">{jBatch} batch · Resep versi {p.versi}</p>
        </div>
        <TabelProduksi nama="Kebutuhan Bahan" kolom={["Bahan", "Stok tersedia", "Takaran sebelum ditimbang", "Takaran setelah ditimbang", "Susut"]}
          angka={["Stok tersedia", "Takaran sebelum ditimbang", "Takaran setelah ditimbang", "Susut"]} baris={kebutuhan.map((r) => {
            const menyusut = p.resep.some((t) => t.bahan === r.id && t.susut);
            const berat = desimal(setelah(r.id, r.butuh));
            return { id: r.id, nilai: [
              <div key="nama" className="w-28 truncate sm:w-48" title={r.nama}>{r.nama}{menyusut && <p className="text-xs text-muted-foreground">menyusut</p>}</div>,
              jumlahSatuan(saldo[r.id], r.satuan), jumlahSatuan(r.butuh, r.satuan),
              menyusut ? <div key="timbang" className="ml-auto w-28">
                <Angka label={"Takaran setelah ditimbang " + r.nama} nilai={setelah(r.id, r.butuh)}
                  ubah={(v) => setTimbang({ ...timbang, [r.id]: v })} />
              </div> : jumlahSatuan(r.butuh, r.satuan),
              menyusut && berat !== undefined && r.butuh > 0 ? persen(susut(r.butuh, berat)!) : "—",
            ] };
          })} />
        {kurang.length > 0 && <Pesan jenis="peringatan">{kurang.map((r) => r.nama + " akan minus " + jumlahSatuan(r.butuh - saldo[r.id], r.satuan)).join(" · ")}. Log tetap bisa disimpan.</Pesan>}
      </Card>}
      {!baca && cardMasak}
      {!log && <KartuCatatan value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Tulis catatan bila perlu" />}
      {log && !baca && semuaPacking.map((pack, indeks) => pending?.indeks !== indeks && <Card className={kartuIsian} key={indeks}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Packing ke-{indeks + 1}</h2>
          <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">{tanggalID(pack.tanggal)} · tersimpan</span>
            <Button variant="outline" size="sm" aria-label={"Ubah packing ke-" + (indeks + 1)}
              onClick={() => { setFormPacking(isianPacking(log.produk, pack.tanggal, indeks, pack)); setGalat(""); }}>Ubah</Button></div>
        </div>
        <TabelProduksi nama={"Packing ke-" + (indeks + 1)} kolom={["Acuan Packing", "Dipacking", "Tidak lolos QC", "Masuk stok"]}
          angka={["Dipacking", "Tidak lolos QC", "Masuk stok"]} baris={pack.baris.map((r) => ({
            id: r.id, nilai: [<div key="kemasan" className="w-28 truncate sm:w-48">{acuanPacking[r.id].nama}
              <p className="text-xs text-muted-foreground">isi {qty(kemasan(r.id)!.isi * r.jumlah)}</p></div>,
            r.jumlah, r.gagal, r.jumlah - r.gagal],
          }))} />
        {pack.dibuang > 0 && <p>Curah dibuang {qty(pack.dibuang)}</p>}
        {pack.catatan && <p className="break-words text-sm text-muted-foreground">{pack.catatan}</p>}
      </Card>)}
      {pending && p && <Card className={kartuIsian}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Packing ke-{pending.indeks + 1}</h2>
          <Button variant="outline" onClick={() => setKemasanDipilih(pending.baris.map((r) => r.id))}><Plus aria-hidden="true" className="size-4" /> Atur Kemasan</Button></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Isian id="tanggal-packing" label="Tanggal Packing"><PilihTanggal id="tanggal-packing" nilai={pending.tanggal} ubah={(tanggal) => ubahPacking((v) => ({ ...v, tanggal }))} /></Isian>
          <Isian id="pic-packing" label="PIC"><PIC id="pic-packing" nilai={pending.pic} ubah={(pic) => ubahPacking((v) => ({ ...v, pic }))} /></Isian>
        </div>
        <TabelProduksi nama={"Packing ke-" + (pending.indeks + 1)} kolom={["Acuan Packing", "Dipacking", "Tidak lolos QC", "Masuk stok"]}
          angka={["Dipacking", "Tidak lolos QC", "Masuk stok"]} baris={[
            ...pending.baris.map((r) => {
              const nama = acuanPacking[r.id].nama;
              const ubah = (k: "jumlah" | "gagal", v: string) => ubahPacking((awal) => ({ ...awal,
                baris: awal.baris.map((b) => b.id === r.id ? { ...b, [k]: v } : b),
              }));
              return { id: r.id, nilai: [
                <div key="nama" className="w-28 truncate sm:w-48" title={nama}>{nama}<p className="text-xs text-muted-foreground">isi {qty(kemasan(r.id)!.isi * (n(r.jumlah) || 1))}</p></div>,
                <div key="jumlah" className="ml-auto w-20"><Angka label={"Dipacking " + nama} nilai={r.jumlah} ubah={(v) => ubah("jumlah", v)} /></div>,
                <div key="gagal" className="ml-auto w-20"><Angka label={"Tidak lolos QC " + nama} nilai={r.gagal} ubah={(v) => ubah("gagal", v)} /></div>,
                formatNumber(Math.max(0, n(r.jumlah) - n(r.gagal))),
              ] };
            }),
            { id: "curah", nilai: [
              <div key="curah">Curah dibuang<p className="text-xs text-muted-foreground">gagal QC sebelum dikemas</p></div>, "—",
              <div key="buang" className="ml-auto w-20"><Angka label="Curah dibuang" nilai={pending.dibuang} ubah={(dibuang) => ubahPacking((v) => ({ ...v, dibuang }))} /></div>, "—",
            ] },
          ]} />
      </Card>}
      {pending && <KartuCatatan judul="Catatan QC" placeholder="Wajib bila ada yang tidak lolos"
        value={pending.catatan} onChange={(e) => ubahPacking((v) => ({ ...v, catatan: e.target.value }))} />}
      {log && baca && <>
        <Card className={kartuIsian}><h2 className="font-semibold">Ringkasan Tahap</h2>
          <TabelProduksi nama="Ringkasan Tahap" kolom={["Tahap", "Tanggal", "Isi", "Masuk stok"]} angka={["Masuk stok"]}
            baris={[{ id: "masak", nilai: ["Masak · " + jBatch + " batch", tanggalID(log.masak.tanggal), p?.nama + " curah", qty(hasilMasak)] },
              ...log.packing.map((v, i) => ({ id: String(i), nilai: [
                "Packing ke-" + (i + 1), tanggalID(v.tanggal), v.baris.map((x) => acuanPacking[x.id].nama).join(" · ") || "Curah dibuang",
                v.baris.map((x) => formatNumber(x.jumlah - x.gagal)).join(" · ") || "—",
              ] }))]} />
          <p>Sisa curah {qty(sisa)} tetap di stok curah.</p>
        </Card>
        <Card className={kartuIsian}><h2 className="font-semibold">Susut Bahan</h2>
          <TabelProduksi nama="Susut Bahan" kolom={["Bahan", "Sebelum ditimbang", "Setelah ditimbang", "Susut"]}
            angka={["Sebelum ditimbang", "Setelah ditimbang", "Susut"]}
            baris={kebutuhan.filter((r) => p?.resep.some((t) => t.bahan === r.id && t.susut)).map((r) => {
              const berat = log.masak.timbang[r.id];
              return { id: r.id, nilai: [r.nama, jumlahSatuan(r.butuh, r.satuan),
                berat === undefined ? "—" : jumlahSatuan(berat, r.satuan),
                berat === undefined ? "—" : persen(susut(r.butuh, berat)!),
              ] };
            })} />
        </Card>
        <Card className={kartuIsian}><h2 className="font-semibold">Modal Aktual</h2>
          <TabelProduksi nama="Modal Aktual" kolom={["Isi", "Modal"]} angka={["Modal"]}
            baris={[{ id: "curah", nilai: [labelModal + " curah", modal === undefined ? "—" : uang(modal)] },
              ...(p?.kemasan ?? []).map((k) => ({ id: k.id, nilai: [acuanPacking[k.id].nama, modal === undefined ? "—" :
                uang(modal * k.isi / satuanModal + acuanPacking[k.id].bahan.reduce((total, b) => total + bahan[b].harga, 0)),
              ] }))]} />
          {log.catatanSelesai && <p>{log.catatanSelesai}</p>}
          {log.alasanVoid && <Pesan jenis="peringatan">Alasan Void: {log.alasanVoid}</Pesan>}
        </Card>
      </>}
    </>} ringkasan={!log ? <Ringkas judul="Hasil vs Standar" baris={[
      ["Hasil standar", p ? qty(wasteMasak.standar) : "—"], ["Hasil real", real ? qty(hasilMasak) : "—"],
      ["Kurang", real ? qty(wasteMasak.kurang) + " · " + persen(wasteMasak.persen) : "—"],
      ["Modal " + labelModal.toLowerCase(), modal === undefined ? "—" : uang(modal)],
    ]} tambahan={real && statusToleransi(wasteMasak.diAtas)} /> : baca ? <Ringkas judul="Waste" baris={[
      ["Kurang dari standar", qty(waste.kurang)], ["Gagal QC", qty(gagal)], ["Total waste", qty(waste.total) + " · " + persen(waste.persen)],
    ]} tambahan={statusToleransi(waste.diAtas)} /> : <Ringkas judul="Curah dari Log Ini" baris={[
      ["Hasil masak", qty(hasilMasak)], ...angkaPacking.map((v, i) => ["Packing ke-" + (i + 1), "−" + qty(v.terpakai)] as const),
      ["Sisa curah", qty(sisa)],
    ]} tambahan={sisa < 0 ? <Pesan jenis="galat">Kurangi packing supaya sisa tidak minus.</Pesan> : <>
      {qc && qc !== "—" && <LencanaHasil peringatan={qc !== "Lolos"}>QC {qc.toLowerCase()}</LencanaHasil>}
      {pending && dataPending && p && ukuranPacking(p.id, dataPending).gagal > 0
        ? <p className="text-xs">Gagal QC {qty(ukuranPacking(p.id, dataPending).gagal)} masuk Stok Terbuang {tanggalID(dataPending.tanggal)}.</p>
        : <p className="text-xs text-muted-foreground">Sisa curah bisa dipacking lagi atau tetap menjadi stok curah.</p>}
    </>} />} angka={!log ? { label: "Hasil real", nilai: real ? qty(hasilMasak) : "—" }
      : baca ? { label: "Total waste", nilai: qty(waste.total) } : { label: "Sisa curah", nilai: qty(sisa) }}
      tindakan={!log ? <>
        <Button variant="outline" className={tombolUtamaHP} onClick={kembali}>Batal</Button>
        <Button className={tombolUtamaHP} onClick={periksaMasak}>Simpan hasil masak</Button>
      </> : baca ? <>
        {!log.alasanVoid && <Button variant="outline" className={tombolUtamaHP + " border-destructive/35 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))] hover:bg-destructive/10"} onClick={() => { setAlasan(""); setDialog("void"); }}>Void</Button>}
        <Button className={tombolUtamaHP} onClick={() => window.print()}>Cetak</Button>
      </> : pending ? <>
        <Button variant="outline" className={tombolUtamaHP} onClick={() => {
          if (membuatPackingAwal || !semuaPacking.length) kembali();
          else { setFormPacking(undefined); setGalat(""); }
        }}>Batal</Button>
        <Button className={tombolUtamaHP} onClick={periksaPacking}>Simpan packing</Button>
      </> : <>
        <Button variant="outline" className={tombolUtamaHP} disabled={!p?.kemasan.length || sisa <= 0}
          onClick={() => { setGalat(""); setFormPacking(isianPacking(log.produk, hariIni(), semuaPacking.length)); }}>Tambah packing</Button>
        <Button className={tombolUtamaHP} onClick={() => setDialog("selesai")}>Selesaikan Log</Button>
      </>} />
    <Dialog open={!!kemasanDipilih} onOpenChange={(open) => { if (!open) setKemasanDipilih(undefined); }}>
      <DialogContent>
        <DialogTitle>Atur Kemasan</DialogTitle><DialogDescription>Pilih dari Acuan Packing produk ini.</DialogDescription>
        {p?.kemasan.map((k) => <label key={k.id} className="flex min-h-11 items-center gap-2 rounded-md border px-3">
          <input type="checkbox" checked={kemasanDipilih?.includes(k.id) ?? false} onChange={(e) =>
            setKemasanDipilih(e.target.checked ? [...(kemasanDipilih ?? []), k.id] : kemasanDipilih?.filter((id) => id !== k.id))} />
          {acuanPacking[k.id].nama}
        </label>)}
        <DialogFooter><Button variant="outline" onClick={() => setKemasanDipilih(undefined)}>Batal</Button><Button onClick={() => {
          ubahPacking((awal) => ({ ...awal, baris: (kemasanDipilih ?? []).map((id) => awal.baris.find((r) => r.id === id) ?? { id, jumlah: "", gagal: "" }) }));
          setKemasanDipilih(undefined);
        }}>Terapkan</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <AlertDialog open={!!dialog} onOpenChange={(open) => { if (!open) setDialog(undefined); }}>
      <AlertDialogContent>
        <AlertDialogTitle>{dialog === "selesai" ? "Selesaikan Log " + log?.id + "?" :
          dialog === "void" ? "Void Log Produksi?" : dialog === "packing" ? "Simpan packing?" : "Simpan hasil masak?"}</AlertDialogTitle>
        <AlertDialogDescription>{dialog === "selesai" ? "Sisa curah " + qty(sisa) + " tetap di stok curah. Setelah selesai, packing tidak bisa ditambah lagi." :
          dialog === "void" ? "Log tetap terlihat dengan status Void." : dialog === "packing" ?
            "Jumlah dipacking dan hasil QC akan dicatat." : "Bahan masak berkurang dan hasil masuk ke stok curah."}</AlertDialogDescription>
        {dialog === "void" && <Isian id="alasan-void-log" label="Alasan Void"><Textarea id="alasan-void-log" value={alasan} onChange={(e) => setAlasan(e.target.value)} /></Isian>}
        {dialog === "selesai" && waste.diAtas && !log?.masak.catatan && !log?.packing.some((v) => v.catatan) &&
          <Isian id="catatan-selesai" label="Catatan Waste"><Textarea id="catatan-selesai" value={catatanSelesai} onChange={(e) => setCatatanSelesai(e.target.value)} /></Isian>}
        <AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction disabled={dialog === "void" && !alasan.trim() ||
            dialog === "selesai" && waste.diAtas && !log?.masak.catatan && !log?.packing.some((v) => v.catatan) && !catatanSelesai.trim()}
            onClick={konfirmasi}>{dialog === "selesai" ? "Selesaikan" : dialog === "void" ? "Void Log" : "Ya, Simpan"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

function Ringkas({ judul, baris, tambahan }: {
  judul: string; baris: readonly (readonly [string, string])[]; tambahan?: ReactNode;
}) {
  return <Card className={kartuIsian}>
    <h2 className="font-semibold">{judul}</h2>
    <dl className="grid grid-cols-[1fr_auto] gap-2 text-sm">
      {baris.map(([label, nilai], i) => <Pasangan key={label} label={label} nilai={nilai} total={i === baris.length - 1} />)}
    </dl>
    {tambahan}
  </Card>;
}

function Pasangan({ label, nilai, total }: { label: string; nilai: string; total: boolean }) {
  return <><dt className={total ? "border-t pt-2 font-semibold" : "text-muted-foreground"}>{label}</dt>
    <dd className={"text-right tabular-nums " + (total ? "border-t pt-2 font-semibold" : "")}>{nilai}</dd></>;
}


function LencanaHasil({ peringatan, children }: { peringatan: boolean; children: ReactNode }) {
  const Ikon = peringatan ? TriangleAlert : CircleCheck;
  const warna = peringatan ? "bg-warning text-warning-foreground" : "bg-success text-success-foreground";
  return <span className={"inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium " + warna}>
    <Ikon aria-hidden="true" className="size-3 shrink-0" />{children}
  </span>;
}
