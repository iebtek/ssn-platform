"use client";

import { useState } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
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
import { judulHalaman, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { hariIni } from "../_bersama/tanggal-ck";
import { DetailResep, satuanProduk } from "./detail";
import { Angka, cariNama, namaBersih, NamaIsian, PilihIsian, tandaPrototipe } from "./form";
import { bahanContoh, produkContoh, sumberContoh } from "./contoh";
import { useDaftarPacking } from "./packing";
import { ambilDraf, bekukanHarga, nilaiResep, type Produk, type Versi } from "./resep";
import { CetakResep } from "./cetak";

const judul = "Acuan Produksi";
const kolom = ["Nama", "Ringkasan bahan", "Versi aktif", "Hasil standar", "Draf"];
type Detail = { produk: Produk; versi: Versi; edit: boolean };

export default function AcuanProduksi() {
  const akses = useAkses();
  const bolehAktifkan = akses.status === "aktif" && (akses.peran === "owner" || akses.peran === "manager");
  const packing = useDaftarPacking();
  const [produk, setProduk] = useState(produkContoh);
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [detail, setDetail] = useState<Detail>();
  const [cetak, setCetak] = useState(false);
  const [dialog, setDialog] = useState<"baru" | "aktif" | "hapus">();
  const [namaBaru, setNamaBaru] = useState("");
  const [satuanBaru, setSatuanBaru] = useState("");
  const [hasilBaru, setHasilBaru] = useState(Number.NaN);
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [galatDialog, setGalatDialog] = useState("");

  function simpanProduk(item: Produk) {
    setProduk((lama) => lama.some((p) => p.id === item.id) ? lama.map((p) => p.id === item.id ? item : p) : [...lama, item]);
  }
  function buka(produk?: Produk, versi?: Versi, edit = false) {
    setDetail(produk && versi ? { produk, versi, edit } : undefined);
    setCetak(false);
    setGalat("");
    setPesan("");
  }
  function masukEdit(item: Produk) {
    const draf = ambilDraf(item);
    const denganDraf = item.versi.includes(draf) ? item : { ...item, versi: [...item.versi, draf] };
    if (denganDraf !== item) simpanProduk(denganDraf);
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
    try {
      const nama = namaBaru.trim().replace(/\s+/g, " ");
      validasiNama(nama);
      if (!satuanBaru || !(hasilBaru > 0)) throw new Error("Isi satuan hasil dan hasil standar lebih dari nol.");
      const kode = "AP-" + String(Math.max(0, ...produk.map((p) => Number(p.kode.slice(3)))) + 1).padStart(3, "0");
      const baru = { id: crypto.randomUUID(), kode, nama, kategori: "", satuan: satuanBaru, aktif: true, versi: [] };
      const draf = { ...ambilDraf(baru), hasil: hasilBaru };
      const item = { ...baru, versi: [draf] };
      simpanProduk(item);
      buka(item, draf, true);
      setDialog(undefined);
      setPesan("Acuan baru dibuat sebagai Draf versi 1.");
    } catch (error) {
      if (error instanceof Error) setGalatDialog(error.message);
    }
  }
  function simpan(final: boolean) {
    if (!detail?.edit || (final && !bolehAktifkan)) return;
    setGalat("");
    setPesan("");
    setGalatDialog("");
    const item = detail.produk;
    const versi = detail.versi;
    try {
      const nama = item.nama.trim().replace(/\s+/g, " ");
      const alasanBersih = alasan.trim();
      validasiNama(nama, item.id);
      if (final && !alasanBersih) throw new Error("Isi alasan perubahan sebelum mengaktifkan resep.");
      if (!(versi.hasil > 0) || !(versi.addCost >= 0) || !(versi.toleransi >= 0 && versi.toleransi <= 100) || !item.satuan)
        throw new Error("Isi satuan hasil, hasil standar lebih dari nol, biaya tambahan, dan toleransi 0–100%.");
      if (final && !versi.baris.length) throw new Error("Pilih setidaknya satu bahan atau produk sumber.");
      if (versi.baris.some((b) => !(b.takaran > 0)) || versi.kemasan.some((k) => !(k.isi > 0)))
        throw new Error("Isi semua takaran dan isi per kemasan lebih dari nol.");
      const { tanpaHarga, harga } = nilaiResep(item, versi, produk, sumberContoh);
      if (final && tanpaHarga.length) throw new Error("Harga belum lengkap " + tanpaHarga.join(", ") + ".");
      const tanggal = hariIni();
      const terbaru: Versi = final ? {
        ...versi, status: "Aktif", dari: tanggal, alasan: alasanBersih,
        hargaAktivasi: bekukanHarga(item.satuan, harga, versi.kemasan, packing, bahanContoh),
      } : versi;
      const tersimpan: Produk = {
        ...item, nama, versi: item.versi.map((v) => v.nomor === versi.nomor ? terbaru
          : final && v.status === "Aktif" ? { ...v, status: "Diganti", sampai: tanggal } : v),
      };
      simpanProduk(tersimpan);
      buka(tersimpan, terbaru, !final);
      setDialog(undefined);
      setPesan(final ? "Versi " + versi.nomor + " berhasil diaktifkan." : "Draf versi " + versi.nomor + " tersimpan.");
    } catch (error) {
      const teks = error instanceof Error ? error.message : "Resep gagal disimpan.";
      if (final) setGalatDialog(teks);
      else setGalat(teks);
    }
  }
  function hapusDraf() {
    if (!detail?.edit) return;
    const asal = produk.find(({ id }) => id === detail.produk.id);
    if (!asal) return;
    const sisa = asal.versi.filter((v) => v.status !== "Draf");
    if (sisa.length) simpanProduk({ ...asal, versi: sisa });
    else setProduk((lama) => lama.filter(({ id }) => id !== asal.id));
    buka();
    setDialog(undefined);
    setPesan("Draf berhasil dihapus.");
  }

  const subProduk = new Set(produk.flatMap((p) => p.versi.filter((v) => v.status !== "Diganti")
    .flatMap(({ baris }) => baris.map(({ id }) => id))));
  const namaSumber = new Map([...sumberContoh, ...produk].map(({ id, nama }) => [id, nama]));
  const daftar = produk.flatMap((p) => {
    const aktif = p.versi.find((v) => v.status === "Aktif");
    const draf = p.versi.find((v) => v.status === "Draf");
    const tampil = aktif ?? draf;
    if (!tampil) return [];
    const nama = tampil.baris.flatMap(({ id }) => namaSumber.get(id) ?? []);
    const semuaNama = p.versi.filter((v) => v.status !== "Diganti").flatMap((v) => v.baris.map(({ id }) => namaSumber.get(id) ?? ""));
    if (!cariNama([p.nama, ...semuaNama].join(" ")).includes(cariNama(cari))) return [];
    const ringkasan = nama.slice(0, 2).join(", ") + (nama.length > 2 ? ", +" + (nama.length - 2) + " bahan" : "");
    return [{
      id: p.id,
      sel: [subProduk.has(p.id) ? <span key="sub" className="grid gap-0.5"><span>{p.nama}</span><span className="text-xs text-muted-foreground">Sub Produk</span></span> : p.nama,
        <span key="ringkasan" title={nama.join(", ")}>{ringkasan || "—"}</span>,
        aktif ? <span key="aktif" className="inline-flex items-center gap-2"><Status nilai={p.aktif ? "Aktif" : "Nonaktif"} /> Versi {aktif.nomor}</span> : "—",
        formatNumber(tampil.hasil) + " " + p.satuan, draf ? <Status key="draf" nilai="Draf" /> : "—"],
      aksi: <AksiBaris nama={p.nama} jumlahMaks={2} tindakan={[
        { nama: "Lihat", ikon: Eye, jalankan: () => buka(p, tampil) },
        { nama: "Ubah", ikon: Pencil, jalankan: () => masukEdit(p) },
      ]} />,
    }];
  });

  if (detail && cetak) return <CetakResep produk={detail.produk} versi={detail.versi} semua={produk} packing={packing} kembali={() => setCetak(false)} />;
  return <div className="flex min-w-0 flex-1 flex-col gap-4">
    {(galat || pesan) && <PesanInduk gagal={!!galat}>{galat || pesan}</PesanInduk>}
    {detail ? <DetailResep key={detail.produk.id + ":" + detail.versi.nomor + ":" + detail.edit} {...detail} semua={produk} packing={packing}
      kembali={() => buka()} bukaVersi={(versi) => buka(produk.find(({ id }) => id === detail.produk.id), versi)}
      ubahProduk={(patch) => setDetail((asal) => asal && { ...asal, produk: { ...asal.produk, ...patch } })}
      ubahVersi={(patch) => setDetail((asal) => asal && { ...asal, versi: { ...asal.versi, ...patch } })}
      aksi={<>
        {detail.edit && <Button className={tombolUtamaHP + " text-red-900 dark:text-red-200"} variant="outline" onClick={() => bukaDialog("hapus")}>Hapus</Button>}
        <Button className={tombolUtamaHP} variant="outline" onClick={() => setCetak(true)}>Cetak kartu resep</Button>
        {detail.edit
          ? <Button className={tombolUtamaHP} variant={bolehAktifkan ? "outline" : "default"} onClick={() => simpan(false)}>Simpan Draf</Button>
          : detail.versi.status !== "Diganti" && <Button className={tombolUtamaHP} onClick={() => masukEdit(detail.produk)}>Ubah</Button>}
        {detail.edit && bolehAktifkan && <Button className={tombolUtamaHP} onClick={() => { setAlasan(""); bukaDialog("aktif"); }}>Aktifkan</Button>}
      </>} /> : <section className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">{tandaPrototipe}<h1 className={judulHalaman}>{judul}</h1></div>
        {bolehAktifkan && <Button className={tombolUtamaHP} onClick={() => {
          setNamaBaru(""); setSatuanBaru(""); setHasilBaru(Number.NaN); bukaDialog("baru");
        }}><Plus />Acuan Baru</Button>}
      </div>
      <TabelCK judul={judul} kolom={kolom} kolomAngka={["Hasil standar"]} rows={daftar} toolbar={null}
        page={halaman} setPage={setHalaman} aksi
        cari={<Input type="search" aria-label="Cari produk atau bahan" placeholder="Cari produk atau bahan"
          className="min-w-0 md:max-w-sm" value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />} />
    </section>}
    {dialog && <Dialog open onOpenChange={(buka) => { if (!buka) setDialog(undefined); }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{dialog === "baru" ? "Acuan Baru" : dialog === "aktif" ? "Aktifkan resep" : "Hapus draf"}</DialogTitle>
          <DialogDescription>{dialog === "baru" ? "Produk baru dibuat sebagai Draf versi 1."
            : dialog === "aktif" ? "Versi Aktif sebelumnya akan menjadi Diganti." : "Draf dihapus dari daftar acuan."}</DialogDescription>
        </DialogHeader>
        {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
        {dialog === "baru" && <>
          <NamaIsian id="produk-baru" label="Nama produk" nilai={namaBaru} batas={30} ubah={setNamaBaru} />
          <PilihIsian id="satuan-baru" label="Satuan hasil" nilai={satuanBaru} opsi={satuanProduk} ubah={setSatuanBaru} />
          <Field><FieldLabel>Hasil standar per batch</FieldLabel><Angka label="Hasil standar per batch" nilai={hasilBaru} ubah={setHasilBaru} /></Field>
        </>}
        {dialog === "aktif" && <Field>
          <FieldLabel htmlFor="acuan-alasan">Alasan perubahan</FieldLabel>
          <Textarea id="acuan-alasan" rows={4} value={alasan} onChange={(e) => setAlasan(e.target.value)} />
        </Field>}
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialog(undefined)}>Batal</Button>
          {dialog === "baru" && <Button className={tombolUtamaHP} onClick={buat}>Buat Draf</Button>}
          {dialog === "aktif" && <Button className={tombolUtamaHP} onClick={() => simpan(true)}>Aktifkan versi</Button>}
          {dialog === "hapus" && <Button className={tombolUtamaHP} variant="destructive" onClick={hapusDraf}>Hapus draf</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>}
  </div>;
}
