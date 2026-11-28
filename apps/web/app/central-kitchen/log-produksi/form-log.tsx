"use client";

import { useState } from "react";
import { formatNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { KartuCatatan, kartuIsian } from "../_bersama/kartu-catatan";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { Status } from "../_bersama/status";
import { formHalaman, tombolUtamaHP } from "../_bersama/tabel";
import { Angka, Isian, jumlahSatuan, Kembali, LencanaPrototipe, opsi, Pesan, Pilih, TabelProduksi } from "../rencana-produksi/tampilan";
import { baseline, waste } from "./aturan";
import { bahan, cariProduk, hasilQC, pic, prioritas, produksi, tahap } from "./contoh";
import { desimal, tanggalID, type IsianLog, type Log } from "./sesi";

export function FormLog({ edit, logs, riwayat, kembali, simpan }: {
  edit: { isian: IsianLog; log?: Log; asal?: Log; urgent?: boolean };
  logs: readonly Log[];
  riwayat: readonly Log[];
  kembali: () => void;
  simpan: (isian: IsianLog, status: Log["status"]) => string | void;
}) {
  const [form, setForm] = useState(edit.isian);
  const [galat, setGalat] = useState("");
  const [konfirmasi, setKonfirmasi] = useState(false);
  const p = cariProduk(form.produk);
  const packing = !!edit.asal;
  const tersimpan = edit.log?.status === "Tersimpan";
  const jumlahBatch = desimal(form.batch);
  const real = desimal(form.hasil);
  const jumlahPacking = desimal(form.packing);
  const jumlahGagal = desimal(form.gagal);
  const satuan = p?.satuan ?? "";
  const hasilOlah = packing ? desimal(edit.asal!.isian.hasil) : real;
  const totalPacking = riwayat.reduce((n, l) => n + (desimal(l.isian.packing) ?? 0), 0);
  const riwayatHasil = logs.filter((l) => l.status === "Tersimpan" && !l.asal && l.id !== edit.log?.id &&
    l.isian.produk === form.produk && l.isian.tanggal <= form.tanggal)
    .sort((a, b) => b.isian.tanggal.localeCompare(a.isian.tanggal) || b.id.localeCompare(a.id))
    .map((l) => ({
      hasil: desimal(l.isian.hasil) ?? 0, batch: desimal(l.isian.batch) ?? 0,
      lolos: l.isian.qcOlah === "Lolos" && l.isian.qcPacking !== "Tidak Lolos", sesuai: l.isian.sesuai === "Ya",
    }));
  const acuan = baseline([...riwayatHasil, ...(p?.riwayat ?? [])], p?.realAwal, p?.standar);
  const hitung = real !== undefined && jumlahBatch ? waste(real, jumlahBatch, acuan?.nilai, p?.standar) : undefined;
  const timbang = p?.resep?.filter((r) => r.timbang) ?? [];
  const catatanWajib = (!packing && form.sesuai === "Tidak") || form.qcOlah === "Tidak Lolos" || form.qcPacking === "Tidak Lolos";
  const perluPacking = packing || ["Packing", "QC", "Selesai"].includes(form.tahap) || !!form.packing || !!form.qcPacking;
  const judulBagian = packing ? "Lanjutan Packing" : edit.urgent ? "Produk di Luar Rencana" : "Hasil Produksi";

  function ubah<K extends keyof IsianLog>(k: K, nilai: IsianLog[K]) {
    setForm((f) => ({ ...f, [k]: nilai }));
    setGalat("");
  }

  function periksa(final: boolean) {
    if (!p || !form.tanggal || !jumlahBatch || jumlahBatch < 1)
      return "Pilih produk dan tanggal, lalu isi batch minimal 1.";
    if (edit.asal && form.tanggal <= edit.asal.isian.tanggal)
      return "Tanggal packing harus sesudah tanggal olah.";
    if (!final) return "";
    if (!form.tahap) return "Pilih status produksi.";
    if (!packing && (real === undefined || !form.qcOlah || !form.sesuai))
      return "Isi hasil real, QC Olah, dan Sesuai Resep.";
    if (perluPacking && (!jumlahPacking || (hasilOlah !== undefined && jumlahPacking + totalPacking > hasilOlah)))
      return "Isi hasil packing lebih dari 0 dan pastikan total tidak melebihi hasil olah.";
    if (packing && !form.qcPacking) return "Pilih QC Packing.";
    if (!packing && form.qcOlah !== "Tidak Lolos" && ["QC", "Selesai"].includes(form.tahap) && !form.qcPacking)
      return "Pilih QC Packing sebelum menyelesaikan tahap QC.";
    if (form.qcPacking === "Tidak Lolos" && (!jumlahGagal || !jumlahPacking || jumlahGagal > jumlahPacking))
      return "Jumlah Tidak Lolos harus lebih dari 0 dan tidak melebihi hasil packing.";
    if (catatanWajib && !form.catatan.trim()) return "Isi Catatan jika resep tidak sesuai atau QC Tidak Lolos.";
    return "";
  }

  function kirim(final: boolean) {
    const masalah = periksa(final);
    if (masalah) return setGalat(masalah);
    if (final) setKonfirmasi(true);
    else setGalat(simpan(form, "Draf") ?? "");
  }

  const pilih = (id: keyof IsianLog, label: string, pilihannya: string[]) => <Isian id={id} label={label}>
    <Pilih id={id} label={label} nilai={String(form[id])} ubah={(v) => ubah(id, v)} pilihan={opsi(pilihannya)} />
  </Isian>;
  const angkaLabel = (label: string, jumlah?: number) => jumlah === undefined ? "—" : jumlahSatuan(jumlah, label);

  return <section className={formHalaman}>
    <LencanaPrototipe />
    <KepalaDetail judul="Log Produksi" status={edit.log?.status ?? "Draf"} identitas={edit.log?.id ?? nomorOtomatis}
      kembali={<Kembali href="/central-kitchen/log-produksi/" judul="Log Produksi" aksi={kembali} />} />
    {galat && <Pesan jenis="galat">{galat}</Pesan>}
    <Card className={kartuIsian}>
      <h2 className="font-semibold">{judulBagian}</h2>
      {p && <p className="text-sm font-medium">{p.nama}{!packing ? " · Resep v" + p.versi : ""}</p>}
      {edit.asal && <p className="text-sm text-muted-foreground">
        Olah {tanggalID(edit.asal.isian.tanggal)} · {angkaLabel(satuan, hasilOlah)} · {form.batch} batch
      </p>}
      {tersimpan && <p className="text-sm text-muted-foreground">Perubahan disimpan ke log yang sama.</p>}
      <div className="grid gap-3 md:grid-cols-3">
        <Isian id="tanggal-form-log" label={packing ? "Tanggal Packing" : "Tanggal Produksi"}>
          <PilihTanggal id="tanggal-form-log" nilai={form.tanggal} ubah={(v) => ubah("tanggal", v)}
            disabled={!packing && (!edit.urgent || !!edit.log)} />
        </Isian>
        {edit.urgent && !edit.log && <Isian id="produk-log" label="Produk">
          <Pilih id="produk-log" label="Produk" nilai={form.produk}
            pilihan={produksi.map((p) => ({ value: p.id, label: p.nama }))}
            ubah={(produk) => setForm((f) => ({ ...f, produk, timbang: {} }))} />
        </Isian>}
        <Isian id="batch-log" label="Jumlah Batch">
          <Angka id="batch-log" label="Jumlah Batch" nilai={form.batch} ubah={(v) => ubah("batch", v)} disabled={packing} />
        </Isian>
        {edit.urgent && !edit.log && <>{pilih("pic", "PIC", pic)}{pilih("prioritas", "Prioritas", prioritas)}</>}
        {!packing && <>
          <Isian id="hasil-real" label={"Hasil Real" + (satuan ? " (" + satuan + ")" : "")}>
            <Angka id="hasil-real" label="Hasil Real" nilai={form.hasil} ubah={(v) => ubah("hasil", v)} />
          </Isian>
          {pilih("sesuai", "Sesuai Resep", ["Ya", "Tidak"])}
          {pilih("qcOlah", "QC Olah", hasilQC)}
        </>}
        {pilih("tahap", "Status Produksi", tahap)}
      </div>
    </Card>

    {!packing && timbang.length > 0 && <Card className={kartuIsian}>
      <h2 className="font-semibold">Ditimbang Proses</h2>
      <TabelProduksi nama="Ditimbang Proses" kolom={["Bahan", "Berat Sebelum", "Berat Sesudah", "Susut Aktual"]}
        angka={["Berat Sebelum", "Berat Sesudah", "Susut Aktual"]} baris={timbang.map(({ bahan: id }) => {
          const item = bahan[id];
          const berat = form.timbang[id] ?? { sebelum: "", sesudah: "" };
          const sebelum = desimal(berat.sebelum);
          const sesudah = desimal(berat.sesudah);
          function isi(k: "sebelum" | "sesudah", v: string) { ubah("timbang", { ...form.timbang, [id]: { ...berat, [k]: v } }); }
          return { id, nilai: [
            item.nama,
            <div key="sebelum" className="min-w-24"><Angka label={"Berat Sebelum " + item.nama} nilai={berat.sebelum} ubah={(v) => isi("sebelum", v)} /></div>,
            <div key="sesudah" className="min-w-24"><Angka label={"Berat Sesudah " + item.nama} nilai={berat.sesudah} ubah={(v) => isi("sesudah", v)} /></div>,
            sebelum && sesudah !== undefined ? formatNumber((sebelum - sesudah) / sebelum * 100) + "%" : "—",
          ] };
        })} />
    </Card>}

    {packing && <Card className={kartuIsian}>
      <h2 className="font-semibold">Packing yang Sudah Tercatat</h2>
      {riwayat.length ? <TabelProduksi nama="Riwayat Packing" kolom={["Tanggal", "Hasil Packing", "Status"]}
        angka={["Hasil Packing"]} baris={riwayat.map((l) => ({ id: l.id, nilai: [
          tanggalID(l.isian.tanggal), angkaLabel(satuan, desimal(l.isian.packing)), <Status key="status" nilai={l.isian.tahap} />,
        ] }))} /> : <p className="text-sm text-muted-foreground">Belum ada packing tersimpan.</p>}
      <p className="text-sm">Total packing sebelumnya: {jumlahSatuan(totalPacking, satuan)}.</p>
    </Card>}

    <Card className={kartuIsian}>
      <h2 className="font-semibold">{packing ? "Packing Hari Ini" : "Packing dan QC"}</h2>
      <div className="grid gap-3 md:grid-cols-3">
        <Isian id="hasil-packing" label={"Hasil Packing" + (satuan ? " (" + satuan + ")" : "")}>
          <Angka id="hasil-packing" label="Hasil Packing" nilai={form.packing}
            ubah={(v) => setForm((f) => ({ ...f, packing: v, gagal: f.gagal === f.packing ? v : f.gagal }))} />
        </Isian>
        <Isian id="qc-packing" label="QC Packing">
          <Pilih id="qc-packing" label="QC Packing" nilai={form.qcPacking} pilihan={opsi(hasilQC)}
            ubah={(v) => setForm((f) => ({ ...f, qcPacking: v, gagal: v === "Tidak Lolos" ? f.gagal || f.packing : "" }))} />
        </Isian>
        {form.qcPacking === "Tidak Lolos" && <Isian id="jumlah-gagal" label="Jumlah Tidak Lolos">
          <Angka id="jumlah-gagal" label="Jumlah Tidak Lolos" nilai={form.gagal} ubah={(v) => ubah("gagal", v)} />
        </Isian>}
      </div>
    </Card>

    <Card className={kartuIsian}>
      <h2 className="font-semibold">Perhitungan Hasil</h2>
      {packing ? <div className="grid gap-1 text-sm">
        <p>Waste Packing Kumulatif</p>
        <strong>{hasilOlah ? jumlahSatuan(hasilOlah - totalPacking - (jumlahPacking ?? 0), satuan) + " · " +
          formatNumber((hasilOlah - totalPacking - (jumlahPacking ?? 0)) / hasilOlah * 100) + "%" : "—"}</strong>
        <p className="text-muted-foreground">Sementara sampai status packing Selesai.</p>
      </div> : <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div><dt className="text-muted-foreground">Baseline</dt><dd className="font-semibold">
          {acuan ? acuan.sumber + " · " + jumlahSatuan(acuan.nilai, satuan) + "/batch" : "—"}
        </dd></div>
        <div><dt className="text-muted-foreground">Selisih Standar</dt><dd className="font-semibold">
          {hitung?.selisihStandar !== undefined && hitung.selisihStandar > 0 ? "+" : ""}{angkaLabel(satuan, hitung?.selisihStandar)}
        </dd></div>
        <div><dt className="text-muted-foreground">Waste</dt><dd className="flex flex-wrap items-center gap-2 font-semibold">
          {angkaLabel(satuan, hitung?.waste)}{hitung?.persen !== undefined && <>
            {" · "}{formatNumber(hitung.persen)}%
            <span className={"rounded-full px-2 py-0.5 text-xs " + (hitung.persen < 0 ?
              "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200" :
              hitung.persen > 5 ? "bg-warning text-warning-foreground" : "bg-success text-success-foreground")}>
              {hitung.persen < 0 ? "Di Atas Baseline" : hitung.persen > 5 ? "Di Atas Ambang" : "Dalam Ambang"}
            </span>
          </>}
        </dd></div>
      </dl>}
    </Card>
    <KartuCatatan value={form.catatan} onChange={(e) => ubah("catatan", e.target.value)}
      aria-required={catatanWajib} placeholder={catatanWajib ? "Wajib karena resep atau QC." : "Masukkan catatan"} />
    <div className="flex flex-wrap justify-end gap-2">
      {!tersimpan && <Button variant="outline" className={tombolUtamaHP} onClick={() => kirim(false)}>Simpan Draf</Button>}
      <Button className={tombolUtamaHP} onClick={() => kirim(true)}>{tersimpan ? "Simpan Perubahan" : "Simpan Final"}</Button>
    </div>
    <AlertDialog open={konfirmasi} onOpenChange={setKonfirmasi}>
      <AlertDialogContent>
        <AlertDialogTitle>{tersimpan ? "Simpan Perubahan?" : "Simpan Final?"}</AlertDialogTitle>
        <AlertDialogDescription>{packing ? "Hasil packing akan dicatat sebagai bagian dari log olah."
          : "Log akan dicatat dan pratinjau bahan berkurang akan ditampilkan."}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction onClick={() => { setKonfirmasi(false); setGalat(simpan(form, "Tersimpan") ?? ""); }}>Ya, Simpan</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}
