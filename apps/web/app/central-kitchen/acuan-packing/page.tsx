"use client";

import { LabelBarangHP } from "../_bersama/kartu-barang-hp";
import { useState } from "react";
import { TombolAksi, ikonAksi } from "../_bersama/tombol-aksi";
import { alasanHapusAcuan, formatNumber, modalPackingAcuan } from "@ssn/domain";
import { useAkses } from "../../masuk/sesi";
import { DialogHapus, useBatalUbah } from "../_bersama/dialog-konfirmasi";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { AturKategori, PilihanKategori } from "../_bersama/atur-kategori";
import { AksiBaris } from "../_bersama/aksi-baris";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Status } from "../_bersama/status";
import { ProductFilter } from "../_bersama/filter";
import { TableCell, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { judulHalaman, TabelCK } from "../_bersama/tabel";
import { DuaKolom, BilahAcuan } from "../_bersama/dua-kolom";
import { Angka, cariNama, DialogAtur, HapusBaris, hargaDalamSatuan, Kartu, Kembali, NamaBaris,
  NamaIsian, PilihIsian, RincianModal, rupiah, selBeku, StatusIsian, TabelIsian, TombolAtur, UmpanAcuan } from "../acuan-produksi/form";
import { PesanInduk } from "../_bersama/induk";
import { GalatMuat } from "../_bersama/muat";
import {
  hapusSatuanKemasan, mutasiAcuan, simpanSatuanKemasan,
  useDaftarPacking, useKatalogAcuan, useSatuanKemasan, type Sumber,
} from "../acuan-produksi/data-acuan";
import { angkaModal, type Packing } from "../acuan-produksi/resep";
import { CetakPacking } from "./cetak";

const judul = "Acuan Packing";
const alamat = "/central-kitchen/acuan-packing/";
const kolomDaftar = ["Nama packing", "Satuan", "Jumlah bahan", "Modal packing", "Status"];
const statusPacking = (p: Packing) => p.aktif ? "Aktif" : "Nonaktif";
const kolomForm = [{ nama: "Bahan Baku" }, { nama: "Jumlah", angka: true }, { nama: "Satuan" }, { nama: "Subtotal", angka: true }];

function hitungPacking(item: Packing, bahan: Sumber[]) {
  try {
    return modalPackingAcuan(item, bahan);
  } catch {
    return undefined;
  }
}

export default function AcuanPacking() {
  const akses = useAkses();
  const bolehHapus = akses.status === "aktif" && (akses.peran === "owner" || akses.peran === "manager");
  const bolehUbah = bolehHapus || (akses.status === "aktif" && ["inventory", "purchasing"].includes(akses.peran));
  const daftarData = useDaftarPacking();
  const satuanData = useSatuanKemasan();
  const katalogData = useKatalogAcuan();
  const daftar = daftarData.data ?? [];
  const bahanMaster = katalogData.data?.bahan ?? [];
  const opsiBahan = bahanMaster.filter((b) => b.aktif);
  const satuan = satuanData.data ?? [];
  function segarkan() {
    daftarData.segarkan();
    satuanData.segarkan();
    katalogData.segarkan();
  }
  const namaSatuan = (id?: string) => satuan.find((s) => s.id === id)?.nama ?? "";
  const [item, pilih] = useState<Packing>();
  const [isianAwal, isiIsianAwal] = useState<Packing>();
  const batalUbah = useBatalUbah();
  const [sibuk, setSibuk] = useState(false);
  const [jumlahPemakai, setJumlahPemakai] = useState(0);
  const [ubah, setUbah] = useState(false);
  const [cetak, setCetak] = useState(false);
  const [atur, setAtur] = useState(false);
  const [aturSatuan, setAturSatuan] = useState(false);
  const [galatHapus, setGalatHapus] = useState("");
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
  const dipakai = jumlahPemakai ? alasanHapusAcuan("Packing", jumlahPemakai) : undefined;
  const satuanItem = namaSatuan(item?.satuanId);
  function buka(packing?: Packing, ubah = false) {
    pilih(packing);
    isiIsianAwal(ubah ? packing : undefined);
    setUbah(ubah);
    setPesan("");
    setGalat("");
  }
  function ubahItem(patch: Partial<Packing>) {
    pilih((asal) => asal && { ...asal, ...patch });
  }
  async function simpan() {
    if (!item || !edit || sibuk || (!bolehUbahStatus && !item.aktif)) return;
    const nama = item.nama.trim().replace(/\s+/g, " ");
    if (!cariNama(nama) || nama.length > 40 || !satuanItem ||
      !item.baris.length || item.baris.some((baris) => !(baris.takaran > 0))) {
      setGalat("Isi nama, satuan kemasan, dan setidaknya satu bahan dengan jumlah lebih dari nol.");
      return;
    }
    if (daftar.some((p) => p.id !== item.id && cariNama(p.nama) === cariNama(nama))) {
      setGalat("Nama packing sudah ada.");
      return;
    }
    if (!hitungPacking(item, bahanMaster)) {
      setGalat("Jumlah bahan maksimal tiga desimal.");
      return;
    }
    setSibuk(true);
    setGalat("");
    try {
      await mutasiAcuan("ck_simpan_acuan_packing", {
        id: tersimpan ? item.id : undefined, nama, satuan_kemasan_id: item.satuanId,
        status: item.aktif ? "aktif" : "nonaktif",
        bahan: item.baris.map((b) => ({ bahan_id: b.id, jumlah: b.takaran })),
      });
      segarkan();
      buka();
      setPesan("Acuan Packing berhasil disimpan.");
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Acuan Packing gagal disimpan.");
    } finally {
      setSibuk(false);
    }
  }
  async function hapus() {
    if (!asal || !bolehHapus || sibuk) return;
    setSibuk(true);
    setGalatHapus("");
    try {
      await mutasiAcuan("ck_hapus_acuan_packing", { id: asal.id });
      segarkan();
      buka();
      setKonfirmasiHapus(false);
      setPesan("Acuan Packing berhasil dihapus.");
    } catch (error) {
      const teks = error instanceof Error ? error.message : "Acuan Packing gagal dihapus.";
      const jumlah = teks.match(/^Dipakai di (\d+) resep\.$/i);
      if (jumlah) setJumlahPemakai(Number(jumlah[1]));
      else setGalatHapus(teks);
    } finally {
      setSibuk(false);
    }
  }
  const biayaPacking = item && hitungPacking(item, bahanMaster);
  const baris = item?.baris.flatMap((baris, indeks) => {
    const bahan = bahanMaster.find(({ id }) => id === baris.id);
    return bahan ? [{ baris, bahan, subtotal: angkaModal(biayaPacking?.subtotal[indeks]) }] : [];
  }) ?? [];
  const labelModal = "Modal per " + (satuanItem || "kemasan");
  const modal = item?.baris.length ? rupiah(angkaModal(edit ? biayaPacking?.total : item.modalDb)) : "—";
  const tampil = daftar.filter((p) => cariNama(p.nama).includes(cariNama(cari)));
  const kolom = edit ? [...kolomForm, { nama: "Aksi", ikon: true }] : kolomForm;
  const galatMuat = daftarData.galat || satuanData.galat || katalogData.galat;
  const umpan = galatMuat ? <GalatMuat galat={galatMuat} coba={segarkan} />
    : <UmpanAcuan galat={galat} pesan={pesan} />;

  if (item && tersimpan && !edit && cetak) {
    return <CetakPacking packing={item} bahanMaster={bahanMaster} satuan={satuanItem} href={alamat} kembali={() => setCetak(false)} />;
  }

  const kembali = <Kembali href={alamat} tujuan={judul} aksi={() => buka()} />;
  const bisaCetak = tersimpan && !edit;
  const tombolBuat = bolehUbah && <TombolAksi aksi="tambah" utama disabled={sibuk || !katalogData.data || !satuanData.data} onClick={() => buka({
    id: crypto.randomUUID(), kode: "",
    nama: "", satuanId: "", aktif: true, baris: [],
  }, true)}>Tambah Acuan Packing</TombolAksi>;

  return <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    {!item ? <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1"><h1 className={judulHalaman}>{judul}</h1></div>
        {tombolBuat}
      </div>
      {umpan}
      <TabelCK judul={judul} kolom={kolomDaftar} kolomAngka={["Jumlah bahan", "Modal packing"]}
        kosong={{ judul: "Belum ada acuan packing", catatan: "Tambah acuan packing pertama.", aksi: tombolBuat,
          reset: !!(cari.trim() || status.length) && (() => { setCari(""); setStatus([]); setHalaman(1); }) }}
        memuat={!daftarData.data && daftarData.menyegarkan} menyegarkan={!!daftarData.data && daftarData.menyegarkan}
        toolbar={<ProductFilter label="Status" values={["Aktif", "Nonaktif"]} selected={status}
          statusBaris={tampil.map(statusPacking)} onChange={(nilai) => { setStatus(nilai); setHalaman(1); }} />}
        page={halaman} setPage={setHalaman} aksi
        cari={<Input type="search" aria-label="Cari packing" placeholder="Cari packing"
          value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
        rows={tampil.filter((p) => !status.length || status.includes(statusPacking(p))).map((p) => ({
          id: p.id,
          sel: [p.nama, namaSatuan(p.satuanId), formatNumber(p.baris.length), rupiah(angkaModal(p.modalDb)),
            <Status key="status" nilai={statusPacking(p)} />],
          aksi: <AksiBaris nama={p.nama} jumlahMaks={2} tindakan={[
            { nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => buka(p) },
            ...(bolehUbah ? [{ nama: "Ubah", ikon: ikonAksi.ubah, jalankan: () => buka(p, true) }] : []),
          ]} />,
        }))} />
    </section> : <DuaKolom jenis="acuan"
      kepala={<><KepalaDetail judul={judul} status={item.aktif ? "Aktif" : "Nonaktif"}
        identitas={item.kode + (item.nama ? " · " + item.nama : "")}
        kembali={kembali} />{umpan}</>}
      ringkasan={<RincianModal judul="Modal packing" keterangan={"Kode " + item.kode} baris={[
        ...baris.map(({ bahan, subtotal }) => ({ label: bahan.nama, nilai: rupiah(subtotal) })),
        { label: labelModal, nilai: modal, garis: true, tebal: true },
      ]} />}
      bilah={(bolehUbah || bisaCetak) && <BilahAcuan label={labelModal} nilai={modal}
        sekunder={[
          bolehHapus && tersimpan && { aksi: "hapus", label: "Hapus", merusak: true,
            jalankan: () => { setJumlahPemakai(0); setGalatHapus(""); setKonfirmasiHapus(true); } },
          edit && { aksi: "batal", label: "Batal", disabled: sibuk,
            jalankan: () => batalUbah.batal(JSON.stringify(isianAwal) !== JSON.stringify(item), () => buka(asal)) },
          bisaCetak && bolehUbah && { aksi: "cetak", label: "Cetak", jalankan: () => setCetak(true) },
        ]}
        utama={edit ? <TombolAksi aksi="simpan" utama disabled={sibuk} onClick={() => void simpan()}>Simpan</TombolAksi>
          : bolehUbah ? <TombolAksi aksi="ubah" utama onClick={() => buka(item, true)}>Ubah</TombolAksi>
          : bisaCetak && <TombolAksi aksi="cetak" utama onClick={() => setCetak(true)}>Cetak</TombolAksi>} />}>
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
            <TableCell className={selBeku}><LabelBarangHP>Bahan Baku</LabelBarangHP><NamaBaris nama={bahan.nama} keterangan={hargaDalamSatuan(bahan.harga, bahan.satuan, 1)} /></TableCell>
            <TableCell angka className="min-w-20"><LabelBarangHP>Jumlah</LabelBarangHP>{edit
              ? <Angka ringkas label={"Jumlah " + bahan.nama} nilai={baris.takaran} ubah={(takaran) => ubahItem({
                baris: item.baris.map((r) => r.id === bahan.id ? { ...r, takaran } : r),
              })} />
              : <TeksSel>{formatNumber(baris.takaran)}</TeksSel>}</TableCell>
            <TableCell><LabelBarangHP>Satuan</LabelBarangHP><TeksSel>{bahan.satuan}</TeksSel></TableCell><TableCell angka><LabelBarangHP>Subtotal</LabelBarangHP><TeksSel>{rupiah(subtotal)}</TeksSel></TableCell>
            {edit && <TableCell className="max-sm:col-start-2 max-sm:text-right"><HapusBaris nama={bahan.nama} hapus={() => ubahItem({ baris: item.baris.filter((r) => r.id !== bahan.id) })} /></TableCell>}
          </TableRow>)}
        </TabelIsian>
      </Kartu>
    </DuaKolom>}
    {item && edit && aturSatuan && <AturKategori jenis="satuan" data={satuan} tutup={() => setAturSatuan(false)}
      tambah={async (nama) => { await simpanSatuanKemasan(nama); segarkan(); }}
      ubah={async (id, nama) => { await simpanSatuanKemasan(nama, id); segarkan(); }}
      hapus={async (id) => {
        await hapusSatuanKemasan(id);
        segarkan();
        if (item.satuanId === id) ubahItem({ satuanId: "" });
      }} />}
    {batalUbah.dialog}
    {asal && bolehHapus && <DialogHapus open={konfirmasiHapus} sibuk={sibuk} nama="Acuan Packing"
      identitas={[{ label: "Nama", value: asal.nama }]}
      deskripsi={asal.nama + " akan dihapus dari daftar Acuan Packing."}
      tertolak={!!dipakai} pesanTertolak={dipakai && <><p className="font-semibold">Masih dipakai</p><p className="mt-1">{dipakai}</p></>}
      tutup={() => setKonfirmasiHapus(false)} konfirmasi={hapus} labelAksi="Hapus Acuan Packing">
      {galatHapus && <PesanInduk gagal>{galatHapus}</PesanInduk>}
    </DialogHapus>}
    {item && edit && atur && <DialogAtur judul="Atur Bahan" opsi={opsiBahan} tabel="bahan" terpilih={item.baris.map(({ id }) => id)}
      tutup={() => setAtur(false)} simpan={(ids) => {
        ubahItem({ baris: ids.map((id) => item.baris.find((r) => r.id === id) ?? { id, takaran: 1 }) });
        setAtur(false);
      }} />}
  </div>;
}
