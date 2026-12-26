"use client";

import { DialogHapus, useBatalUbah } from "../_bersama/dialog-konfirmasi";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { TombolAksi, ikonAksi } from "../_bersama/tombol-aksi";
import { alasanHapusAcuan, formatNumber, validasiResepAcuan, type JadwalOpname } from "@ssn/domain";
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
import { judulHalaman, TabelCK } from "../_bersama/tabel";
import { GalatMuat } from "../_bersama/muat";
import { DetailResep } from "./detail";
import { cariNama, UmpanAcuan } from "./form";
import { bacaProduk, mutasiAcuan, simpanJadwalOpname, useDaftarPacking, useDaftarProduk, useKategoriProduk, useKatalogAcuan,
  useRincianProduk, useSatuanKemasan } from "./data-acuan";
import { DialogImporResep } from "./impor";
import { ambilDraf, type Produk, type Versi } from "./resep";
import { CetakResep } from "./cetak";

const judul = "Acuan Produksi";
const kolom = ["Nama", "Jenis", "Versi aktif", "Hasil standar", "Draf"];
type Detail = { produk: Produk; versi: Versi; edit: boolean };

export default function AcuanProduksi() {
  const akses = useAkses();
  const finance = akses.status === "aktif" && akses.peran === "finance";
  const bolehAktifkan = akses.status === "aktif" && (akses.peran === "owner" || akses.peran === "manager");
  const owner = akses.status === "aktif" && akses.peran === "owner";
  const [cari, setCari] = useState("");
  const [detail, setDetail] = useState<Detail>();
  const [isianAwal, isiIsianAwal] = useState<Detail>();
  const [detailAwal, isiDetailAwal] = useState<Detail>();
  const batalUbah = useBatalUbah();
  const [sibuk, setSibuk] = useState(false);
  const [impor, setImpor] = useState(false);
  const packingData = useDaftarPacking();
  const produkData = useDaftarProduk();
  const rincianData = useRincianProduk(!!cari.trim() || !!detail?.edit);
  const katalogData = useKatalogAcuan();
  const kategoriData = useKategoriProduk();
  const satuanData = useSatuanKemasan();
  const packing = packingData.data ?? [];
  const produk = rincianData.data ?? produkData.data ?? [];
  const bahan = katalogData.data?.bahan ?? [];
  const kategori = kategoriData.data ?? [];
  const namaVarian = new Map(katalogData.data?.produk.map(({ id, nama }) => [id, nama]));
  const satuan = satuanData.data ?? [];
  function segarkan() {
    for (const sumber of [produkData, rincianData, packingData, katalogData, kategoriData, satuanData]) sumber.segarkan();
  }
  const [halaman, setHalaman] = useState(1);
  const [jenis, setJenis] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [filterDraf, setFilterDraf] = useState<string[]>([]);
  const [cetak, setCetak] = useState(false);
  const [dialog, setDialog] = useState<"aktif" | "hapus-draf">();
  const [calonHapus, setCalonHapus] = useState<string>();
  const [alasan, setAlasan] = useState("");
  const [tinjau, setTinjau] = useState(false);
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [galatDialog, setGalatDialog] = useState("");

  function buka(produk?: Produk, versi?: Versi, edit = false) {
    const berikut = produk && versi ? { produk, versi, edit } : undefined;
    setDetail(berikut);
    isiIsianAwal(edit ? berikut : undefined);
    setCetak(false);
    setGalat("");
    setPesan("");
  }
  async function ubahJadwal(id: string, jadwalOpname: JadwalOpname | null) {
    await simpanJadwalOpname(id, jadwalOpname);
    setDetail((asal) => asal?.produk.id === id ? { ...asal, produk: { ...asal.produk, jadwalOpname } } : asal);
    setGalat("");
    setPesan("Jadwal opname tersimpan");
  }
  async function bukaTersimpan(item: Produk, versi?: Versi, edit = false) {
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      const lengkap = await bacaProduk(item.id);
      const dipilih = edit ? ambilDraf(lengkap) : lengkap.versi.find((v) => v.id === versi?.id);
      if (!dipilih) throw new Error("Versi resep tidak ditemukan.");
      const lama = lengkap.versi.find((v) => v.id === detail?.versi.id) ??
        lengkap.versi.find((v) => v.status === "Aktif") ?? lengkap.versi.find((v) => v.status === "Draf");
      if (edit) isiDetailAwal(lama ? { produk: lengkap, versi: lama, edit: false } : undefined);
      buka(lengkap, dipilih, edit);
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Resep gagal dimuat.");
    } finally {
      setSibuk(false);
    }
  }
  const masukEdit = (item: Produk) => bukaTersimpan(item, undefined, true);
  function bukaDialog(jenis: NonNullable<typeof dialog>) {
    setGalatDialog("");
    setTinjau(false);
    setDialog(jenis);
  }
  function validasiNama(nama: string, id?: string) {
    if (!cariNama(nama) || nama.length > 30) throw new Error("Isi nama produk maksimal 30 karakter.");
    if (produk.some((p) => p.id !== id && cariNama(p.nama) === cariNama(nama))) throw new Error("Nama produk sudah ada.");
  }
  function buat() {
    if (!bolehAktifkan) return;
    const baru: Produk = { id: crypto.randomUUID(), kode: "", nama: "", kategoriId: "", jenis: "Produk", satuan: "", aktif: true, versi: [] };
    const draf = { ...ambilDraf(baru), hasil: Number.NaN };
    isiDetailAwal(undefined);
    buka({ ...baru, versi: [draf] }, draf, true);
  }
  async function simpan(final: boolean) {
    if (!detail?.edit || sibuk || (final && !bolehAktifkan)) return;
    setSibuk(true);
    setGalat("");
    setPesan("");
    setGalatDialog("");
    const item = detail.produk;
    const versi = item.jenis === "Sub Produk" ? { ...detail.versi, kemasan: [] } : detail.versi;
    let mutasi = false;
    try {
      const nama = item.nama.trim().replace(/\s+/g, " ");
      const satuan = item.satuan.trim();
      const namaBerubah = !item.kode || produkData.data?.find((p) => p.id === item.id)?.nama !== item.nama;
      if (namaBerubah) validasiNama(nama, item.id);
      if (!satuan || satuan.length > 15) throw new Error("Isi satuan hasil maksimal 15 karakter.");
      if (item.kategoriId && !kategori.some((k) => k.id === item.kategoriId)) throw new Error("Pilih kategori yang masih tersedia.");
      if (final && versi.perluTinjau && !tinjau) throw new Error("Tinjau hasil import sebelum mengaktifkan resep.");
      if (final || !versi.perluTinjau) validasiResepAcuan(item.jenis, versi, final ? alasan : undefined);
      const identitas = { nama, jenis: item.jenis, satuan_hasil: satuan };
      let id = item.id;
      let versiId = versi.id;
      if (!item.kode && !versiId) {
        const baru = await mutasiAcuan("ck_acuan_baru", identitas);
        mutasi = true;
        id = baru.produk_id;
        versiId = baru.versi_id;
        // Simpan ID sebelum permintaan berikutnya agar retry tidak membuat produk kedua.
        setDetail({ edit: true, produk: { ...item, id }, versi: { ...versi, id: versiId } });
      }
      const jenisBahan = new Set(bahan.map((b) => b.id));
      versiId = await mutasiAcuan("ck_simpan_draf_resep", {
        ...identitas, nama: namaBerubah ? nama : undefined, produk_id: id, versi_id: versiId, kategori_id: item.kategoriId || null,
        hasil_standar: versi.hasil, biaya_tambahan_pct: versi.addCost, toleransi_waste_pct: versi.toleransi,
        hasil_sampingan_id: versi.hasilSampinganId, catatan: versi.catatan,
        konfirmasi_tinjau: final && tinjau,
        baris: versi.baris.map((b) => ({
          jenis_item: jenisBahan.has(b.id) ? "bahan" : "produk", item_id: b.id,
          takaran: b.takaran, menyusut: b.menyusut, catatan: b.catatan,
        })),
        kemasan: versi.kemasan.map((k) => ({ acuan_packing_id: k.id, isi: k.isi })),
      });
      mutasi = true;
      const simpanan = await bacaProduk(id);
      const draf = simpanan.versi.find((v) => v.id === versiId)!;
      setDetail({ produk: simpanan, versi: draf, edit: true });
      let peringatan: string | undefined;
      if (final) {
        const hasil = await mutasiAcuan("ck_aktifkan_resep", { versi_id: versiId, alasan_perubahan: alasan });
        peringatan = hasil.peringatan;
      }
      const terbaru = final ? await bacaProduk(id) : simpanan;
      buka(terbaru, terbaru.versi.find((v) => v.id === versiId));
      setDialog(undefined);
      setPesan(final ? ["Versi " + draf.nomor + " berhasil diaktifkan.", peringatan].filter(Boolean).join(" ")
        : "Draf versi " + draf.nomor + " tersimpan.");
    } catch (error) {
      const teks = error instanceof Error ? error.message.replace("hasil impor", "hasil import") : "Resep gagal disimpan.";
      if (final) setGalatDialog(teks);
      else setGalat(teks);
    } finally {
      if (mutasi) segarkan();
      setSibuk(false);
    }
  }
  async function hapusDraf() {
    if (detail?.versi.status !== "Draf" || !detail.versi.id || sibuk) return;
    setSibuk(true);
    try {
      await mutasiAcuan("ck_buang_draf_resep", { versi_id: detail.versi.id });
      segarkan();
      buka();
      setDialog(undefined);
      setPesan("Draf berhasil dihapus.");
    } catch (error) {
      setGalatDialog(error instanceof Error ? error.message : "Draf gagal dihapus.");
    } finally {
      setSibuk(false);
    }
  }

  const sasaranHapus = produk.find(({ id }) => id === calonHapus);
  const [hapusDitolak, setHapusDitolak] = useState(false);
  const dipakai = hapusDitolak && alasanHapusAcuan("Produk", 1);
  function mulaiHapus(id?: string) {
    setHapusDitolak(false);
    setGalatDialog("");
    setCalonHapus(id);
  }
  async function selesaikanHapus() {
    if (!bolehAktifkan || !sasaranHapus || sibuk) return;
    setGalatDialog("");
    setSibuk(true);
    try {
      await mutasiAcuan(dipakai ? "ck_nonaktifkan_produk" : "ck_hapus_produk", { produk_id: sasaranHapus.id });
      segarkan();
      if (dipakai && detail) buka({ ...detail.produk, aktif: false }, detail.versi);
      else buka();
      setPesan(dipakai ? "Produk berhasil dinonaktifkan." : "Produk berhasil dihapus.");
      mulaiHapus();
    } catch (error) {
      const teks = error instanceof Error ? error.message : "Produk gagal dihapus.";
      if (teks.includes("Produk sudah pernah dipakai")) setHapusDitolak(true);
      else setGalatDialog(teks);
    } finally {
      setSibuk(false);
    }
  }
  const namaSumber = new Map([...bahan, ...produk].map(({ id, nama }) => [id, nama]));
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
        <span key="hasil" className="inline-block min-w-28 whitespace-nowrap">{tampil ? Number.isFinite(tampil.hasil) ? formatNumber(tampil.hasil) + " " + p.satuan : "—" : "—"}</span>,
        <span key="draf" data-acuan-draf className="flex min-w-24 items-center justify-center whitespace-nowrap">{draf ? <Status nilai="Draf" /> : "—"}</span>],
      aksi: <AksiBaris nama={p.nama} jumlahMaks={2} tindakan={[
        ...(tampil ? [{ nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => void bukaTersimpan(p, tampil) }] : []),
        ...(!tampil && bolehAktifkan ? [{ nama: "Hapus", ikon: ikonAksi.hapus, jalankan: () => mulaiHapus(p.id) }] : []),
        ...(!finance ? [{ nama: "Ubah", ikon: ikonAksi.ubah, jalankan: () => masukEdit(p) }] : []),
      ]} />,
    }];
  });

  if (detail && cetak) return <CetakResep produk={detail.produk} versi={detail.versi} semua={produk} packing={packing} bahan={bahan}
    kategori={kategori.find((k) => k.id === detail.produk.kategoriId)?.nama} kembali={() => setCetak(false)} />;
  const drafTersimpan = detail?.versi.status === "Draf" && !!detail.versi.id;
  const versiPertama = detail?.versi.nomor === 1 && detail.produk.versi.every((versi) => versi.status === "Draf");
  const galatMuat = produkData.galat || katalogData.galat || packingData.galat || satuanData.galat || kategoriData.galat || rincianData.galat;
  const umpan = galatMuat ? <GalatMuat galat={galatMuat} coba={segarkan} />
    : <UmpanAcuan galat={galat} pesan={pesan} />;
  return <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    {detail ? <DetailResep key={detail.produk.id + ":" + detail.versi.nomor + ":" + detail.edit} {...detail} semua={produk} bahanMaster={bahan} namaVarian={namaVarian} satuanKemasan={satuan} packing={packing} kategori={kategori} segarkan={segarkan} umpan={umpan}
      kembali={() => buka()} bukaVersi={(versi) => buka(detail.produk, versi)}
      simpanJadwal={bolehAktifkan && detail.produk.kode ? (jadwal) => ubahJadwal(detail.produk.id, jadwal) : undefined}
      ubahProduk={(patch) => setDetail((asal) => asal && { ...asal, produk: { ...asal.produk, ...patch } })}
      ubahVersi={(patch) => setDetail((asal) => asal && { ...asal, versi: { ...asal.versi, ...patch } })}
      aksi={{
        sekunder: [
          drafTersimpan && { aksi: "hapus", label: "Hapus", merusak: true, jalankan: () => bukaDialog("hapus-draf") },
          !detail.edit && detail.versi.status === "Aktif" && bolehAktifkan &&
            { aksi: "hapus", label: "Hapus", merusak: true, jalankan: () => mulaiHapus(detail.produk.id) },
          !!detail.produk.kode && (detail.edit || detail.versi.status !== "Diganti") &&
            { aksi: "cetak", label: "Cetak", jalankan: () => setCetak(true) },
          detail.edit && { aksi: "batal", label: "Batal", prioritas: 2, disabled: sibuk,
            jalankan: () => batalUbah.batal(JSON.stringify(isianAwal) !== JSON.stringify(detail),
              () => buka(detailAwal?.produk, detailAwal?.versi)) },
          detail.edit && bolehAktifkan && { aksi: "draf", label: "Simpan Draf", prioritas: 1,
            disabled: sibuk || !katalogData.data, jalankan: () => void simpan(false) },
        ],
        utama: detail.edit ? bolehAktifkan
          ? <TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => {
            setAlasan(versiPertama ? "Versi pertama" : "");
            bukaDialog("aktif");
          }}>Aktifkan</TombolAksi>
          : <TombolAksi aksi="draf" utama disabled={sibuk || !katalogData.data} onClick={() => void simpan(false)}>Simpan Draf</TombolAksi>
          : !finance && detail.versi.status !== "Diganti" ? <TombolAksi aksi="ubah" utama onClick={() => masukEdit(detail.produk)}>Ubah</TombolAksi>
          : !!detail.produk.kode && <TombolAksi aksi="cetak" utama onClick={() => setCetak(true)}>Cetak</TombolAksi>,
      }} /> : <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1"><h1 className={judulHalaman}>{judul}</h1></div>
        <div className="flex gap-2">
          {owner && <TombolAksi aksi="import" disabled={!katalogData.data || !produkData.data} onClick={() => setImpor(true)}>Import resep</TombolAksi>}
          {bolehAktifkan && <TombolAksi aksi="tambah" utama disabled={sibuk || !katalogData.data} onClick={buat}>Acuan Baru</TombolAksi>}
        </div>
      </div>
      {umpan}
      <div className="contents [&_table:has([data-acuan-draf])_thead_th:nth-last-child(2)]:text-center max-sm:[&_tr>*:last-child]:static">
        <TabelCK judul={judul} kolom={kolom} kolomAngka={["Hasil standar"]} rows={daftar}
        kosong={{ judul: "Belum ada resep", catatan: "Impor resep untuk mulai.",
          aksi: owner && <TombolAksi aksi="import" utama disabled={!katalogData.data || !produkData.data}
            onClick={() => setImpor(true)}>Import resep</TombolAksi>,
          reset: !!(cari.trim() || jenis.length || status.length || filterDraf.length) && (() => {
            setCari(""); setJenis([]); setStatus([]); setFilterDraf([]); setHalaman(1);
          }) }}
        memuat={!produkData.data && produkData.menyegarkan}
        menyegarkan={sibuk || !!produkData.data && produkData.menyegarkan || !!cari.trim() && rincianData.menyegarkan}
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
          value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />} />
      </div>
    </section>}
    {batalUbah.dialog}
    {dialog === "hapus-draf" && <DialogHapus open sibuk={sibuk} nama="draf resep"
      identitas={[{ label: "Produk", value: detail?.produk.nama }, { label: "Versi", value: detail?.versi.nomor }]}
      deskripsi="Versi draf dihapus. Produk dan versi lain tetap tersimpan."
      tutup={() => setDialog(undefined)} konfirmasi={() => void hapusDraf()} labelAksi="Hapus draf">
      {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
    </DialogHapus>}
    {dialog === "aktif" && <Dialog open onOpenChange={(buka) => { if (!buka) setDialog(undefined); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Aktifkan resep</DialogTitle>
          <DialogDescription>{versiPertama ? "Acuan akan disimpan sebagai versi Aktif pertama."
              : "Versi Aktif sebelumnya akan menjadi Diganti."}</DialogDescription>
        </DialogHeader>
        {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
        <Field>
          <FieldLabel htmlFor="acuan-alasan">Alasan perubahan</FieldLabel>
          <Textarea id="acuan-alasan" rows={4} placeholder="Contoh: Perbarui takaran sesuai hasil uji…" value={alasan} onChange={(e) => setAlasan(e.target.value)} />
        </Field>
        {detail?.versi.perluTinjau && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="accent-primary" checked={tinjau} onChange={(e) => setTinjau(e.target.checked)} />
          Saya sudah meninjau hasil import.
        </label>}
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialog(undefined)}>Batal</Button>
          <TombolAksi aksi="simpan" utama disabled={sibuk || !katalogData.data} onClick={() => void simpan(true)}>Aktifkan versi</TombolAksi>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
    {sasaranHapus && <DialogHapus open sibuk={sibuk} nama="produk" tertolak={!!dipakai}
      identitas={[{ label: "Nama", value: sasaranHapus.nama }, { label: "SKU", value: sasaranHapus.kode }]}
      deskripsi={sasaranHapus.nama + " dan semua versi resepnya akan dihapus."}
      pesanTertolak={<><p className="font-semibold">Masih dipakai</p><p className="mt-1">Produk sudah pernah dipakai.</p></>}
      jalanKeluar={sasaranHapus.aktif ? "Nonaktifkan untuk mempertahankan riwayat dan stok." : "Produk sudah nonaktif."}
      tindakanTertolak={sasaranHapus.aktif && <Button variant="outline" disabled={sibuk} onClick={selesaikanHapus}>Nonaktifkan</Button>}
      tutup={() => mulaiHapus()} konfirmasi={() => void selesaikanHapus()} labelAksi="Hapus produk">
      {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
    </DialogHapus>}
    {impor && owner && katalogData.data && <DialogImporResep katalog={katalogData.data}
      produk={produkData.data ?? []} tutup={() => setImpor(false)} selesai={segarkan} />}
  </div>;
}
