"use client";

import { formatRupiah } from "../_bersama/format-rupiah";
import { DialogVoid } from "../_bersama/dialog-konfirmasi";

import { useRef, useState, type ReactNode } from "react";
import { CircleCheck, Plus, TriangleAlert } from "lucide-react";
import {
  formatNumber, hitungWaste, kebutuhanMasakLog, modalAktualLog, sisaBelumDikemas,
  skalaModalLog, statusQCLog, susut, totalGagalPacking, validasiMasakLog, validasiPackingLog, validasiSelesaiLog,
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
import { Angka, Isian, jumlahSatuan, Kembali, PIC, Pilih, TabelProduksi, UmpanProduksi } from "../rencana-produksi/tampilan";
import { bahanPackingLog, kebutuhanLog, minusPacking, modalPackingTersimpan, packingLog, resepLog, ukuranPacking } from "./hitung";
import { dataBarang, detailLog, kabariProduksi, peringatanProduksi, resepProduksi, rpcProduksi, type KatalogProduksi, type ResepProduksi } from "./data";
import { desimal, hariIni, statusLog, tanggalID, type Log, type Packing, type Rencana } from "./sesi";
import { denganFotoQC } from "./berkas-qc";
import { GarisMemuat } from "../_bersama/muat";
import { InfoTelatInput, useInfoTelatInput } from "../_bersama/info-telat-input";
import Link from "next/link";
import { LencanaLog } from "./lencana";
import { CetakLog, type BagianLog } from "./cetak-log";
import { PilihFotoQC, PratinjauFotoQC } from "./foto-qc";
import style from "./form.module.css";

type IsianPacking = { tanggal: string; pic: string; baris: { id: string; jumlah: string; gagal: string }[]; dibuang: string; catatan: string; fotoQC: string[]; indeks: number };
const n = (v: string) => desimal(v) ?? 0;
type NilaiHitung = ReturnType<typeof sisaBelumDikemas>;
const jumlah = (nilai: NilaiHitung) => Number(nilai.decimal(3));
const persenHitung = (nilai: NilaiHitung | null) => nilai === null ? "—" : formatNumber(Number(nilai.decimal(1))) + "%";
const labelLebih = "Lebih dari standar";
const labelTerbuang = "Terbuang karena gagal QC";
const keteranganSubProduk = "Jenis produk ini adalah Sub Produk. Hasil masak langsung masuk stok.";
const uang = (v: NilaiHitung, dasar: boolean) => formatRupiah(Number(v.decimal(dasar ? 2 : 0)), dasar);

function isianPacking(produk: ResepProduksi, tanggal: string, indeks: number, lama?: Packing, rencana?: Rencana["packing"]): IsianPacking {
  return {
    tanggal: lama?.tanggal ?? tanggal, pic: lama?.pic ?? "",
    dibuang: lama ? formatNumber(lama.dibuang) : "", catatan: lama?.catatan ?? "", fotoQC: lama?.fotoQC ?? [], indeks,
    baris: lama?.baris.map((r) => ({ id: r.id, jumlah: formatNumber(r.jumlah), gagal: formatNumber(r.gagal) }))
      ?? produk.kemasan.map((r) => ({ id: r.id, jumlah: rencana?.[r.id] ? formatNumber(rencana[r.id]!) : "", gagal: "" })),
  };
}

export function FormLog({ awal, rencana, katalog, rencanaDisimpan, kembali, bukaTersimpan, segarkanKatalog, memuat }: {
  awal?: Log; rencana?: Rencana; katalog: KatalogProduksi; rencanaDisimpan?: Rencana;
  kembali: () => void; bukaTersimpan: (id: string) => void; segarkanKatalog: () => void; memuat: boolean;
}) {
  const [terakhir, setTerakhir] = useState<Log>();
  const log = terakhir ?? awal;
  const [pesan, setPesan] = useState("");
  const [peringatanSimpan, setPeringatanSimpan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const kunci = useRef(false);
  const [produkId, setProduk] = useState(log?.produk ?? rencana?.produk ?? "");
  const [tanggal, setTanggal] = useState(log?.masak.tanggal ?? rencana?.tanggal ?? hariIni());
  const [batch, setBatch] = useState(formatNumber(log?.masak.batch ?? rencana?.batch ?? 1));
  const [real, setReal] = useState(log ? formatNumber(log.masak.hasil) : "");
  const [pic, setPic] = useState(log?.masak.pic ?? rencana?.pic ?? "");
  const [catatan, setCatatan] = useState(log?.masak.catatan ?? "");
  const [sebelum, setSebelum] = useState<Record<string, string>>({});
  const [hasilSampingan, setHasilSampingan] = useState("");
  const [peringatanPacking, setPeringatanPacking] = useState("");
  const [timbang, setTimbang] = useState<Record<string, string>>({});
  const [koreksiMasak, setKoreksiMasak] = useState(false);
  const [formPacking, setFormPacking] = useState<IsianPacking>();
  const [fotoDiproses, setFotoDiproses] = useState(false);
  const [kemasanDipilih, setKemasanDipilih] = useState<string[]>();
  const [dialog, setDialog] = useState<"masak" | "packing" | "selesai" | "void">();
  const [alasan, setAlasan] = useState("");
  const [catatanSelesai, setCatatanSelesai] = useState("");
  const [galat, setGalat] = useState("");
  const p = resepProduksi(katalog, produkId, log?.versiId ?? rencana?.versiId);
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
  const beratSebelum = isiMasak ? Object.fromEntries(Object.entries(sebelum).flatMap(([id, v]) => {
    const berat = desimal(v);
    return berat === undefined ? [] : [[id, berat]];
  }))
    : log.masak.sebelum ?? {};
  const kebutuhanStandar = p ? kebutuhanLog(katalog, p, jBatch) : [];
  const kebutuhan = p ? kebutuhanLog(katalog, p, jBatch, beratSebelum) : [];
  const resep = p && resepLog(katalog, p, { sebelum: beratSebelum, timbang: {}, harga: log?.masak.harga });
  const sampingan = p?.sampingan ? dataBarang(katalog, p.sampingan) : undefined;
  const modalDasar = log && !isiMasak
    ? log.modal ?? null
    : resep ? modalAktualLog(resep.bahan, jBatch, resep.biayaTambahan, hasilMasak).perDasar : null;
  const modal = modalDasar === null ? null : skalaModalLog(modalDasar, satuanModal);
  const saldo = Object.fromEntries(kebutuhan.map((r) => [
    r.id, r.saldo + (koreksiMasak ? log?.masak.sebelum?.[r.id] ?? 0 : 0),
  ]));
  const kurang = kebutuhan.filter((r) => saldo[r.id] < r.butuh);
  const semuaPacking = log?.packing ?? [];
  const membuatPackingAwal = status === "Dimasak" && !!log && !subProduk && formPacking === undefined;
  const pending = isiMasak ? undefined : formPacking ?? (membuatPackingAwal && p ? isianPacking(p, log.masak.tanggal, 0, undefined, (rencana ?? rencanaDisimpan)?.packing) : undefined);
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
  const angkaPacking = p ? proyeksi.map((r) => ukuranPacking(katalog, p, r)) : [];
  const sisaTepat = sisaBelumDikemas(hasilMasak, angkaPacking.map((r) => r.terpakai));
  const sisa = log && !isiMasak && !pending && log.sisa !== undefined ? log.sisa : jumlah(sisaTepat);
  const gagalTepat = totalGagalPacking(angkaPacking);
  const gagal = jumlah(gagalTepat);
  const wasteMasak = hitungWaste(p?.hasil_standar ?? 0, jBatch, hasilMasak, 0, p?.toleransi ?? 5);
  const waste = hitungWaste(p?.hasil_standar ?? 0, jBatch, hasilMasak, gagalTepat, p?.toleransi ?? 5);
  const qc = pending ? statusQCLog(angkaPacking) : log?.qc;
  const setelah = (id: string, butuh: number) => timbang[id] ?? (p?.bahan.find((t) => t.item_id === id)?.menyusut ? "" : formatNumber(butuh));
  const statusToleransi = (melampaui: boolean) => <LencanaHasil peringatan={melampaui}>
    {melampaui ? "Di atas" : "Dalam"} toleransi {p?.toleransi ?? 5}%
  </LencanaHasil>;
  const kemasan = (id: string) => p?.kemasan.find((k) => k.id === id);
  const rincianIsi = (id: string, jumlah: number) => {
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
    setSebelum(Object.fromEntries(
      (p?.bahan ?? []).flatMap((b) => {
        const berat = masak.sebelum?.[b.item_id];
        return berat === undefined || berat === jumlah(kebutuhanMasakLog(b.takaran, masak.batch))
          ? [] : [[b.item_id, formatNumber(berat)]];
      }),
    ));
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
    const masalah = validasiMasakLog(resepLog(katalog, p, { timbang: timbangMasak, sebelum: beratSebelum }), { tanggal, batch: jBatch, hasil: hasilMasak, catatan });
    if (masalah) return setGalat(masalah);
    setGalat(""); setDialog("masak");
  }
  function periksaPacking() {
    if (fotoDiproses || !pending || !log || !p || !dataPending) return;
    if (pending.dibuang && desimal(pending.dibuang) === undefined) return setGalat("Isi jumlah terbuang karena gagal QC dengan angka yang valid.");
    const packing = { ...packingLog(katalog, p, dataPending, String(pending.indeks)), diisiTerbuang: pending.dibuang !== "" };
    const masalah = validasiPackingLog(p.jenis, log.masak.tanggal, packing, sisaTepat, waste.diAtas);
    if (masalah === "Melebihi sisa belum dikemas Log ini.") {
      const terpakai = ukuranPacking(katalog, p, dataPending).terpakai;
      const tersedia = sisaTepat.plus(terpakai);
      const [jenis] = dataPending.baris;
      const batas = dataPending.baris.length === 1
        ? " Paling banyak " + Math.max(0, Math.floor((jumlah(tersedia) - dataPending.dibuang) / kemasan(jenis.id)!.isi)) +
          " kemasan " + kemasan(jenis.id)?.nama + "."
        : "";
      return setGalat(masalah + " Tersedia " + qty(jumlah(tersedia)) + ", dibutuhkan " + qty(jumlah(terpakai)) + "." + batas);
    }
    if (masalah) return setGalat(masalah);
    const peringatan = minusPacking(katalog, p, dataPending, log.packing[pending.indeks]);
    setPeringatanPacking(peringatan.length ? peringatan.map((b) =>
      b.nama + " akan minus " + jumlahSatuan(-b.saldo, b.satuan)).join(" · ") + ". Packing tetap bisa disimpan." : "");
    setGalat(""); setDialog("packing");
  }
  const barangPacking = dataPending && p ? [p.produk_id, ...dataPending.baris.filter((b) => b.jumlah > 0)
    .flatMap((b) => [b.id, ...bahanPackingLog(katalog, p, b.id).map((x) => x.barang)])] : [];
  const infoTelat = useInfoTelatInput(
    dialog === "masak" ? tanggal : dialog === "packing" ? pending?.tanggal ?? "" : "",
    dialog === "masak" && p ? [p.produk_id, ...p.bahan.map((b) => b.item_id), ...(p.sampingan ? [p.sampingan] : [])] : barangPacking,
  );

  async function konfirmasi(e?: { preventDefault: () => void }) {
    e?.preventDefault();
    if (kunci.current || !dialog) return;
    if (log && p && dialog === "selesai") {
      const catatanWaste = [log.masak.catatan, ...log.packing.map((v) => v.catatan), catatanSelesai].join(" ");
      const masalah = validasiSelesaiLog(p.jenis, true, log.packing.length, waste.diAtas, catatanWaste);
      if (masalah) { setGalat(masalah); setDialog(undefined); return; }
    }
    kunci.current = true;
    setSibuk(true);
    setGalat("");
    setPesan("");
    setPeringatanSimpan("");
    let tersimpan: string | undefined;
    try {
      let hasil: Awaited<ReturnType<typeof rpcProduksi<"ck_simpan_log_masak">>>;
      let pesanBaru: string;
      if (dialog === "masak" && p) {
        hasil = await rpcProduksi("ck_simpan_log_masak", {
          id: log?.id, produk_id: p.produk_id, rencana_baris_id: log?.rencanaId ?? rencana?.id,
          tanggal, batch: jBatch, hasil_real: hasilMasak, hasil_sampingan_qty: n(hasilSampingan),
          pic_masak: pic.trim(), catatan: catatan.trim(),
          bahan: p.bahan.map((b) => ({ urutan: b.urutan, berat_sebelum: beratSebelum[b.item_id],
            berat_sesudah: timbang[b.item_id] ? desimal(timbang[b.item_id]!) : undefined })),
        });
        tersimpan = hasil.id;
        pesanBaru = koreksiMasak ? "Koreksi hasil masak tersimpan." : "Hasil masak tersimpan sebagai Dimasak.";
        setKoreksiMasak(false);
      } else if (log && dialog === "packing" && pending && dataPending && p) {
        hasil = await denganFotoQC(pending.fotoQC, (foto) => rpcProduksi("ck_simpan_packing", {
          id: log.packing[pending.indeks]?.id, log_id: log.id, tanggal: dataPending.tanggal, pic: dataPending.pic,
          jumlah_terbuang: dataPending.dibuang, diisi_terbuang: pending.dibuang !== "",
          catatan_qc: dataPending.catatan, foto,
          baris: dataPending.baris.map((b) => ({ varian_id: b.id, jumlah: b.jumlah, tidak_lolos: b.gagal })),
        }));
        tersimpan = log.id;
        const qcGagal = jumlah(ukuranPacking(katalog, p, dataPending).gagal);
        pesanBaru = "Packing ke-" + (pending.indeks + 1) + " tersimpan." +
          (qcGagal ? " Stok Terbuang Gagal QC · " + qty(qcGagal) + " · " + tanggalID(dataPending.tanggal) + "." : "");
        setFormPacking(undefined);
      } else if (log && dialog === "selesai") {
        hasil = await rpcProduksi("ck_selesaikan_log", { id: log.id, catatan: catatanSelesai.trim() });
        tersimpan = log.id;
        pesanBaru = "Log Produksi selesai.";
      } else if (log && dialog === "void") {
        hasil = await rpcProduksi("ck_void_log", { id: log.id, alasan_void: alasan.trim() });
        tersimpan = log.id;
        pesanBaru = "Log Produksi di-Void.";
      } else return;
      setDialog(undefined);
      setPeringatanSimpan(peringatanProduksi(hasil, katalog));
      setTerakhir(await detailLog(tersimpan));
      setPesan(pesanBaru);
    } catch (error) {
      if (tersimpan) bukaTersimpan(tersimpan);
      else {
        setDialog(undefined);
        setGalat(error instanceof Error ? error.message : "Log belum bisa disimpan.");
      }
    } finally {
      if (tersimpan) { kabariProduksi(); segarkanKatalog(); }
      kunci.current = false;
      setSibuk(false);
    }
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
      <Isian id="tanggal-masak" label="Tanggal Masak"><PilihTanggal id="tanggal-masak" nilai={tanggal} ubah={setTanggal} disabled={!!rencana || !!log} /></Isian>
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
  const lebih = log && !isiMasak ? log.lebih ?? jumlah(waste.lebih) : jumlah(waste.lebih);
  const lebihDariStandar = p && lebih > 0 ? "+" + qty(lebih) : undefined;
  const bagian: BagianLog[] = log && p && baca ? [
    {
      judul: "Ringkasan Tahap", kolom: ["Tahap", "Tanggal", "Isi", "Masuk stok"], angka: ["Masuk stok"],
      baris: [
        { id: "masak", nilai: ["Masak · " + formatNumber(jBatch) + " batch", tanggalID(log.masak.tanggal),
          p.nama + (subProduk ? " · Sub Produk" : " (belum dikemas)"), qty(hasilMasak)] },
        ...(log.masak.sampingan ?? []).map((r) => ({ id: r.barang, nilai: ["Hasil sampingan", tanggalID(log.masak.tanggal),
          dataBarang(katalog, r.barang).nama, jumlahSatuan(r.jumlah, dataBarang(katalog, r.barang).satuan)] })),
        ...log.packing.map((v, i) => ({
          id: String(i), kelompok: true, nilai: ["Packing ke-" + (i + 1), tanggalID(v.tanggal), "", ""],
          turunan: [
            ...v.baris.map((x) => ({ id: x.id, nilai: ["", "", kemasan(x.id)?.nama, formatNumber(x.jumlah - x.gagal)] })),
            ...(v.dibuang ? [{ id: "terbuang", nilai: ["", "", labelTerbuang + " " + qty(v.dibuang), "—"] }] : []),
          ],
        })),
      ],
    },
    {
      judul: "Berat bahan menyusut", kolom: ["Bahan", "Berat sebelum diproses", "Berat setelah diproses", "Susut"],
      angka: ["Berat sebelum diproses", "Berat setelah diproses", "Susut"],
      baris: kebutuhan.filter((r) => p.bahan.some((t) => t.item_id === r.id && t.menyusut)).map((r) => {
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
          modal === null ? "—" : uang(modal, satuanModal === 1)] },
        ...p.kemasan.map((k) => {
          const tersimpan = modalPackingTersimpan(log, k.id);
          return { id: k.id, nilai: [k.nama, tersimpan === undefined ? "—" : formatRupiah(tersimpan)] };
        }),
      ],
    },
  ] : [];

  const tautanQC = (indeks: number) => {
    const pack = semuaPacking[indeks];
    return pack.qcId && <Link href={"/central-kitchen/stok-terbuang/?id=" + encodeURIComponent(pack.qcId)}
      className="text-muted-foreground underline hover:text-foreground">Stok Terbuang {pack.qcNomor}</Link>;
  };

  return <div className={style.log + " flex min-w-0 flex-1 flex-col"}>
    <DuaKolom jenis="produksi" kepala={<>
      {memuat && <GarisMemuat />}
      <Kembali href="/central-kitchen/log-produksi/" judul="Log Produksi" aksi={kembali} />
      <div className={style.barisKepala}>
        <div className={style.kepala}>
          <KepalaDetail judul="Log Produksi" identitas={(log?.nomor ?? nomorOtomatis) + (p ? " · " + p.nama : "")} />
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
        peringatan={peringatanSimpan || (log?.alasanVoid ? "Alasan Void: " + log.alasanVoid
          : isiMasak && kurang.length > 0
            ? kurang.map((r) => r.nama + " akan minus " + jumlahSatuan(r.butuh - saldo[r.id], r.satuan)).join(" · ") + ". Log tetap bisa disimpan."
            : sisa < 0 ? "Kurangi packing supaya sisa tidak minus." : undefined)} />
    </>} isi={<>
      {isiMasak && <Card className={kartuIsian}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Kebutuhan Bahan</h2>
          {p && <p className="text-xs text-muted-foreground">{jBatch} batch · Resep versi {p.nomor}</p>}
        </div>
        {!log && !rencana ? <div className="max-w-sm">
          <Isian id="produk-masak" label="Produk"><Pilih id="produk-masak" label="Produk" nilai={produkId}
            pilihan={katalog.versi.filter((r) => r.aktif).map((x) => ({ label: x.nama, value: x.produk_id }))}
            ubah={(v) => { setProduk(v); setTimbang({}); setSebelum({}); setHasilSampingan(""); setReal(""); setGalat(""); }} /></Isian>
        </div> : <div className="grid gap-1"><span className="font-medium">Produk</span><p>{p?.nama}</p></div>}
        {p ? <>
        <TabelProduksi kartuHP nama="Kebutuhan Bahan" kolom={["Bahan", "Stok tersedia", "Berat sebelum diproses", "Berat setelah diproses", "Susut"]}
          judulKolom={{
            "Berat sebelum diproses": <>Berat sebelum<br />diproses</>,
            "Berat setelah diproses": <>Berat setelah<br />diproses</>,
          }}
          angka={["Stok tersedia", "Berat sebelum diproses", "Berat setelah diproses", "Susut"]} baris={kebutuhan.map((r) => {
            const menyusut = p.bahan.some((t) => t.item_id === r.id && t.menyusut);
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
              onClick={() => { setFormPacking(isianPacking(p!, pack.tanggal, indeks, pack)); setGalat(""); }}>Ubah</Button></div>
        </div>
        <TabelProduksi kartuHP nama={"Packing ke-" + (indeks + 1)} kolom={["Acuan Packing", "Dipacking", "Tidak lolos QC", "Masuk stok"]}
          angka={["Dipacking", "Tidak lolos QC", "Masuk stok"]} baris={pack.baris.map((r) => ({
            id: r.id, nilai: [<div key="kemasan" className="w-44 truncate max-sm:w-full sm:w-56">{kemasan(r.id)?.nama}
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
              const nama = kemasan(r.id)?.nama;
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
      ["Modal " + labelModal.toLowerCase(), modal === null ? "—" : uang(modal, satuanModal === 1)],
    ]} tambahan={real ? statusToleransi(wasteMasak.diAtas) : undefined} /> : baca ? <KartuRingkasan judul="Waste" baris={barisWaste} tambahan={<>
      {lebihDariStandar && <p className="text-xs text-muted-foreground">{labelLebih} {lebihDariStandar}</p>}
      {statusToleransi(waste.diAtas)}
    </>} /> : subProduk ? <KartuRingkasan judul="Stok Sub Produk" baris={[["Hasil masak", qty(hasilMasak)]]} />
      : <KartuRingkasan judul="Belum dikemas dari Log ini" baris={[
      ["Hasil masak", qty(hasilMasak)], ...angkaPacking.map((v, i) => ["Packing ke-" + (i + 1), "−" + qty(jumlah(v.terpakai))] as const),
      ["Sisa belum dikemas", qty(sisa)],
    ]} tambahan={sisa >= 0 && <>
      {qc && qc !== "—" && <LencanaHasil peringatan={qc !== "Lolos"}>QC {qc.toLowerCase()}</LencanaHasil>}
      {pending && dataPending && p && ukuranPacking(katalog, p, dataPending).gagal.numerator > 0n
        ? <p className="text-xs">Gagal QC {qty(jumlah(ukuranPacking(katalog, p, dataPending).gagal))} masuk Stok Terbuang {tanggalID(dataPending.tanggal)}.</p>
        : <p className="text-xs text-muted-foreground">Sisa belum dikemas bisa dipacking lagi atau tetap di stok.</p>}
    </>} />} angka={isiMasak ? { label: "Hasil real", nilai: real ? qty(hasilMasak) : "—" }
      : baca ? { label: "Total waste", nilai: qty(jumlah(waste.total)) }
        : subProduk ? { label: "Stok Sub Produk", nilai: qty(hasilMasak) } : { label: "Sisa belum dikemas", nilai: qty(sisa) }}
      tindakan={isiMasak ? <>
        <Button variant="outline" className={tombolUtamaHP} onClick={() => {
          if (koreksiMasak) { setKoreksiMasak(false); setGalat(""); }
          else kembali();
        }}>Batal</Button>
        <Button className={tombolUtamaHP} disabled={sibuk} onClick={periksaMasak}>Simpan hasil masak</Button>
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
        <Button className={tombolUtamaHP} disabled={fotoDiproses || sibuk} onClick={periksaPacking}>Simpan packing</Button>
      </> : <>
        <Button variant="outline" className={tombolUtamaHP} disabled={!p?.kemasan.length || sisa <= 0}
          onClick={() => { setGalat(""); setFormPacking(isianPacking(p!, hariIni(), semuaPacking.length)); }}>Tambah packing</Button>
        <Button className={tombolUtamaHP} onClick={() => setDialog("selesai")}>Selesaikan Log</Button>
      </>} />
    {baca && log && p && bagian.length === 3 && <CetakLog nomor={log.nomor ?? log.id} produk={p.nama}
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
      opsi={(p?.kemasan ?? []).map((k) => ({ id: k.id, nama: k.nama, rincian: qty(k.isi) }))}
      dipilih={kemasanDipilih} ubah={setKemasanDipilih} batal={() => setKemasanDipilih(undefined)} terapkan={(idKemasan) => {
        ubahPacking((awal) => ({ ...awal, baris: idKemasan.map((id) =>
          awal.baris.find((r) => r.id === id) ?? { id, jumlah: "", gagal: "" }) }));
        setKemasanDipilih(undefined);
      }} />
    <DialogVoid sibuk={sibuk} open={dialog === "void"} nama="Log Produksi" deskripsi="Log tetap terlihat dengan status Void."
      alasan={alasan} isiAlasan={setAlasan} tutup={() => setDialog(undefined)} konfirmasi={konfirmasi} labelAksi="Void Log" />
    <AlertDialog open={!!dialog && dialog !== "void"} onOpenChange={(open) => { if (!open && !sibuk) setDialog(undefined); }}>
      <AlertDialogContent>
        <AlertDialogTitle>{dialog === "selesai" ? "Selesaikan Log " + log?.nomor + "?" :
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
        {(dialog === "masak" || dialog === "packing") && <InfoTelatInput hasil={infoTelat} />}
        <AlertDialogFooter><AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel>
          <AlertDialogAction disabled={sibuk || dialog === "selesai" && waste.diAtas && !log?.masak.catatan && !log?.packing.some((v) => v.catatan) && !catatanSelesai.trim()}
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
