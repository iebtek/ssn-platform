"use client";

import { DialogHapus } from "../_bersama/dialog-konfirmasi";

import { useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { aktifkanVersiAcuan, alasanHapusAcuan, formatNumber, nilaiResepAcuan, validasiResepAcuan } from "@ssn/domain";
import { useAkses } from "../../masuk/sesi";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AksiBaris } from "../_bersama/aksi-baris";
import { ProductFilter } from "../_bersama/filter";
import { PesanInduk } from "../_bersama/induk";
import { Status } from "../_bersama/status";
import { TeksSel } from "../_bersama/tabel-dasar";
import { judulHalaman, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { hariIni } from "../_bersama/tanggal-ck";
import { DetailResep } from "./detail";
import { cariNama, namaBersih, tandaPrototipe, UmpanAcuan } from "./form";
import { sumberContoh } from "./contoh";
import { hapusProduk, produkPernahDipakai, simpanProduk, useDaftarPacking, useDaftarProduk, useKategoriProduk } from "./data-acuan";
import { ambilDraf, type Produk, type Versi } from "./resep";
import { CetakResep } from "./cetak";

const judul = "Acuan Produksi";
const kolom = ["Nama", "Jenis", "Versi aktif", "Hasil standar", "Draf"];
type Detail = { produk: Produk; versi: Versi; edit: boolean };

export default function AcuanProduksi() {
  const akses = useAkses();
  const bolehAktifkan = akses.status === "aktif" && (akses.peran === "owner" || akses.peran === "manager");
  const packing = useDaftarPacking();
  const semuaProduk = useDaftarProduk();
  const produk = semuaProduk.filter((item) => !item.terhapus);
  const kategori = useKategoriProduk().map((item) => ({
    ...item, dipakai: semuaProduk.filter((p) => p.kategoriId === item.id).length,
  }));
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [jenis, setJenis] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [filterDraf, setFilterDraf] = useState<string[]>([]);
  const [detail, setDetail] = useState<Detail>();
  const [cetak, setCetak] = useState(false);
  const [dialog, setDialog] = useState<"aktif" | "hapus-draf">();
  const [calonHapus, setCalonHapus] = useState<string>();
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [galatDialog, setGalatDialog] = useState("");

  function buka(produk?: Produk, versi?: Versi, edit = false) {
    setDetail(produk && versi ? { produk, versi, edit } : undefined);
    setCetak(false);
    setGalat("");
    setPesan("");
  }
  function masukEdit(item: Produk) {
    const draf = ambilDraf(item);
    const denganDraf = item.versi.includes(draf) ? item : { ...item, versi: [...item.versi, draf] };
    buka(denganDraf, draf, true);
  }
  function bukaDialog(jenis: NonNullable<typeof dialog>) {
    setGalatDialog("");
    setDialog(jenis);
  }
  function validasiNama(nama: string, id?: string) {
    if (!namaBersih(nama) || nama.length > 30) throw new Error("Isi nama produk maksimal 30 karakter.");
    if (produk.some((p) => p.id !== id && namaBersih(p.nama) === namaBersih(nama))) throw new Error("Nama produk sudah ada.");
  }
  function buat() {
    if (!bolehAktifkan) return;
    const baru: Produk = { id: crypto.randomUUID(), kode: "", nama: "", kategoriId: "", jenis: "Produk", satuan: "", aktif: true, versi: [] };
    const draf = { ...ambilDraf(baru), hasil: Number.NaN };
    buka({ ...baru, versi: [draf] }, draf, true);
  }
  function simpan(final: boolean) {
    if (!detail?.edit || (final && !bolehAktifkan)) return;
    setGalat("");
    setPesan("");
    setGalatDialog("");
    const item = detail.produk;
    const versi = item.jenis === "Sub Produk" ? { ...detail.versi, kemasan: [] } : detail.versi;
    try {
      const nama = item.nama.trim().replace(/\s+/g, " ");
      const satuan = item.satuan.trim();
      validasiNama(nama, item.id);
      if (!satuan || satuan.length > 15) throw new Error("Isi satuan hasil maksimal 15 karakter.");
      if (item.kategoriId && !kategori.some((k) => k.id === item.kategoriId)) throw new Error("Pilih kategori yang masih tersedia.");
      const aktivasi = final ? aktifkanVersiAcuan({ ...item, satuan }, versi, alasan, hariIni(), produk, packing, sumberContoh) : null;
      if (!aktivasi) {
        validasiResepAcuan(item.jenis, versi);
        nilaiResepAcuan({ ...item, satuan }, versi, produk, sumberContoh);
      }
      const terbaru = aktivasi?.aktif ?? versi;
      const kode = item.kode || "AP-" + String(Math.max(0, ...semuaProduk.map((p) => Number(p.kode.slice(3)))) + 1).padStart(3, "0");
      const tersimpan: Produk = {
        ...item, kode, nama, satuan,
        versi: aktivasi?.versi ?? item.versi.map((v) => v.nomor === versi.nomor ? terbaru : v),
      };
      simpanProduk(tersimpan);
      buka(tersimpan, terbaru);
      setDialog(undefined);
      setPesan(aktivasi ? ["Versi " + versi.nomor + " berhasil diaktifkan.", aktivasi.peringatan].filter(Boolean).join(" ")
        : "Draf versi " + versi.nomor + " tersimpan.");
    } catch (error) {
      const teks = error instanceof Error ? error.message : "Resep gagal disimpan.";
      if (final) setGalatDialog(teks);
      else setGalat(teks);
    }
  }
  function hapusDraf() {
    if (detail?.versi.status !== "Draf") return;
    const asal = produk.find(({ id }) => id === detail.produk.id);
    if (!asal) return;
    const sisa = asal.versi.filter((v) => v.status !== "Draf");
    simpanProduk({ ...asal, versi: sisa });
    buka();
    setDialog(undefined);
    setPesan("Draf berhasil dihapus.");
  }

  const sasaranHapus = produk.find(({ id }) => id === calonHapus);
  const dipakai = sasaranHapus && alasanHapusAcuan("Produk", produkPernahDipakai(sasaranHapus.id, semuaProduk));
  function selesaikanHapus() {
    if (!bolehAktifkan || !sasaranHapus) return;
    if (dipakai) {
      const nonaktif = { ...sasaranHapus, aktif: false };
      simpanProduk(nonaktif);
      if (detail) buka(nonaktif, detail.versi);
      setPesan("Produk berhasil dinonaktifkan.");
    } else {
      if (!hapusProduk(sasaranHapus.id)) return;
      buka();
      setPesan("Produk berhasil dihapus.");
    }
    setCalonHapus(undefined);
  }
  const namaSumber = new Map([...sumberContoh, ...produk].map(({ id, nama }) => [id, nama]));
  const daftar = produk.flatMap((p) => {
    const aktif = p.versi.find((v) => v.status === "Aktif");
    const draf = p.versi.find((v) => v.status === "Draf");
    if (jenis.length && !jenis.includes(p.jenis)) return [];
    if (status.length && !status.includes(p.aktif ? "Aktif" : "Nonaktif")) return [];
    if (filterDraf.length && !filterDraf.includes(draf ? "Ada draf" : "Tanpa draf")) return [];
    const tampil = aktif ?? draf;
    const semuaNama = p.versi.filter((v) => v.status !== "Diganti").flatMap((v) => v.baris.map(({ id }) => namaSumber.get(id) ?? ""));
    if (!cariNama([p.nama, ...semuaNama].join(" ")).includes(cariNama(cari))) return [];
    return [{
      id: p.id,
      sel: [<TeksSel key="nama" className="max-sm:max-w-36">{p.nama}</TeksSel>, p.jenis,
        aktif ? <span key="aktif" className="inline-flex items-center gap-2 whitespace-nowrap"><Status nilai={p.aktif ? "Aktif" : "Nonaktif"} /> Versi {aktif.nomor}</span> : "—",
        <span key="hasil" className="inline-block min-w-28 whitespace-nowrap">{tampil ? formatNumber(tampil.hasil) + " " + p.satuan : "—"}</span>,
        <span key="draf" data-acuan-draf className="flex min-w-24 items-center justify-center whitespace-nowrap">{draf ? <Status nilai="Draf" /> : "—"}</span>],
      aksi: <AksiBaris nama={p.nama} jumlahMaks={2} tindakan={[
        ...(tampil ? [{ nama: "Lihat", ikon: Eye, jalankan: () => buka(p, tampil) }] : []),
        ...(!tampil && bolehAktifkan ? [{ nama: "Hapus", ikon: Trash2, jalankan: () => setCalonHapus(p.id) }] : []),
        { nama: "Ubah", ikon: Pencil, jalankan: () => masukEdit(p) },
      ]} />,
    }];
  });

  if (detail && cetak) return <CetakResep produk={detail.produk} versi={detail.versi} semua={produk} packing={packing}
    kategori={kategori.find((k) => k.id === detail.produk.kategoriId)?.nama} kembali={() => setCetak(false)} />;
  const drafTersimpan = detail?.versi.status === "Draf" && produk.some((p) => p.id === detail.produk.id &&
    p.versi.some((v) => v.status === "Draf" && v.nomor === detail.versi.nomor));
  const versiPertama = detail?.versi.nomor === 1 && detail.produk.versi.every((versi) => versi.status === "Draf");
  const umpan = <UmpanAcuan galat={galat} pesan={pesan} />;
  return <div className="flex min-w-0 flex-1 flex-col gap-4">
    {detail ? <DetailResep key={detail.produk.id + ":" + detail.versi.nomor + ":" + detail.edit} {...detail} semua={produk} packing={packing} kategori={kategori} umpan={umpan}
      kembali={() => buka()} bukaVersi={(versi) => buka(produk.find(({ id }) => id === detail.produk.id), versi)}
      ubahProduk={(patch) => setDetail((asal) => asal && { ...asal, produk: { ...asal.produk, ...patch } })}
      ubahVersi={(patch) => setDetail((asal) => asal && { ...asal, versi: { ...asal.versi, ...patch } })}
      aksi={<>
        {drafTersimpan && <Button className={tombolUtamaHP + " text-red-900 dark:text-red-200"} variant="outline" onClick={() => bukaDialog("hapus-draf")}>Hapus</Button>}
        {!detail.edit && detail.versi.status === "Aktif" && bolehAktifkan && <Button
          className={tombolUtamaHP + " text-red-900 dark:text-red-200"} variant="outline" onClick={() => setCalonHapus(detail.produk.id)}>Hapus</Button>}
        {detail.produk.kode && <Button className={tombolUtamaHP} variant="outline" onClick={() => setCetak(true)}>Cetak kartu resep</Button>}
        {detail.edit
          ? <Button className={tombolUtamaHP} variant={bolehAktifkan ? "outline" : "default"} onClick={() => simpan(false)}>Simpan Draf</Button>
          : detail.versi.status !== "Diganti" && <Button className={tombolUtamaHP} onClick={() => masukEdit(detail.produk)}>Ubah</Button>}
        {detail.edit && bolehAktifkan && <Button className={tombolUtamaHP} onClick={() => {
          setAlasan(versiPertama ? "Versi pertama" : "");
          bukaDialog("aktif");
        }}>Aktifkan</Button>}
      </>} /> : <section className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">{tandaPrototipe}<h1 className={judulHalaman}>{judul}</h1></div>
        {bolehAktifkan && <Button className={tombolUtamaHP} onClick={buat}><Plus />Acuan Baru</Button>}
      </div>
      {umpan}
      <div className="contents [&_table:has([data-acuan-draf])_thead_th:nth-last-child(2)]:text-center max-sm:[&_tr>*:last-child]:static">
        <TabelCK judul={judul} kolom={kolom} kolomAngka={["Hasil standar"]} rows={daftar}
        toolbar={<>
          <ProductFilter label="Jenis" values={["Produk", "Sub Produk"]} selected={jenis}
            onChange={(v) => { setJenis(v); setHalaman(1); }} />
          <ProductFilter label="Status" values={["Aktif", "Nonaktif"]} selected={status}
            onChange={(v) => { setStatus(v); setHalaman(1); }} />
          <ProductFilter label="Draf" values={["Ada draf", "Tanpa draf"]} selected={filterDraf}
            onChange={(v) => { setFilterDraf(v); setHalaman(1); }} />
        </>}
        page={halaman} setPage={setHalaman} aksi
        cari={<Input type="search" aria-label="Cari produk atau bahan" placeholder="Cari produk atau bahan"
          className="min-w-0 md:max-w-sm" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />} />
      </div>
    </section>}
    {dialog === "hapus-draf" && <DialogHapus open nama="draf"
      deskripsi="Versi draf dihapus. Produk dan versi lain tetap tersimpan."
      tutup={() => setDialog(undefined)} konfirmasi={hapusDraf} labelAksi="Hapus draf">
      {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
    </DialogHapus>}
    {dialog === "aktif" && <Dialog open onOpenChange={(buka) => { if (!buka) setDialog(undefined); }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Aktifkan resep</DialogTitle>
          <DialogDescription>{versiPertama ? "Acuan akan disimpan sebagai versi Aktif pertama."
              : "Versi Aktif sebelumnya akan menjadi Diganti."}</DialogDescription>
        </DialogHeader>
        {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
        <Field>
          <FieldLabel htmlFor="acuan-alasan">Alasan perubahan</FieldLabel>
          <Textarea id="acuan-alasan" rows={4} value={alasan} onChange={(e) => setAlasan(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialog(undefined)}>Batal</Button>
          <Button className={tombolUtamaHP} onClick={() => simpan(true)}>Aktifkan versi</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
    {sasaranHapus && <DialogHapus open nama="produk" tertolak={!!dipakai}
      deskripsi={dipakai
        ? sasaranHapus.nama + " tidak bisa dihapus karena sudah pernah dipakai." +
          (sasaranHapus.aktif ? " Nonaktifkan untuk mempertahankan riwayat dan stok." : " Produk sudah nonaktif.")
        : sasaranHapus.nama + " dan semua versi resepnya akan dihapus."}
      tindakanTertolak={sasaranHapus.aktif && <Button variant="outline" onClick={selesaikanHapus}>Nonaktifkan</Button>}
      tutup={() => setCalonHapus(undefined)} konfirmasi={selesaikanHapus} labelAksi="Hapus produk" />}
  </div>;
}
