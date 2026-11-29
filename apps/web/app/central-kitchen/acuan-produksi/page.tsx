"use client";

import { useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { useAkses } from "../../masuk/sesi";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AksiBaris } from "../_bersama/aksi-baris";
import { PesanInduk } from "../_bersama/induk";
import { Status } from "../_bersama/status";
import { TeksSel } from "../_bersama/tabel-dasar";
import { judulHalaman, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { hariIni } from "../_bersama/tanggal-ck";
import { DetailResep } from "./detail";
import { cariNama, namaBersih, tandaPrototipe, UmpanAcuan } from "./form";
import { bahanContoh, sumberContoh } from "./contoh";
import { hapusProduk, produkPernahDipakai, simpanProduk, useDaftarPacking, useDaftarProduk, useKategoriProduk } from "./data-acuan";
import { ambilDraf, bekukanHarga, nilaiResep, type Produk, type Versi } from "./resep";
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
      const alasanBersih = alasan.trim();
      validasiNama(nama, item.id);
      if (!satuan || satuan.length > 15) throw new Error("Isi satuan hasil maksimal 15 karakter.");
      if (item.kategoriId && !kategori.some((k) => k.id === item.kategoriId)) throw new Error("Pilih kategori yang masih tersedia.");
      if (item.jenis === "Produk" && !versi.kemasan.length) throw new Error("Produk wajib memiliki minimal satu Kemasan jual.");
      if (final && !alasanBersih) throw new Error("Isi alasan perubahan sebelum mengaktifkan resep.");
      if (!(versi.hasil > 0) || !(versi.addCost >= 0) || !(versi.toleransi >= 0 && versi.toleransi <= 100))
        throw new Error("Isi satuan hasil, hasil standar lebih dari nol, biaya tambahan, dan toleransi 0–100%.");
      if (final && !versi.baris.length) throw new Error("Pilih setidaknya satu bahan atau produk sumber.");
      const jumlah = [...versi.baris.map((b) => b.takaran), ...versi.kemasan.map((k) => k.isi)];
      if (jumlah.some((n) => !Number.isFinite(n) || n < 0 || (final && n === 0)))
        throw new Error(final ? "Isi semua takaran dan isi per kemasan lebih dari nol." : "Isi takaran dan isi per kemasan dengan angka nol atau lebih.");
      const { tanpaHarga, harga } = nilaiResep(item, versi, produk, sumberContoh);
      if (final && tanpaHarga.length) throw new Error("Harga belum lengkap " + tanpaHarga.join(", ") + ".");
      const tanggal = hariIni();
      const terbaru: Versi = final ? {
        ...versi, status: "Aktif", jenis: item.jenis, dari: tanggal, alasan: alasanBersih,
        hargaAktivasi: bekukanHarga(satuan, harga, versi.kemasan, packing, bahanContoh),
      } : versi;
      const kode = item.kode || "AP-" + String(Math.max(0, ...semuaProduk.map((p) => Number(p.kode.slice(3)))) + 1).padStart(3, "0");
      const tersimpan: Produk = {
        ...item, kode, nama, satuan,
        versi: item.versi.map((v) => v.nomor === versi.nomor ? terbaru
          : final && v.status === "Aktif" ? { ...v, status: "Diganti", sampai: tanggal } : v),
      };
      simpanProduk(tersimpan);
      buka(tersimpan, terbaru);
      setDialog(undefined);
      setPesan(final ? "Versi " + versi.nomor + " berhasil diaktifkan." : "Draf versi " + versi.nomor + " tersimpan.");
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
  const dipakai = sasaranHapus && produkPernahDipakai(sasaranHapus.id, semuaProduk);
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
        <TabelCK judul={judul} kolom={kolom} kolomAngka={["Hasil standar"]} rows={daftar} toolbar={null}
        page={halaman} setPage={setHalaman} aksi
        cari={<Input type="search" aria-label="Cari produk atau bahan" placeholder="Cari produk atau bahan"
          className="min-w-0 md:max-w-sm" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />} />
      </div>
    </section>}
    {dialog && <Dialog open onOpenChange={(buka) => { if (!buka) setDialog(undefined); }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{dialog === "aktif" ? "Aktifkan resep" : "Hapus draf"}</DialogTitle>
          <DialogDescription>{dialog === "hapus-draf" ? "Versi draf dihapus. Produk dan versi lain tetap tersimpan."
            : versiPertama ? "Acuan akan disimpan sebagai versi Aktif pertama."
              : "Versi Aktif sebelumnya akan menjadi Diganti."}</DialogDescription>
        </DialogHeader>
        {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
        {dialog === "aktif" && <Field>
          <FieldLabel htmlFor="acuan-alasan">Alasan perubahan</FieldLabel>
          <Textarea id="acuan-alasan" rows={4} value={alasan} onChange={(e) => setAlasan(e.target.value)} />
        </Field>}
        <DialogFooter className={dialog === "hapus-draf" ? "flex-row flex-wrap" : undefined}>
          {dialog === "hapus-draf" && <Button className={tombolUtamaHP + " mr-auto"} variant="destructive" onClick={hapusDraf}>Hapus draf</Button>}
          <Button variant="outline" className={dialog === "hapus-draf" ? tombolUtamaHP : undefined} onClick={() => setDialog(undefined)}>Batal</Button>
          {dialog === "aktif" && <Button className={tombolUtamaHP} onClick={() => simpan(true)}>Aktifkan versi</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>}
    {sasaranHapus && <Dialog open onOpenChange={(buka) => { if (!buka) setCalonHapus(undefined); }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{dipakai ? "Produk sudah dipakai" : "Hapus produk?"}</DialogTitle>
          <DialogDescription>{dipakai
            ? sasaranHapus.nama + " sudah dipakai. Nonaktifkan untuk mempertahankan riwayat dan stok."
            : sasaranHapus.nama + " dan semua versi resepnya akan dihapus."}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-row flex-wrap">
          {(!dipakai || sasaranHapus.aktif) && <Button className={tombolUtamaHP + " mr-auto"}
            variant={dipakai ? "outline" : "destructive"} onClick={selesaikanHapus}>{dipakai ? "Nonaktifkan" : "Hapus produk"}</Button>}
          <Button className={tombolUtamaHP} variant="outline" onClick={() => setCalonHapus(undefined)}>Batal</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
  </div>;
}
