"use client";

import { LabelBarangHP } from "../_bersama/kartu-barang-hp";
import { useState, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, modalKemasanVersiAcuan, selisihModalAcuan, subtotalModalAcuan, nilaiResepAcuan,
  ringkasJadwalOpname, type JadwalOpname } from "@ssn/domain";
import { Badge } from "../../gaya/b/_ui/badge";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { KepalaDetail, nomorOtomatis } from "../_bersama/kepala-detail";
import { KartuCatatan, latarIsian } from "../_bersama/kartu-catatan";
import { formatTanggal } from "../_bersama/isian";
import { Status } from "../_bersama/status";
import { TableCell, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { BilahAcuan, DuaKolom } from "../_bersama/dua-kolom";
import { DialogJadwalOpname } from "../_bersama/dialog-jadwal-opname";
import { Angka, DialogAtur, HapusBaris, hargaDalamSatuan, Kartu, Kembali, NamaBaris, NamaIsian,
  PilihIsian, RincianModal, rupiah, selBeku, StatusIsian, TabelIsian, TombolAtur } from "./form";
import type { Sumber } from "./data-acuan";
import { angkaModal, jenisProduk, namaStok, skalaModal, type BarisResep, type Packing, type Produk, type Versi } from "./resep";
import { AturKategori, PilihanKategori, type Kategori } from "../_bersama/atur-kategori";
import { hapusKategoriProduk, simpanKategoriProduk } from "./data-acuan";

export const alamatProduksi = "/central-kitchen/acuan-produksi/";
const kolomBahan = [{ nama: "Sumber" }, { nama: "Takaran", angka: true }, { nama: "Satuan" }, { nama: "Menyusut" }, { nama: "Subtotal", angka: true }];
const kolomKemasan = [{ nama: "Acuan Packing" }, { nama: "Isi per kemasan", angka: true }, { nama: "Modal per kemasan", angka: true }];
const aksiHapus = { nama: "Aksi", ikon: true };

function rincian(produk: Produk, versi: Versi, semua: Produk[], bahan: Sumber[]) {
  try {
    return nilaiResepAcuan(produk, versi, semua, bahan);
  } catch {
    return undefined;
  }
}
function subtotalTerisi(takaran: number, harga: Parameters<typeof subtotalModalAcuan>[1] | undefined) {
  try {
    return subtotalModalAcuan(takaran, harga ?? null);
  } catch {
    return null;
  }
}
function modalKemasanTampil(versi: Versi, baris: Versi["kemasan"][number],
  modal: Parameters<typeof modalKemasanVersiAcuan>[2], acuan: Packing, bahan: Sumber[]) {
  try {
    return angkaModal(modalKemasanVersiAcuan(versi, baris, modal, acuan, bahan));
  } catch {
    return undefined;
  }
}
const angka = (nilai: number, satuan: string) => Number.isFinite(nilai)
  ? formatNumber(nilai) + (satuan && satuan !== "%" ? " " : "") + satuan : "—";

export function DetailResep({ produk, versi, semua, packing, kategori, bahanMaster, namaVarian, satuanKemasan, segarkan, edit, aksi, umpan, kembali, ubahProduk, ubahVersi, bukaVersi, simpanJadwal }: {
  produk: Produk; versi: Versi; semua: Produk[]; packing: Packing[]; edit: boolean; aksi: ReactNode;
  umpan: ReactNode;
  kategori: Kategori[]; bahanMaster: Sumber[]; namaVarian: Map<string, string>; satuanKemasan: Kategori[]; segarkan: () => void;
  kembali: () => void;
  ubahProduk: (patch: Partial<Produk>) => void;
  ubahVersi: (patch: Partial<Versi>) => void;
  bukaVersi: (versi: Versi) => void;
  simpanJadwal?: (jadwal: JadwalOpname | null) => Promise<void>;
}) {
  const [atur, setAtur] = useState<"bahan" | "kemasan">();
  const [aturKategori, setAturKategori] = useState(false);
  const versiAktif = produk.versi.find((v) => v.status === "Aktif");
  const hasil = rincian(produk, versi, semua, bahanMaster);
  const lama = versiAktif ? rincian(produk, versiAktif, semua, bahanMaster)?.modal : undefined;
  const angkaDb = !edit ? versi.modalDb?.resep : undefined;
  const modal = angkaDb ? { ...angkaDb, perTampilan: angkaDb.perSatuan == null ? null : angkaDb.perSatuan * skalaModal(produk.satuan) }
    : hasil?.modal;
  const jenis = versi.status === "Draf" ? produk.jenis : versi.jenis ?? produk.jenis;
  const satuan = (versi.status === "Diganti" && versi.hargaAktivasi?.satuan) || produk.satuan;
  const skala = skalaModal(satuan);
  const labelModal = "Modal per " + (skala === 100 ? "100 " : "") + (satuan || "satuan");
  const modalTampil = versi.baris.length ? angkaModal(modal?.perTampilan) : Number.NaN;
  const selisih = modal && lama ? Math.round(angkaModal(selisihModalAcuan(modal.perSatuan, lama.perSatuan, skala))) : 0;
  const namaKategori = new Map(kategori.map((k) => [k.id, k.nama]));
  const opsiSumber = [
    ...bahanMaster.filter((b) => b.aktif || versi.baris.some((r) => r.id === b.id)).map((b) => ({ ...b, jenis: "Bahan Baku" })),
    ...semua.filter((p) => p.id === produk.id || (p.aktif && p.versi.some((v) => v.status === "Aktif")))
      .map((p) => ({ id: p.id, nama: p.nama, satuan: p.satuan, harga: undefined, jenis: "Produk", kategori: namaKategori.get(p.kategoriId) })),
  ];
  const opsiPacking = packing.filter((p) => p.aktif || versi.kemasan.some(({ id }) => id === p.id))
    .map((p) => ({ ...p, satuan: satuanKemasan.find(({ id }) => id === p.satuanId)?.nama ?? "" }));
  const bahan = versi.baris.flatMap((baris, indeks) => {
    const sumber = opsiSumber.find(({ id }) => id === baris.id) ?? semua.find(({ id }) => id === baris.id);
    const hargaDb = angkaDb?.harga?.[baris.id];
    const harga = angkaDb ? (hargaDb?.d ? hargaDb.n / hargaDb.d : undefined) : hasil ? hasil.harga[baris.id] : versi.status !== "Diganti" && sumber && "harga" in sumber
      ? sumber.harga : undefined;
    return sumber ? [{ baris, sumber, jenis: "jenis" in sumber ? sumber.jenis : "Produk", harga,
      subtotal: hargaDb?.d ? baris.takaran * hargaDb.n / hargaDb.d : hasil?.subtotal[indeks] }] : [];
  });
  const kemasan = versi.kemasan.flatMap((baris) => {
    const acuan = packing.find(({ id }) => id === baris.id);
    return acuan ? [{ baris, acuan }] : [];
  });
  const kolomSumber = edit ? [...kolomBahan, aksiHapus] : kolomBahan;
  const kolomJual = edit ? [...kolomKemasan, aksiHapus] : kolomKemasan;

  function ubahBahan(id: string, patch: Partial<BarisResep>) {
    ubahVersi({ baris: versi.baris.map((b) => b.id === id ? { ...b, ...patch } : b) });
  }

  return <>
    <DuaKolom jenis="acuan"
      kepala={<><KepalaDetail judul="Acuan Produksi" status={versi.status}
        identitas={produk.kode ? produk.kode + " · " + produk.nama + " · versi " + versi.nomor +
          (versi.status === "Draf" && versiAktif ? " (aktif: versi " + versiAktif.nomor + ")" : "") : nomorOtomatis}
        kembali={<Kembali href={alamatProduksi} tujuan="Acuan Produksi" aksi={kembali} />} />{umpan}</>}
      ringkasan={<RincianModal judul="Modal resep" baris={[
        { label: "Bahan masak (" + versi.baris.length + ")", nilai: rupiah(angkaModal(modal?.bahan)) },
        { label: "Biaya tambahan " + angka(versi.addCost, "%"), nilai: rupiah(angkaModal(modal?.tambahan)) },
        { label: "Total per batch", nilai: rupiah(angkaModal(modal?.batch)), garis: true },
        { label: "Hasil standar", nilai: angka(versi.hasil, satuan) },
        { label: labelModal, nilai: rupiah(modalTampil, skala === 1), garis: true, tebal: true },
        { label: "Versi aktif", nilai: rupiah(angkaModal(lama?.perTampilan), skala === 1) },
      ]} keterangan={selisih ? (selisih > 0 ? "Naik " : "Turun ") + rupiah(Math.abs(selisih)) + " dari versi aktif." : undefined} />}
      bilah={<BilahAcuan label={labelModal} nilai={rupiah(modalTampil, skala === 1)}>{aksi}</BilahAcuan>}>
      <Kartu judul="Informasi produk">
        <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
          <NamaIsian id="acuan-nama" label="Nama produk" nilai={produk.nama} batas={30}
            ubah={edit ? (nama) => ubahProduk({ nama }) : undefined} />
          {edit ? <>
            <Field>
              <FieldLabel htmlFor="acuan-kategori">Kategori</FieldLabel>
              <PilihanKategori id="acuan-kategori" jenis="produk" nilai={produk.kategoriId} daftar={kategori}
                pilih={(kategoriId) => ubahProduk({ kategoriId })} atur={() => setAturKategori(true)} />
              {aturKategori && <AturKategori jenis="produk" data={kategori} tutup={() => setAturKategori(false)}
                tambah={async (nama) => { await simpanKategoriProduk(nama); segarkan(); }}
                ubah={async (id, nama) => { await simpanKategoriProduk(nama, id); segarkan(); }}
                hapus={async (id) => {
                  await hapusKategoriProduk(id);
                  segarkan();
                  if (produk.kategoriId === id) ubahProduk({ kategoriId: "" });
                }} />}
            </Field>
            <Field>
              <FieldLabel htmlFor="acuan-satuan">Satuan hasil</FieldLabel>
              <Input id="acuan-satuan" list="acuan-saran-satuan" maxLength={15} value={satuan}
                className={latarIsian} onChange={(e) => ubahProduk({ satuan: e.target.value })} />
              <datalist id="acuan-saran-satuan">
                {Array.from(new Set(["g", "ml", "pcs", ...semua.map((p) => p.satuan).filter(Boolean)]))
                  .map((nilai) => <option key={nilai} value={nilai} />)}
              </datalist>
            </Field>
          </> : <>
            <PilihIsian id="acuan-kategori" label="Kategori" nilai={namaKategori.get(produk.kategoriId) ?? ""} opsi={[]} />
            <PilihIsian id="acuan-satuan" label="Satuan hasil" nilai={satuan} opsi={[]} />
          </>}
          <PilihIsian id="acuan-jenis" label="Jenis" nilai={jenis} opsi={jenisProduk}
            ubah={edit ? (jenis) => ubahProduk({ jenis: jenis === "Sub Produk" ? jenis : "Produk" }) : undefined} />
          <StatusIsian aktif={produk.aktif} />
        </div>
        {produk.jenis === "Produk" && <div data-jadwal-opname
          className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed pt-3.5">
          <div className="min-w-0 space-y-0.5">
            <p className="font-medium">Jadwal opname (Belum dikemas){" "}
              <Badge variant="outline" className="h-auto rounded-full border-primary px-[7px] py-0 text-[11px] leading-4 font-semibold text-primary">BARU</Badge>
            </p>
            <p className="text-[13px] text-muted-foreground">
              {produk.jadwalOpname ? ringkasJadwalOpname(produk.jadwalOpname) : "Belum dijadwalkan"}
            </p>
            <p className="text-[13px] text-muted-foreground">Langsung tersimpan, tidak membuat versi resep baru. Bahan packing mengikuti jadwal masing-masing di Bahan Baku.</p>
          </div>
          {simpanJadwal && <DialogJadwalOpname namaProduk={produk.nama} nilai={produk.jadwalOpname ?? null} simpan={simpanJadwal} />}
        </div>}
      </Kartu>
      <Kartu judul="Bahan masak" keterangan="untuk 1 batch"
        aksi={edit && <TombolAtur anak="Atur Bahan" aksi={() => setAtur("bahan")} />}>
        <TabelIsian judul="Bahan masak" kolom={kolomSumber}>
          {!bahan.length && <TableRow><TableCell colSpan={kolomSumber.length}>Belum ada bahan.</TableCell></TableRow>}
          {bahan.map(({ baris, sumber, jenis, harga, subtotal }) => <TableRow key={baris.id}>
            <TableCell className={selBeku}><LabelBarangHP>Sumber</LabelBarangHP><NamaBaris nama={sumber.nama}
              keterangan={jenis + " · " + hargaDalamSatuan(harga, sumber.satuan)} /></TableCell>
            <TableCell angka className="min-w-20"><LabelBarangHP>Takaran</LabelBarangHP>{edit
              ? <Angka ringkas label={"Takaran " + sumber.nama} nilai={baris.takaran} ubah={(takaran) => ubahBahan(baris.id, { takaran })} />
              : <TeksSel>{formatNumber(baris.takaran)}</TeksSel>}</TableCell>
            <TableCell><LabelBarangHP>Satuan</LabelBarangHP><TeksSel>{sumber.satuan}</TeksSel></TableCell>
            <TableCell><LabelBarangHP>Menyusut</LabelBarangHP>{edit
              ? <input type="checkbox" className="size-4 accent-primary" aria-label={"Menyusut " + sumber.nama}
                checked={!!baris.menyusut} onChange={(e) => ubahBahan(baris.id, { menyusut: e.target.checked })} />
              : baris.menyusut ? "Ya" : "—"}</TableCell>
            <TableCell angka><LabelBarangHP>Subtotal</LabelBarangHP><TeksSel>{rupiah(angkaModal(subtotal ?? subtotalTerisi(baris.takaran, harga)))}</TeksSel></TableCell>
            {edit && <TableCell className="max-sm:col-start-2 max-sm:text-right"><HapusBaris nama={sumber.nama} hapus={() => ubahVersi({ baris: versi.baris.filter((b) => b.id !== baris.id) })} /></TableCell>}
          </TableRow>)}
        </TabelIsian>
        <Field className="max-w-64">
          <FieldLabel>Biaya tambahan (gas, tenaga)</FieldLabel>
          {edit ? <Angka label="Biaya tambahan (gas, tenaga)" nilai={versi.addCost} satuan="%" ubah={(addCost) => ubahVersi({ addCost })} />
            : <p className="text-sm">{angka(versi.addCost, "%")}</p>}
        </Field>
      </Kartu>
      <Kartu judul="Hasil">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>Hasil standar per batch</FieldLabel>
            {edit ? <Angka label="Hasil standar per batch" nilai={versi.hasil} satuan={satuan} ubah={(hasil) => ubahVersi({ hasil })} />
              : <p className="text-sm">{angka(versi.hasil, satuan)}</p>}
            <p className="text-xs text-muted-foreground">Hasil yang dipakai resep</p>
          </Field>
          <Field>
            <FieldLabel>Toleransi waste</FieldLabel>
            {edit ? <Angka label="Toleransi waste" nilai={versi.toleransi} satuan="%" ubah={(toleransi) => ubahVersi({ toleransi })} />
              : <p className="text-sm">{angka(versi.toleransi, "%")}</p>}
            <p className="text-xs text-muted-foreground">Batas wajar hasil kurang + gagal QC</p>
          </Field>
        </div>
      </Kartu>
      {jenis === "Produk" && <Kartu judul="Kemasan jual" aksi={edit && <TombolAtur anak="Atur Kemasan" aksi={() => setAtur("kemasan")} />}>
        <TabelIsian judul="Kemasan jual" kolom={kolomJual}>
          {!kemasan.length && <TableRow><TableCell colSpan={kolomJual.length}>Belum ada kemasan jual.</TableCell></TableRow>}
          {kemasan.map(({ baris, acuan }) => <TableRow key={baris.id}>
            <TableCell className={selBeku}><LabelBarangHP>Acuan Packing</LabelBarangHP>
              <span className="block whitespace-normal wrap-anywhere font-medium">{acuan.nama}</span>
              <span className="block whitespace-normal wrap-anywhere text-xs text-muted-foreground">Nama di Inventori Stok: {(baris.varianId && namaVarian.get(baris.varianId)) || namaStok(produk, acuan)}</span>
            </TableCell>
            <TableCell angka className="min-w-24"><LabelBarangHP>Isi per kemasan</LabelBarangHP>{edit
              ? <Angka ringkas label={"Isi " + acuan.nama} nilai={baris.isi} satuan={satuan} ubah={(isi) => ubahVersi({
                kemasan: versi.kemasan.map((k) => k.id === baris.id ? { ...k, isi } : k),
              })} /> : <TeksSel>{angka(baris.isi, satuan)}</TeksSel>}</TableCell>
            <TableCell angka><LabelBarangHP>Modal per kemasan</LabelBarangHP>{rupiah(modal && versi.baris.length
              ? (!edit && baris.modalDb !== undefined ? angkaModal(baris.modalDb) : modalKemasanTampil(versi, baris, modal.perSatuan, acuan, bahanMaster)) : undefined)}</TableCell>
            {edit && <TableCell className="max-sm:col-start-2 max-sm:text-right"><HapusBaris nama={acuan.nama} hapus={() => ubahVersi({ kemasan: versi.kemasan.filter((k) => k.id !== baris.id) })} /></TableCell>}
          </TableRow>)}
        </TabelIsian>
      </Kartu>}
      <Kartu judul="Riwayat versi">
        <TabelIsian judul="Riwayat versi" kolom={["Versi", "Status", "Berlaku sejak", "Berlaku sampai", "Alasan"].map((nama) => ({ nama }))}>
          {!produk.versi.some((v) => v.status !== "Draf") && <TableRow><TableCell colSpan={5}>Belum ada versi aktif.</TableCell></TableRow>}
          {produk.versi.filter((v) => v.status !== "Draf").map((v) => <TableRow key={v.nomor}>
            <TableCell className={selBeku}><LabelBarangHP>Versi</LabelBarangHP><Button onClick={() => bukaVersi(v)} variant="link" className="h-auto p-0 text-foreground underline">Versi {v.nomor}</Button></TableCell>
            <TableCell><LabelBarangHP>Status</LabelBarangHP><Status nilai={v.status} /></TableCell>
            <TableCell><LabelBarangHP>Berlaku sejak</LabelBarangHP>{v.dari ? formatTanggal(v.dari) : "—"}</TableCell>
            <TableCell><LabelBarangHP>Berlaku sampai</LabelBarangHP>{v.sampai ? formatTanggal(v.sampai) : "—"}</TableCell>
            <TableCell><LabelBarangHP>Alasan</LabelBarangHP>{v.alasan ?? "—"}</TableCell>
          </TableRow>)}
        </TabelIsian>
      </Kartu>
      <KartuCatatan bacaSaja={!edit} className="scroll-mb-40"
        value={versi.catatan} onChange={(e) => ubahVersi({ catatan: e.target.value })} />
    </DuaKolom>
    {edit && atur === "bahan" && <DialogAtur judul="Atur Bahan" opsi={opsiSumber} tabel="sumber"
      terpilih={versi.baris.map(({ id }) => id)} tutup={() => setAtur(undefined)} simpan={(ids) => {
        ubahVersi({ baris: ids.map((id) => versi.baris.find((b) => b.id === id) ?? { id, takaran: 0 }) });
        setAtur(undefined);
      }} />}
    {edit && atur === "kemasan" && <DialogAtur judul="Atur Kemasan" opsi={opsiPacking}
      terpilih={versi.kemasan.map(({ id }) => id)} tutup={() => setAtur(undefined)} simpan={(ids) => {
        ubahVersi({ kemasan: ids.map((id) => versi.kemasan.find((k) => k.id === id) ?? { id, isi: 0 }) });
        setAtur(undefined);
      }} />}
  </>;
}
