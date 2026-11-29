"use client";

import { useState } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { alasanHapusAcuan, formatNumber, modalPackingAcuan } from "@ssn/domain";
import { useAkses } from "../../masuk/sesi";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { AturKategori, PilihanKategori } from "../_bersama/atur-kategori";
import { AksiBaris } from "../_bersama/aksi-baris";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Status } from "../_bersama/status";
import { ProductFilter } from "../_bersama/filter";
import { TableCell, TableRow } from "../_bersama/tabel-dasar";
import { judulHalaman, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { DuaKolom, BilahAcuan } from "../_bersama/dua-kolom";
import { Angka, cariNama, DialogAtur, HapusBaris, hargaDalamSatuan, Kartu, Kembali, namaBersih, NamaBaris,
  NamaIsian, PilihIsian, RincianModal, rupiah, selBeku, StatusIsian, TabelIsian, tandaPrototipe, TombolAtur, UmpanAcuan } from "../acuan-produksi/form";
import { bahanContoh, kategoriBahanContoh } from "../acuan-produksi/contoh";
import {
  hapusPacking, hapusSatuanKemasan, resepPemakaiPacking, simpanPacking, simpanSatuanKemasan,
  useDaftarPacking, useDaftarProduk, useSatuanKemasan,
} from "../acuan-produksi/data-acuan";
import { angkaModal, modalPacking, type Packing } from "../acuan-produksi/resep";
import { CetakPacking } from "./cetak";

const judul = "Acuan Packing";
const alamat = "/central-kitchen/acuan-packing/";
const kolomDaftar = ["Nama packing", "Satuan", "Jumlah bahan", "Modal packing", "Status"];
const statusPacking = (p: Packing) => p.aktif ? "Aktif" : "Nonaktif";
const kolomForm = [{ nama: "Bahan Baku" }, { nama: "Jumlah", angka: true }, { nama: "Satuan" }, { nama: "Subtotal", angka: true }];
const opsiBahan = bahanContoh.map((b) => ({ ...b, kategori: kategoriBahanContoh(b.id) }));

function hitungPacking(item: Packing) {
  try {
    return modalPackingAcuan(item, bahanContoh);
  } catch {
    return undefined;
  }
}

export default function AcuanPacking() {
  const akses = useAkses();
  const bolehHapus = akses.status === "aktif" && (akses.peran === "owner" || akses.peran === "manager");
  const bolehUbah = bolehHapus || (akses.status === "aktif" && akses.peran === "inventory");
  const daftar = useDaftarPacking();
  const produk = useDaftarProduk();
  const satuan = useSatuanKemasan().map((s) => ({
    ...s, dipakai: daftar.filter((p) => p.satuanId === s.id).length,
  }));
  const namaSatuan = (id?: string) => satuan.find((s) => s.id === id)?.nama ?? "";
  const [item, pilih] = useState<Packing>();
  const [ubah, setUbah] = useState(false);
  const [cetak, setCetak] = useState(false);
  const [atur, setAtur] = useState(false);
  const [aturSatuan, setAturSatuan] = useState(false);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<string[]>([]);
  const [halaman, setHalaman] = useState(1);
  const edit = ubah && bolehUbah;
  const asal = daftar.find(({ id }) => id === item?.id);
  const tersimpan = !!asal;
  const bolehUbahStatus = bolehHapus || asal?.aktif === false;
  const dipakai = item && alasanHapusAcuan("Packing", resepPemakaiPacking(item.id, produk));
  const satuanItem = namaSatuan(item?.satuanId);
  function buka(packing?: Packing, ubah = false) {
    pilih(packing);
    setUbah(ubah);
    setPesan("");
    setGalat("");
  }
  function ubahItem(patch: Partial<Packing>) {
    pilih((asal) => asal && { ...asal, ...patch });
  }
  function simpan() {
    if (!item || !edit || (!bolehUbahStatus && !item.aktif)) return;
    const nama = item.nama.trim().replace(/\s+/g, " ");
    if (!namaBersih(nama) || nama.length > 40 || !satuanItem ||
      !item.baris.length || item.baris.some((baris) => !(baris.takaran > 0))) {
      setGalat("Isi nama, satuan kemasan, dan setidaknya satu bahan dengan jumlah lebih dari nol.");
      return;
    }
    if (daftar.some((p) => p.id !== item.id && namaBersih(p.nama) === namaBersih(nama))) {
      setGalat("Nama packing sudah ada.");
      return;
    }
    if (!hitungPacking(item)) {
      setGalat("Jumlah bahan maksimal tiga desimal.");
      return;
    }
    simpanPacking({ ...item, nama });
    buka();
    setPesan("Acuan Packing berhasil disimpan.");
  }
  function hapus() {
    if (!item || !bolehHapus || !tersimpan) return;
    try {
      hapusPacking(item.id);
      buka();
      setKonfirmasiHapus(false);
      setPesan("Acuan Packing berhasil dihapus.");
    } catch (error) {
      setKonfirmasiHapus(false);
      setGalat(error instanceof Error ? error.message : "Acuan Packing gagal dihapus.");
    }
  }
  const biayaPacking = item && hitungPacking(item);
  const baris = item?.baris.flatMap((baris, indeks) => {
    const bahan = bahanContoh.find(({ id }) => id === baris.id);
    return bahan ? [{ baris, bahan, subtotal: angkaModal(biayaPacking?.subtotal[indeks]) }] : [];
  }) ?? [];
  const labelModal = "Modal per " + (satuanItem || "kemasan");
  const modal = item?.baris.length ? rupiah(angkaModal(biayaPacking?.total)) : "—";
  const tampil = daftar.filter((p) => cariNama(p.nama).includes(cariNama(cari)));
  const kolom = edit ? [...kolomForm, { nama: "Aksi", ikon: true }] : kolomForm;
  const umpan = <UmpanAcuan galat={galat} pesan={pesan} />;

  if (item && tersimpan && !edit && cetak) {
    return <CetakPacking packing={item} satuan={satuanItem} href={alamat} kembali={() => setCetak(false)} />;
  }

  const kembali = <Kembali href={alamat} tujuan={judul} aksi={() => buka()} />;
  const tombolCetak = tersimpan && !edit && <Button className={tombolUtamaHP} variant={bolehUbah ? "outline" : "default"}
    onClick={() => setCetak(true)}>Cetak</Button>;

  return <div className="flex min-w-0 flex-1 flex-col gap-4">
    {!item ? <section className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">{tandaPrototipe}<h1 className={judulHalaman}>{judul}</h1></div>
        {bolehUbah && <Button className={tombolUtamaHP} onClick={() => buka({
          id: crypto.randomUUID(), kode: "PK-" + String(Math.max(2, ...daftar.map((p) => Number(p.kode.slice(3)))) + 1).padStart(3, "0"),
          nama: "", satuanId: "", aktif: true, baris: [],
        }, true)}><Plus />Tambah Acuan Packing</Button>}
      </div>
      {umpan}
      <TabelCK judul={judul} kolom={kolomDaftar} kolomAngka={["Jumlah bahan", "Modal packing"]}
        toolbar={<ProductFilter label="Status" values={["Aktif", "Nonaktif"]} selected={status}
          statusBaris={tampil.map(statusPacking)} onChange={(nilai) => { setStatus(nilai); setHalaman(1); }} />}
        page={halaman} setPage={setHalaman} aksi
        cari={<Input type="search" aria-label="Cari packing" placeholder="Cari packing" className="min-w-0 md:max-w-sm"
          value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
        rows={tampil.filter((p) => !status.length || status.includes(statusPacking(p))).map((p) => ({
          id: p.id,
          sel: [p.nama, namaSatuan(p.satuanId), formatNumber(p.baris.length), rupiah(modalPacking(p, bahanContoh)),
            <Status key="status" nilai={statusPacking(p)} />],
          aksi: <AksiBaris nama={p.nama} jumlahMaks={2} tindakan={[
            { nama: "Lihat", ikon: Eye, jalankan: () => buka(p) },
            ...(bolehUbah ? [{ nama: "Ubah", ikon: Pencil, jalankan: () => buka(p, true) }] : []),
          ]} />,
        }))} />
    </section> : <DuaKolom jenis="acuan"
      kepala={<>{tandaPrototipe}<KepalaDetail judul={judul} status={item.aktif ? "Aktif" : "Nonaktif"}
        identitas={item.kode + (item.nama ? " · " + item.nama : "")}
        kembali={bolehUbah ? kembali : <div className="flex items-center justify-between">
          {kembali}{tombolCetak}
        </div>} />{umpan}</>}
      ringkasan={<RincianModal judul="Modal packing" keterangan={"Kode " + item.kode} baris={[
        ...baris.map(({ bahan, subtotal }) => ({ label: bahan.nama, nilai: rupiah(subtotal) })),
        { label: labelModal, nilai: modal, garis: true, tebal: true },
      ]} />}
      bilah={bolehUbah && <BilahAcuan label={labelModal} nilai={modal}>
        {bolehHapus && tersimpan && <Button className={tombolUtamaHP + " text-red-900 dark:text-red-200"} variant="outline"
          onClick={() => setKonfirmasiHapus(true)}>Hapus</Button>}
        {edit ? <>
          <Button className={tombolUtamaHP} variant="outline" onClick={() => buka()}>Batal</Button>
          <Button className={tombolUtamaHP} onClick={simpan}>Simpan</Button>
        </> : <>
          {tombolCetak}
          <Button className={tombolUtamaHP} onClick={() => buka(item, true)}>Ubah</Button>
        </>}
      </BilahAcuan>}>
      <Kartu judul="Informasi">
        <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
          <NamaIsian id="packing-nama" label="Nama packing" nilai={item.nama} batas={40}
            ubah={edit ? (nama) => ubahItem({ nama }) : undefined} />
          {edit ? <Field>
            <FieldLabel htmlFor="packing-satuan">Satuan kemasan</FieldLabel>
            <PilihanKategori id="packing-satuan" jenis="satuan" nilai={item.satuanId} daftar={satuan}
              pilih={(satuanId) => ubahItem({ satuanId })} atur={() => setAturSatuan(true)} />
          </Field> : <PilihIsian id="packing-satuan" label="Satuan kemasan" nilai={satuanItem} opsi={[]} />}
          <StatusIsian aktif={item.aktif} ubah={edit && bolehUbahStatus ? (aktif) => ubahItem({ aktif }) : undefined} />
        </div>
      </Kartu>
      <Kartu judul="Komposisi" keterangan={"untuk 1 " + (satuanItem || "kemasan")}
        aksi={edit && <TombolAtur anak="Atur Bahan" aksi={() => setAtur(true)} />}>
        <TabelIsian judul="Komposisi" kolom={kolom}>
          {!baris.length && <TableRow><TableCell colSpan={kolom.length}>Belum ada bahan.</TableCell></TableRow>}
          {baris.map(({ bahan, baris, subtotal }) => <TableRow key={bahan.id}>
            <TableCell className={selBeku}><NamaBaris nama={bahan.nama} keterangan={hargaDalamSatuan(bahan.harga, bahan.satuan, 1)} /></TableCell>
            <TableCell angka className="min-w-20">{edit
              ? <Angka ringkas label={"Jumlah " + bahan.nama} nilai={baris.takaran} ubah={(takaran) => ubahItem({
                baris: item.baris.map((r) => r.id === bahan.id ? { ...r, takaran } : r),
              })} />
              : formatNumber(baris.takaran)}</TableCell>
            <TableCell>{bahan.satuan}</TableCell><TableCell angka>{rupiah(subtotal)}</TableCell>
            {edit && <TableCell><HapusBaris nama={bahan.nama} hapus={() => ubahItem({ baris: item.baris.filter((r) => r.id !== bahan.id) })} /></TableCell>}
          </TableRow>)}
        </TabelIsian>
      </Kartu>
    </DuaKolom>}
    {item && edit && aturSatuan && <AturKategori jenis="satuan" data={satuan} tutup={() => setAturSatuan(false)}
      tambah={simpanSatuanKemasan} ubah={(id, nama) => simpanSatuanKemasan(nama, id)}
      hapus={(id) => {
        hapusSatuanKemasan(id);
        if (item.satuanId === id) ubahItem({ satuanId: "" });
      }} />}
    {item && bolehHapus && konfirmasiHapus && <Dialog open onOpenChange={setKonfirmasiHapus}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{dipakai ? "Acuan Packing masih dipakai" : "Hapus Acuan Packing?"}</DialogTitle>
          <DialogDescription>{dipakai ? dipakai
            : item.nama + " akan dihapus dari daftar Acuan Packing."}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-row flex-wrap">
          {!dipakai && <Button className={tombolUtamaHP + " mr-auto"} variant="destructive" onClick={hapus}>Hapus Acuan Packing</Button>}
          <Button className={tombolUtamaHP} variant="outline" onClick={() => setKonfirmasiHapus(false)}>{dipakai ? "Kembali" : "Batal"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
    {item && edit && atur && <DialogAtur judul="Atur Bahan" opsi={opsiBahan} tabel="bahan" terpilih={item.baris.map(({ id }) => id)}
      tutup={() => setAtur(false)} simpan={(ids) => {
        ubahItem({ baris: ids.map((id) => item.baris.find((r) => r.id === id) ?? { id, takaran: 1 }) });
        setAtur(false);
      }} />}
  </div>;
}
