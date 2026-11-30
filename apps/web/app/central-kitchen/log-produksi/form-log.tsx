"use client";

import { DialogVoid } from "../_bersama/dialog-konfirmasi";

import { useState, type ReactNode } from "react";
import { CircleCheck, Plus, TriangleAlert } from "lucide-react";
import {
  formatNumber, formatRupiah, hitungWaste, kebutuhanMasakLog, modalAktualLog, modalKemasanLog, sisaBelumDikemas,
  skalaModalLog, susut, totalGagalPacking, validasiMasakLog, validasiPackingLog, validasiSelesaiLog,
} from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { KartuCatatan, kartuIsian, latarIsian } from "../_bersama/kartu-catatan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { tombolUtamaHP } from "../_bersama/tabel";
import { AturPilihan } from "../rencana-produksi/atur-pilihan";
import { DuaKolom } from "../_bersama/dua-kolom";
import { KartuRingkasan } from "../rencana-produksi/kartu-ringkasan";
import { Angka, Isian, jumlahSatuan, Kembali, LencanaPrototipe, PIC, Pilih, TabelProduksi, UmpanProduksi } from "../rencana-produksi/tampilan";
import { bahanPackingLog, kebutuhanLog, packingLog, resepLog } from "./input-log";
import { acuanPacking, bahan, cariProduk, produk, type Bahan, type JenisKemasan } from "./contoh";
import { desimal, hariIni, idBaru, minusPacking, proyeksiLog, statusLog, statusQC, stokKini, tanggalID, ukuranPacking, type Log, type Packing, type Rencana, type Sesi } from "./sesi";
import { DetailQC, TautanQC } from "./detail-qc";
import { LencanaLog } from "./lencana";
import { CetakLog, type BagianLog } from "./cetak-log";
import { PilihFotoQC, PratinjauFotoQC } from "./foto-qc";
import style from "./form.module.css";

type IsianPacking = { tanggal: string; pic: string; baris: { id: JenisKemasan; jumlah: string; gagal: string }[]; dibuang: string; catatan: string; fotoQC: string[]; indeks: number };
const n = (v: string) => desimal(v) ?? 0;
type NilaiHitung = ReturnType<typeof sisaBelumDikemas>;
const jumlah = (nilai: NilaiHitung) => Number(nilai.decimal(3));
const persenHitung = (nilai: NilaiHitung | null) => nilai === null ? "—" : formatNumber(Number(nilai.decimal(1))) + "%";
const labelLebih = "Lebih dari standar";
const labelTerbuang = "Terbuang karena gagal QC";
const keteranganSubProduk = "Jenis produk ini adalah Sub Produk. Hasil masak langsung masuk stok.";
const uang = (v: NilaiHitung) => formatRupiah(Number(v.decimal(0)));

function isianPacking(produkId: string, tanggal: string, indeks: number, lama?: Packing, rencana?: Rencana["packing"]): IsianPacking {
  return {
    tanggal: lama?.tanggal ?? tanggal, pic: lama?.pic ?? "",
    dibuang: lama ? formatNumber(lama.dibuang) : "", catatan: lama?.catatan ?? "", fotoQC: lama?.fotoQC ?? [], indeks,
    baris: lama?.baris.map((r) => ({ id: r.id, jumlah: formatNumber(r.jumlah), gagal: formatNumber(r.gagal) }))
      ?? cariProduk(produkId).kemasan.map((r) => ({ id: r.id, jumlah: rencana?.[r.id] ? formatNumber(rencana[r.id]!) : "", gagal: "" })),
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
  const [sebelum, setSebelum] = useState<Partial<Record<Bahan, string>>>({});
  const [hasilSampingan, setHasilSampingan] = useState("");
  const [rincianQC, setRincianQC] = useState<number>();
  const [peringatanPacking, setPeringatanPacking] = useState("");
  const [timbang, setTimbang] = useState<Partial<Record<Bahan, string>>>({});
  const [koreksiMasak, setKoreksiMasak] = useState(false);
  const [formPacking, setFormPacking] = useState<IsianPacking>();
  const [fotoDiproses, setFotoDiproses] = useState(false);
  const [kemasanDipilih, setKemasanDipilih] = useState<JenisKemasan[]>();
  const [dialog, setDialog] = useState<"masak" | "packing" | "selesai" | "void">();
  const [alasan, setAlasan] = useState("");
  const [catatanSelesai, setCatatanSelesai] = useState("");
  const [galat, setGalat] = useState("");
  const p = produk.find((r) => r.id === produkId);
  const status = statusLog(log);
  const baca = !!log?.selesai || !!log?.alasanVoid;
  const subProduk = p?.jenis === "Sub Produk";
  const isiMasak = !log || koreksiMasak;
  const hasilMasak = isiMasak ? n(real) : log.masak.hasil;
  const jBatch = isiMasak ? n(batch) : log.masak.batch;
  const satuan = p?.satuan ?? "";
  const qty = (v: number) => jumlahSatuan(v, satuan);
  const satuanModal = p?.satuan === "g" || p?.satuan === "ml" ? 100 : 1;
  const labelModal = "Per " + (satuanModal === 100 ? "100 " : "") + satuan;
  const beratSebelum = isiMasak ? Object.fromEntries(Object.entries(sebelum).map(([id, v]) => [id, desimal(v)]))
    : log.masak.sebelum;
  const kebutuhanStandar = p ? kebutuhanLog(p, jBatch) : [];
  const kebutuhan = p ? kebutuhanLog(p, jBatch, beratSebelum) : [];
  const resep = p && resepLog(p, { sebelum: beratSebelum, timbang: {} });
  const sampingan = p?.sampingan ? bahan[p.sampingan] : undefined;
  const modalDasar = resep ? modalAktualLog(resep.bahan, jBatch, resep.biayaTambahan, hasilMasak).perDasar : null;
  const modal = modalDasar === null ? null : skalaModalLog(modalDasar, satuanModal);
  const saldo = stokKini(sesi, koreksiMasak ? log?.id : undefined);
  const kurang = kebutuhan.filter((r) => saldo[r.id] < r.butuh);
  const semuaPacking = log?.packing ?? [];
  const membuatPackingAwal = status === "Dimasak" && !!log && !subProduk && formPacking === undefined;
  const pending = isiMasak ? undefined : formPacking ?? (membuatPackingAwal ? isianPacking(log.produk, log.masak.tanggal, 0, undefined, sesi.rencana.find((r) => r.id === log.rencanaId)?.packing) : undefined);
  const tahapAktif = baca ? 2 : pending || semuaPacking.length > 0 ? 1 : 0;
  const dataPending: Packing | undefined = pending && {
    tanggal: pending.tanggal, pic: pending.pic.trim(), dibuang: n(pending.dibuang), catatan: pending.catatan.trim(), fotoQC: pending.fotoQC,
    baris: pending.baris.map((r) => ({ id: r.id, jumlah: n(r.jumlah), gagal: n(r.gagal) }))
      .filter((r) => r.jumlah > 0 || r.gagal > 0),
  };
  const proyeksi = [...semuaPacking];
  if (pending && dataPending && (semuaPacking[pending.indeks] || dataPending.baris.length || dataPending.dibuang > 0)) {
    proyeksi[pending.indeks] = dataPending;
  }
  const angkaPacking = p ? proyeksi.map((r) => ukuranPacking(p.id, r)) : [];
  const sisaTepat = sisaBelumDikemas(hasilMasak, angkaPacking.map((r) => r.terpakai));
  const sisa = jumlah(sisaTepat);
  const gagalTepat = totalGagalPacking(angkaPacking);
  const gagal = jumlah(gagalTepat);
  const wasteMasak = hitungWaste(p?.standar ?? 0, jBatch, hasilMasak, 0, p?.toleransi ?? 5);
  const waste = hitungWaste(p?.standar ?? 0, jBatch, hasilMasak, gagalTepat, p?.toleransi ?? 5);
  const qc = log && statusQC({ ...log, packing: proyeksi });
  const setelah = (id: Bahan, butuh: number) => timbang[id] ?? (p?.resep.find((t) => t.bahan === id)?.susut ? "" : formatNumber(butuh));
  const statusToleransi = (melampaui: boolean) => <LencanaHasil peringatan={melampaui}>
    {melampaui ? "Di atas" : "Dalam"} toleransi {p?.toleransi ?? 5}%
  </LencanaHasil>;
  const kemasan = (id: JenisKemasan) => p?.kemasan.find((k) => k.id === id);
  const rincianIsi = (id: JenisKemasan, jumlah: number) => {
    const isi = kemasan(id)!.isi;
    return "isi " + qty(isi) + " · total " + qty(Number(kebutuhanMasakLog(isi, jumlah).decimal(3)));
  };
  const ubahPacking = (ubah: (isi: IsianPacking) => IsianPacking) => {
    if (pending) setFormPacking((awal) => ubah(awal ?? pending));
    setGalat("");
  };

  function mulaiKoreksi(masak: Log["masak"]) {
    setTanggal(masak.tanggal);
    setBatch(formatNumber(masak.batch));
    setReal(formatNumber(masak.hasil));
    setPic(masak.pic);
    setCatatan(masak.catatan);
    setSebelum(Object.fromEntries(Object.entries(masak.sebelum ?? {}).map(([id, v]) => [id, formatNumber(v)])));
    setHasilSampingan(masak.sampingan?.[0] ? formatNumber(masak.sampingan[0].jumlah) : "");
    setTimbang(Object.fromEntries(Object.entries(masak.timbang).map(([id, nilai]) => [id, formatNumber(nilai)])));
    setGalat("");
    setKoreksiMasak(true);
  }

  function periksaMasak() {
    if (!p || !resep || !tanggal || !Number.isInteger(jBatch) || jBatch < 1 || desimal(real) === undefined)
      return setGalat("Pilih produk dan tanggal, isi batch minimal 1 dan hasil real.");
    const timbangMasak = Object.fromEntries(kebutuhan.flatMap((r) =>
      timbang[r.id] ? [[r.id, desimal(timbang[r.id]!) ?? r.butuh + 1]] : []));
    if (Object.values(sebelum).some((v) => v !== "" && desimal(v) === undefined))
      return setGalat("Isi Berat sebelum diproses dengan angka yang valid.");
    if (hasilSampingan && desimal(hasilSampingan) === undefined)
      return setGalat("Isi hasil sampingan dengan angka yang valid.");
    if (log && (sisa < 0 || log.packing.some((pack) => pack.tanggal < tanggal)))
      return setGalat("Hasil dan tanggal masak harus sesuai dengan packing yang sudah tersimpan.");
    const masalah = validasiMasakLog(resepLog(p, { timbang: timbangMasak, sebelum: beratSebelum }), { tanggal, batch: jBatch, hasil: hasilMasak, catatan });
    if (masalah) return setGalat(masalah);
    setGalat(""); setDialog("masak");
  }
  function periksaPacking() {
    if (fotoDiproses || !pending || !log || !p || !dataPending) return;
    if (pending.dibuang && desimal(pending.dibuang) === undefined) return setGalat("Isi jumlah terbuang karena gagal QC dengan angka yang valid.");
    const packing = { ...packingLog(p.id, dataPending, String(pending.indeks)), diisiTerbuang: pending.dibuang !== "" };
    const masalah = validasiPackingLog(p.jenis, log.masak.tanggal, packing, sisaTepat, waste.diAtas);
    if (masalah === "Melebihi sisa belum dikemas Log ini.") {
      const terpakai = ukuranPacking(p.id, dataPending).terpakai;
      const tersedia = sisaTepat.plus(terpakai);
      const [jenis] = dataPending.baris;
      const batas = dataPending.baris.length === 1
        ? " Paling banyak " + Math.max(0, Math.floor((jumlah(tersedia) - dataPending.dibuang) / kemasan(jenis.id)!.isi)) +
          " kemasan " + acuanPacking[jenis.id].nama + "."
        : "";
      return setGalat(masalah + " Tersedia " + qty(jumlah(tersedia)) + ", dibutuhkan " + qty(jumlah(terpakai)) + "." + batas);
    }
    if (masalah) return setGalat(masalah);
    const peringatan = minusPacking(sesi, log, dataPending, pending.indeks);
    setPeringatanPacking(peringatan.length ? peringatan.map((b) =>
      b.nama + " akan minus " + jumlahSatuan(-b.saldo, b.satuan)).join(" · ") + ". Packing tetap bisa disimpan." : "");
    setGalat(""); setDialog("packing");
  }
  function konfirmasi() {
    if (dialog === "masak" && p) {
      const masak: Log["masak"] = { tanggal, batch: jBatch, hasil: hasilMasak, pic: pic.trim(), catatan: catatan.trim(),
        sebelum: beratSebelum, sampingan: p.sampingan && n(hasilSampingan) > 0 ? [{ barang: p.sampingan, jumlah: n(hasilSampingan) }] : [],
        timbang: Object.fromEntries(kebutuhan.flatMap((r) => timbang[r.id] ? [[r.id, n(timbang[r.id]!)]] : [])) };
      if (log && koreksiMasak) {
        simpan({ ...log, masak }, "Koreksi hasil masak tersimpan.");
        setKoreksiMasak(false);
        setDialog(undefined);
        return;
      }
      const nomorRencana = rencana?.nomorLog;
      const id = nomorRencana && tanggal === rencana?.tanggal && !sesi.logs.some((l) => l.id === nomorRencana)
        ? nomorRencana : idBaru("LP", tanggal);
      simpan({ id, rencanaId: rencana?.id, produk: p.id, pencatat, masak, packing: [] },
        id + " tersimpan sebagai Dimasak." + (kurang.length ? " " + kurang.map((r) => r.nama + " minus " + jumlahSatuan(r.butuh - saldo[r.id], r.satuan)).join(" · ") : ""));
    }
    if (log && dialog === "packing" && pending && dataPending) {
      const qcGagal = jumlah(ukuranPacking(log.produk, dataPending).gagal);
      simpan({ ...log, packing: proyeksi }, "Packing ke-" + (pending.indeks + 1) + " tersimpan." +
        (qcGagal ? " Stok Terbuang Gagal QC · " + qty(qcGagal) + " · " + tanggalID(dataPending.tanggal) + "." : ""));
      setFormPacking(undefined);
    }
    if (log && p && dialog === "selesai") {
      const catatanWaste = [log.masak.catatan, ...log.packing.map((v) => v.catatan), catatanSelesai].join(" ");
      const masalah = validasiSelesaiLog(p.jenis, true, log.packing.length, waste.diAtas, catatanWaste);
      if (masalah) { setGalat(masalah); setDialog(undefined); return; }
      simpan({ ...log, selesai: true, catatanSelesai: catatanSelesai.trim() }, "Log Produksi selesai.");
    }
    if (log && dialog === "void")
      simpan({ ...log, alasanVoid: alasan.trim() }, "Log Produksi di-Void.");
    setDialog(undefined);
  }

  const cardMasak = <Card className={kartuIsian}>
    <div className="flex flex-wrap justify-between gap-2">
      <h2 className="font-semibold">Hasil Masak</h2>
      {log && !isiMasak && <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground">{tanggalID(log.masak.tanggal)} · tersimpan</p>
        {!baca && (!formPacking) && <Button variant="outline" size="sm" onClick={() => mulaiKoreksi(log.masak)}>Ubah hasil masak</Button>}
      </div>}
    </div>
    {!isiMasak ? <dl className="grid gap-3 sm:grid-cols-3">
      <div><dt className="text-muted-foreground">Batch</dt><dd className="font-semibold">{log.masak.batch}</dd></div>
      <div><dt className="text-muted-foreground">Hasil real</dt><dd className="font-semibold">{qty(log.masak.hasil)}</dd></div>
      <div className="min-w-0"><dt className="text-muted-foreground">PIC</dt><dd className="break-words font-semibold">{log.masak.pic || "—"}</dd></div>
      {sampingan && log.masak.sampingan?.map((r) => <div key={r.barang}>
        <dt className="text-muted-foreground">{sampingan.nama}</dt><dd className="font-semibold">{jumlahSatuan(r.jumlah, sampingan.satuan)} · Rp0</dd>
      </div>)}
    </dl> : <div className="grid gap-3 sm:grid-cols-2">
      <Isian id="tanggal-masak" label="Tanggal Masak"><PilihTanggal id="tanggal-masak" nilai={tanggal} ubah={setTanggal} /></Isian>
      <Isian id="batch-masak" label="Batch"><Angka id="batch-masak" label="Batch" nilai={batch} desimal={0} ubah={setBatch} /></Isian>
      <Isian id="real-masak" label={"Hasil Real" + (satuan ? " (" + satuan + ")" : "")}>
        <Angka id="real-masak" label="Hasil Real" nilai={real} ubah={setReal} />
      </Isian>
      <Isian id="pic-masak" label="PIC"><PIC id="pic-masak" nilai={pic} ubah={setPic} /></Isian>
      {sampingan && <Isian id="hasil-sampingan" label={"Hasil sampingan · " + sampingan.nama + " (" + sampingan.satuan + ")"}>
        <Angka id="hasil-sampingan" label="Hasil sampingan" nilai={hasilSampingan} ubah={setHasilSampingan} />
        <p className="text-xs text-muted-foreground">Modal Rp0</p>
      </Isian>}
    </div>}
  </Card>;

  const barisWaste = [
    ["Kurang dari standar", qty(jumlah(waste.kurang))],
    ["Gagal QC", qty(gagal)],
    ["Total waste", qty(jumlah(waste.total)) + " · " + persenHitung(waste.persen)],
  ] as const;
  const lebihDariStandar = p && waste.lebih.numerator > 0n ? "+" + qty(jumlah(waste.lebih)) : undefined;
  const bagian: BagianLog[] = log && p && baca ? [
    {
      judul: "Ringkasan Tahap", kolom: ["Tahap", "Tanggal", "Isi", "Masuk stok"], angka: ["Masuk stok"],
      baris: [
        { id: "masak", nilai: ["Masak · " + formatNumber(jBatch) + " batch", tanggalID(log.masak.tanggal),
          p.nama + (subProduk ? " · Sub Produk" : " (belum dikemas)"), qty(hasilMasak)] },
        ...(log.masak.sampingan ?? []).map((r) => ({ id: r.barang, nilai: ["Hasil sampingan", tanggalID(log.masak.tanggal),
          bahan[r.barang].nama, jumlahSatuan(r.jumlah, bahan[r.barang].satuan)] })),
        ...log.packing.map((v, i) => ({
          id: String(i), kelompok: true, nilai: ["Packing ke-" + (i + 1), tanggalID(v.tanggal), "", ""],
          turunan: [
            ...v.baris.map((x) => ({ id: x.id, nilai: ["", "", acuanPacking[x.id].nama, formatNumber(x.jumlah - x.gagal)] })),
            ...(v.dibuang ? [{ id: "terbuang", nilai: ["", "", labelTerbuang + " " + qty(v.dibuang), "—"] }] : []),
          ],
        })),
      ],
    },
    {
      judul: "Berat bahan menyusut", kolom: ["Bahan", "Berat sebelum diproses", "Berat setelah diproses", "Susut"],
      angka: ["Berat sebelum diproses", "Berat setelah diproses", "Susut"],
      baris: kebutuhan.filter((r) => p.resep.some((t) => t.bahan === r.id && t.susut)).map((r) => {
        const berat = log.masak.timbang[r.id];
        const persentase = berat === undefined ? null : susut(r.butuh, berat);
        return { id: r.id, nilai: [r.nama, jumlahSatuan(r.butuh, r.satuan),
          berat === undefined ? "—" : jumlahSatuan(berat, r.satuan),
          persenHitung(persentase)] };
      }),
    },
    {
      judul: "Modal Aktual", kolom: ["Isi", "Modal"], angka: ["Modal"],
      baris: [
        { id: "hasil", nilai: [labelModal + (subProduk ? " Sub Produk" : " (belum dikemas)"),
          modal === null ? "—" : uang(modal)] },
        ...p.kemasan.map((k) => ({ id: k.id, nilai: [acuanPacking[k.id].nama, modalDasar === null ? "—" :
          uang(modalKemasanLog(k.isi, modalDasar, bahanPackingLog(k.id)))] })),
      ],
    },
  ] : [];

  const dokumenQC = log ? proyeksiLog(log).terbuang : [];
  const tampilQC = dokumenQC.find((d) => d.tahap === "packing:" + rincianQC);
  const tautanQC = (indeks: number) => log && dokumenQC.some((d) => d.tahap === "packing:" + indeks)
    ? <TautanQC log={log} indeks={indeks} buka={setRincianQC} /> : null;
  if (log && tampilQC && rincianQC !== undefined)
    return <DetailQC log={log} dokumen={tampilQC} indeks={rincianQC} kembali={() => setRincianQC(undefined)} />;

  return <div className={style.log + " flex min-w-0 flex-1 flex-col"}>
    <DuaKolom jenis="produksi" kepala={<>
      <LencanaPrototipe />
      <Kembali href="/central-kitchen/log-produksi/" judul="Log Produksi" aksi={kembali} />
      <div className={style.barisKepala}>
        <div className={style.kepala}>
          <KepalaDetail judul="Log Produksi" identitas={(log?.id ?? rencana?.nomorLog ?? nomorOtomatis) + (p ? " · " + p.nama : "")} />
          <LencanaLog status={status} />
        </div>
        <ol aria-label="Tahap Log Produksi" className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          {(["Dimasak", "Dipacking", "Selesai"] as const).map((tahap, i) => (
            <li key={tahap} aria-current={i === tahapAktif ? "step" : undefined} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true" className="text-xs text-muted-foreground">›</span>}
              <LencanaLog status={tahap} pudar={i > tahapAktif || (subProduk && i === 1)} ukuran="tahap" />
            </li>
          ))}
        </ol>
      </div>
      <UmpanProduksi pesan={pesan} galat={galat}
        peringatan={log?.alasanVoid ? "Alasan Void: " + log.alasanVoid
          : isiMasak && kurang.length > 0
            ? kurang.map((r) => r.nama + " akan minus " + jumlahSatuan(r.butuh - saldo[r.id], r.satuan)).join(" · ") + ". Log tetap bisa disimpan."
            : sisa < 0 ? "Kurangi packing supaya sisa tidak minus." : undefined} />
    </>} isi={<>
      {isiMasak && <Card className={kartuIsian}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Kebutuhan Bahan</h2>
          {p && <p className="text-xs text-muted-foreground">{jBatch} batch · Resep versi {p.versi}</p>}
        </div>
        {!log && !rencana ? <div className="max-w-sm">
          <Isian id="produk-masak" label="Produk"><Pilih id="produk-masak" label="Produk" nilai={produkId}
            pilihan={produk.map((x) => ({ label: x.nama, value: x.id }))}
            ubah={(v) => { setProduk(v); setTimbang({}); setSebelum({}); setHasilSampingan(""); setReal(""); setGalat(""); }} /></Isian>
        </div> : <div className="grid gap-1"><span className="font-medium">Produk</span><p>{p?.nama}</p></div>}
        {p ? <>
        <TabelProduksi kartuHP nama="Kebutuhan Bahan" kolom={["Bahan", "Stok tersedia", "Berat sebelum diproses", "Berat setelah diproses", "Susut"]}
          judulKolom={{
            "Berat sebelum diproses": <>Berat sebelum<br />diproses</>,
            "Berat setelah diproses": <>Berat setelah<br />diproses</>,
          }}
          angka={["Stok tersedia", "Berat sebelum diproses", "Berat setelah diproses", "Susut"]} baris={kebutuhan.map((r) => {
            const menyusut = p.resep.some((t) => t.bahan === r.id && t.susut);
            const berat = desimal(setelah(r.id, r.butuh));
            return { id: r.id, nilai: [
              <div key="nama" className="w-28 truncate max-sm:w-full sm:w-36" title={r.nama}>{r.nama}{menyusut && <p className="text-xs text-muted-foreground">menyusut</p>}</div>,
              jumlahSatuan(saldo[r.id], r.satuan),
              <div key="sebelum" className="ml-auto w-24 max-sm:w-full">
                <Angka label={"Berat sebelum diproses " + r.nama}
                  nilai={sebelum[r.id] ?? formatNumber(kebutuhanStandar.find((b) => b.id === r.id)!.butuh)}
                  ubah={(v) => setSebelum({ ...sebelum, [r.id]: v })} />
              </div>,
              menyusut ? <div key="timbang" className="ml-auto w-24 max-sm:w-full">
                <Angka label={"Berat setelah diproses " + r.nama} nilai={setelah(r.id, r.butuh)}
                  ubah={(v) => setTimbang({ ...timbang, [r.id]: v })} />
              </div> : jumlahSatuan(r.butuh, r.satuan),
              menyusut && berat !== undefined && r.butuh > 0 ? persenHitung(susut(r.butuh, berat)) : "—",
            ] };
          })} />
        <p className="text-xs text-muted-foreground">Berat setelah diproses hanya bisa diisi untuk bahan bertanda menyusut. Susut dihitung otomatis.</p>
        </> : <p className="text-sm text-muted-foreground">Pilih produk untuk melihat kebutuhan bahan.</p>}
      </Card>}
      {!baca && cardMasak}
      {log && subProduk && !baca && !isiMasak && <Card className={kartuIsian}>
        <p>{keteranganSubProduk}</p>
      </Card>}
      {isiMasak && <KartuCatatan value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Tulis catatan bila perlu" />}
      {log && !baca && !isiMasak && semuaPacking.map((pack, indeks) => pending?.indeks !== indeks && <Card className={kartuIsian} key={indeks}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Packing ke-{indeks + 1}</h2>
          <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">{tanggalID(pack.tanggal)} · tersimpan</span>
            <Button variant="outline" size="sm" aria-label={"Ubah packing ke-" + (indeks + 1)}
              onClick={() => { setFormPacking(isianPacking(log.produk, pack.tanggal, indeks, pack)); setGalat(""); }}>Ubah</Button></div>
        </div>
        <TabelProduksi kartuHP nama={"Packing ke-" + (indeks + 1)} kolom={["Acuan Packing", "Dipacking", "Tidak lolos QC", "Masuk stok"]}
          angka={["Dipacking", "Tidak lolos QC", "Masuk stok"]} baris={pack.baris.map((r) => ({
            id: r.id, nilai: [<div key="kemasan" className="w-44 truncate max-sm:w-full sm:w-56">{acuanPacking[r.id].nama}
              <p className="text-xs text-muted-foreground">{rincianIsi(r.id, r.jumlah)}</p></div>,
            r.jumlah, r.gagal, r.jumlah - r.gagal],
          }))} />
        {pack.dibuang > 0 && <p>{labelTerbuang} {qty(pack.dibuang)}</p>}
        {tautanQC(indeks)}
        {!!pack.fotoQC?.length && <PratinjauFotoQC foto={pack.fotoQC} />}
        {pack.catatan && <p className="break-words text-sm text-muted-foreground">{pack.catatan}</p>}
      </Card>)}
      {pending && p && <Card className={kartuIsian}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Packing ke-{pending.indeks + 1}</h2>
          {p.kemasan.length > 0 && <Button variant="outline" onClick={() => setKemasanDipilih(pending.baris.map((r) => r.id))}><Plus aria-hidden="true" className="size-4" /> Atur Kemasan</Button>}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Isian id="tanggal-packing" label="Tanggal Packing"><PilihTanggal id="tanggal-packing" nilai={pending.tanggal} ubah={(tanggal) => ubahPacking((v) => ({ ...v, tanggal }))} /></Isian>
          <Isian id="pic-packing" label="PIC"><PIC id="pic-packing" nilai={pending.pic} ubah={(pic) => ubahPacking((v) => ({ ...v, pic }))} /></Isian>
        </div>
        <TabelProduksi kartuHP nama={"Packing ke-" + (pending.indeks + 1)} kolom={["Acuan Packing", "Dipacking", "Tidak lolos QC", "Masuk stok"]}
          angka={["Dipacking", "Tidak lolos QC", "Masuk stok"]} baris={pending.baris.map((r) => {
              const nama = acuanPacking[r.id].nama;
              const ubah = (k: "jumlah" | "gagal", v: string) => ubahPacking((awal) => ({ ...awal,
                baris: awal.baris.map((b) => b.id === r.id ? { ...b, [k]: v } : b),
              }));
              return { id: r.id, nilai: [
                <div key="nama" className="w-44 truncate max-sm:w-full sm:w-56" title={nama}>{nama}<p className="text-xs text-muted-foreground">{rincianIsi(r.id, n(r.jumlah))}</p></div>,
                <div key="jumlah" className="ml-auto w-20 max-sm:w-full"><Angka label={"Dipacking " + nama} nilai={r.jumlah} desimal={0} ubah={(v) => ubah("jumlah", v)} /></div>,
                <div key="gagal" className="ml-auto w-20 max-sm:w-full"><Angka label={"Tidak lolos QC " + nama} nilai={r.gagal} desimal={0} ubah={(v) => ubah("gagal", v)} /></div>,
                formatNumber(Math.max(0, n(r.jumlah) - n(r.gagal))),
              ] };
          })} />
        <div className="max-w-56">
          <Isian id="dibuang" label={labelTerbuang + " (" + satuan + ")"}>
            <Angka id="dibuang" label={labelTerbuang} nilai={pending.dibuang}
              ubah={(dibuang) => ubahPacking((v) => ({ ...v, dibuang }))} />
          </Isian>
        </div>
      </Card>}
      {pending && <Card className={kartuIsian}>
        <Isian id="catatan-qc" label="Catatan QC">
          <Textarea id="catatan-qc" rows={4} className={latarIsian + " min-h-24"}
            placeholder="Wajib bila ada yang terbuang karena gagal QC atau kemasan tidak lolos QC"
            value={pending.catatan} onChange={(e) => ubahPacking((v) => ({ ...v, catatan: e.target.value }))} />
        </Isian>
        <PilihFotoQC key={pending.indeks} foto={pending.fotoQC} sibuk={fotoDiproses} setSibuk={setFotoDiproses}
          ubah={(fotoQC) => ubahPacking((v) => ({ ...v, fotoQC }))} />
      </Card>}
      {bagian.map(({ judul, kolom, angka, baris }, i) => <Card key={judul} className={kartuIsian}>
        <h2 className="font-semibold">{judul}</h2>
        <TabelProduksi kartuHP nama={judul} kolom={kolom} angka={angka} baris={baris.map((r) => ({
          ...r,
          turunan: r.turunan?.map((item) => ({
            ...item, nilai: [item.nilai[0], item.nilai[1], <span className="pl-3" key="isi">{item.nilai[2]}</span>, item.nilai[3]],
          })),
        }))} />
        {i === 0 && semuaPacking.map((pack, indeks) => <div key={indeks} className="grid gap-2">
          {tautanQC(indeks)}
          {!!pack.fotoQC?.length && <>
            <h3 className="font-medium">Foto QC · Packing ke-{indeks + 1}</h3>
            <PratinjauFotoQC foto={pack.fotoQC} />
          </>}
        </div>)}
        {i === 0 && <p>{subProduk ? keteranganSubProduk : "Sisa belum dikemas " + qty(sisa) + " tetap di stok."}</p>}
        {i === bagian.length - 1 && log?.catatanSelesai && <p>{log.catatanSelesai}</p>}
      </Card>)}
    </>} ringkasan={isiMasak ? <KartuRingkasan judul="Hasil vs Standar" baris={[
      ["Hasil standar", p ? qty(jumlah(wasteMasak.standar)) : "—"], ["Hasil real", real ? qty(hasilMasak) : "—"],
      lebihDariStandar ? [labelLebih, lebihDariStandar]
        : ["Kurang", real ? qty(jumlah(wasteMasak.kurang)) + " · " + persenHitung(wasteMasak.persen) : "—"],
      ["Modal " + labelModal.toLowerCase(), modal === null ? "—" : uang(modal)],
    ]} tambahan={real ? statusToleransi(wasteMasak.diAtas) : undefined} /> : baca ? <KartuRingkasan judul="Waste" baris={barisWaste} tambahan={<>
      {lebihDariStandar && <p className="text-xs text-muted-foreground">{labelLebih} {lebihDariStandar}</p>}
      {statusToleransi(waste.diAtas)}
    </>} /> : subProduk ? <KartuRingkasan judul="Stok Sub Produk" baris={[["Hasil masak", qty(hasilMasak)]]} />
      : <KartuRingkasan judul="Belum dikemas dari Log ini" baris={[
      ["Hasil masak", qty(hasilMasak)], ...angkaPacking.map((v, i) => ["Packing ke-" + (i + 1), "−" + qty(jumlah(v.terpakai))] as const),
      ["Sisa belum dikemas", qty(sisa)],
    ]} tambahan={sisa >= 0 && <>
      {qc && qc !== "—" && <LencanaHasil peringatan={qc !== "Lolos"}>QC {qc.toLowerCase()}</LencanaHasil>}
      {pending && dataPending && p && ukuranPacking(p.id, dataPending).gagal.numerator > 0n
        ? <p className="text-xs">Gagal QC {qty(jumlah(ukuranPacking(p.id, dataPending).gagal))} masuk Stok Terbuang {tanggalID(dataPending.tanggal)}.</p>
        : <p className="text-xs text-muted-foreground">Sisa belum dikemas bisa dipacking lagi atau tetap di stok.</p>}
    </>} />} angka={isiMasak ? { label: "Hasil real", nilai: real ? qty(hasilMasak) : "—" }
      : baca ? { label: "Total waste", nilai: qty(jumlah(waste.total)) }
        : subProduk ? { label: "Stok Sub Produk", nilai: qty(hasilMasak) } : { label: "Sisa belum dikemas", nilai: qty(sisa) }}
      tindakan={isiMasak ? <>
        <Button variant="outline" className={tombolUtamaHP} onClick={() => {
          if (koreksiMasak) { setKoreksiMasak(false); setGalat(""); }
          else kembali();
        }}>Batal</Button>
        <Button className={tombolUtamaHP} onClick={periksaMasak}>Simpan hasil masak</Button>
      </> : baca ? <>
        {!log.alasanVoid && <Button variant="outline" className={tombolUtamaHP + " border-destructive/35 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))] hover:bg-destructive/10"} onClick={() => { setAlasan(""); setDialog("void"); }}>Void</Button>}
        <Button className={tombolUtamaHP} onClick={() => window.print()}>Cetak</Button>
      </> : subProduk ? <>
        <Button variant="outline" className={tombolUtamaHP} onClick={kembali}>Batal</Button>
        <Button className={tombolUtamaHP} onClick={() => { setGalat(""); setDialog("selesai"); }}>Selesaikan Log</Button>
      </> : pending ? <>
        <Button variant="outline" className={tombolUtamaHP} onClick={() => {
          if (membuatPackingAwal || !semuaPacking.length) kembali();
          else { setFormPacking(undefined); setGalat(""); }
        }}>Batal</Button>
        <Button className={tombolUtamaHP} disabled={fotoDiproses} onClick={periksaPacking}>Simpan packing</Button>
      </> : <>
        <Button variant="outline" className={tombolUtamaHP} disabled={!p?.kemasan.length || sisa <= 0}
          onClick={() => { setGalat(""); setFormPacking(isianPacking(log.produk, hariIni(), semuaPacking.length)); }}>Tambah packing</Button>
        <Button className={tombolUtamaHP} onClick={() => setDialog("selesai")}>Selesaikan Log</Button>
      </>} />
    {baca && log && p && bagian.length === 3 && <CetakLog nomor={log.id} produk={p.nama}
      tanggal={tanggalID(log.masak.tanggal)} pic={log.masak.pic} status={status} jumlahFoto={semuaPacking.reduce((n, pack) => n + (pack.fotoQC?.length ?? 0), 0)}
      bagian={[bagian[0], bagian[1], {
        judul: "Waste", kolom: ["Keterangan", "Jumlah"], angka: ["Jumlah"],
        baris: [
          ...barisWaste.map(([label, nilai]) => ({ id: label, nilai: [label, nilai] })),
          ...(lebihDariStandar ? [{ id: labelLebih, nilai: [labelLebih, lebihDariStandar] }] : []),
        ],
      }, bagian[2]]} />}
    <AturPilihan judul="Atur Kemasan" deskripsi="Pilih dari Acuan Packing produk ini."
      namaPilihan="kemasan" kolomRincian="Isi"
      opsi={(p?.kemasan ?? []).map((k) => ({ id: k.id, nama: acuanPacking[k.id].nama, rincian: qty(k.isi) }))}
      dipilih={kemasanDipilih} ubah={setKemasanDipilih} batal={() => setKemasanDipilih(undefined)} terapkan={(idKemasan) => {
        ubahPacking((awal) => ({ ...awal, baris: idKemasan.map((id) =>
          awal.baris.find((r) => r.id === id) ?? { id, jumlah: "", gagal: "" }) }));
        setKemasanDipilih(undefined);
      }} />
    <DialogVoid open={dialog === "void"} nama="Log Produksi" deskripsi="Log tetap terlihat dengan status Void."
      alasan={alasan} isiAlasan={setAlasan} tutup={() => setDialog(undefined)} konfirmasi={konfirmasi} labelAksi="Void Log" />
    <AlertDialog open={!!dialog && dialog !== "void"} onOpenChange={(open) => { if (!open) setDialog(undefined); }}>
      <AlertDialogContent>
        <AlertDialogTitle>{dialog === "selesai" ? "Selesaikan Log " + log?.id + "?" :
          dialog === "packing" ? "Simpan packing?" : "Simpan hasil masak?"}</AlertDialogTitle>
        <AlertDialogDescription>{dialog === "selesai" ? (subProduk ? "Hasil masak " + qty(hasilMasak) + " tercatat sebagai stok Sub Produk. Setelah selesai, hasil masak tidak bisa dikoreksi."
          : "Sisa belum dikemas " + qty(sisa) + " tetap di stok. Setelah selesai, packing tidak bisa ditambah lagi.") :
          dialog === "packing" ?
            "Jumlah dipacking dan hasil QC akan dicatat." : koreksiMasak ? "Koreksi menggantikan hasil masak yang tersimpan."
              : subProduk ? "Bahan masak berkurang dan hasil masak masuk stok sebagai Sub Produk."
              : "Bahan masak berkurang dan hasil masuk stok sebagai produk belum dikemas."}</AlertDialogDescription>
        {dialog === "packing" && peringatanPacking && <UmpanProduksi pesan="" galat="" peringatan={peringatanPacking} />}
        {dialog === "selesai" && waste.diAtas && !log?.masak.catatan && !log?.packing.some((v) => v.catatan) &&
          <Isian id="catatan-selesai" label="Catatan Waste"><Textarea id="catatan-selesai" value={catatanSelesai} onChange={(e) => setCatatanSelesai(e.target.value)} /></Isian>}
        <AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction disabled={dialog === "selesai" && waste.diAtas && !log?.masak.catatan && !log?.packing.some((v) => v.catatan) && !catatanSelesai.trim()}
            onClick={konfirmasi}>{dialog === "selesai" ? "Selesaikan" : "Ya, Simpan"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

function LencanaHasil({ peringatan, children }: { peringatan: boolean; children: ReactNode }) {
  const Ikon = peringatan ? TriangleAlert : CircleCheck;
  const warna = peringatan ? "bg-warning text-warning-foreground" : "bg-success text-success-foreground";
  return <span className={"inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium " + warna}>
    <Ikon aria-hidden="true" className="size-3 shrink-0" />{children}
  </span>;
}
