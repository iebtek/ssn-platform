"use client";

import { useState } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { useAkses } from "../../masuk/sesi";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../_bersama/aksi-baris";
import { KepalaDetail } from "../_bersama/kepala-detail";
import { Status } from "../_bersama/status";
import { TableCell, TableRow } from "../_bersama/tabel-dasar";
import { judulHalaman, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { DuaKolom, BilahAcuan } from "../_bersama/dua-kolom";
import { Angka, cariNama, DialogAtur, HapusBaris, hargaDalamSatuan, Kartu, Kembali, namaBersih, NamaBaris,
  NamaIsian, PilihIsian, RincianModal, rupiah, selBeku, StatusIsian, TabelIsian, tandaPrototipe, TombolAtur, UmpanAcuan } from "../acuan-produksi/form";
import { bahanContoh, kategoriBahanContoh } from "../acuan-produksi/contoh";
import { simpanPacking, useDaftarPacking } from "../acuan-produksi/data-acuan";
import { modalPacking, type Packing } from "../acuan-produksi/resep";

const judul = "Acuan Packing";
const alamat = "/central-kitchen/acuan-packing/";
const satuan = ["botol", "pouch", "pcs", "pack"];
const kolomDaftar = ["Nama packing", "Satuan", "Jumlah bahan", "Modal packing", "Status"];
const kolomForm = [{ nama: "Bahan Baku" }, { nama: "Jumlah", angka: true }, { nama: "Satuan" }, { nama: "Subtotal", angka: true }];
const opsiBahan = bahanContoh.map((b) => ({ ...b, kategori: kategoriBahanContoh(b.id) }));

export default function AcuanPacking() {
  const akses = useAkses();
  const bolehUbah = akses.status === "aktif" && (akses.peran === "owner" || akses.peran === "manager");
  const daftar = useDaftarPacking();
  const [item, pilih] = useState<Packing>();
  const [ubah, setUbah] = useState(false);
  const [atur, setAtur] = useState(false);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(1);
  const edit = ubah && bolehUbah;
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
    if (!item || !edit) return;
    const nama = item.nama.trim().replace(/\s+/g, " ");
    if (!namaBersih(nama) || nama.length > 40 || !item.satuan ||
      !item.baris.length || item.baris.some((baris) => !(baris.takaran > 0))) {
      setGalat("Isi nama, satuan kemasan, dan setidaknya satu bahan dengan jumlah lebih dari nol.");
      return;
    }
    if (daftar.some((p) => p.id !== item.id && namaBersih(p.nama) === namaBersih(nama))) {
      setGalat("Nama packing sudah ada.");
      return;
    }
    simpanPacking({ ...item, nama });
    buka();
    setPesan("Acuan Packing berhasil disimpan.");
  }
  const baris = item?.baris.flatMap((baris) => {
    const bahan = bahanContoh.find(({ id }) => id === baris.id);
    return bahan ? [{ baris, bahan, subtotal: baris.takaran * (bahan.harga ?? Number.NaN) }] : [];
  }) ?? [];
  const labelModal = "Modal per " + (item?.satuan || "kemasan");
  const modal = item?.baris.length ? rupiah(modalPacking(item, bahanContoh)) : "—";
  const tampil = daftar.filter((p) => cariNama(p.nama).includes(cariNama(cari)));
  const kolom = edit ? [...kolomForm, { nama: "Aksi", ikon: true }] : kolomForm;
  const umpan = <UmpanAcuan galat={galat} pesan={pesan} />;

  return <div className="flex min-w-0 flex-1 flex-col gap-4">
    {!item ? <section className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">{tandaPrototipe}<h1 className={judulHalaman}>{judul}</h1></div>
        {bolehUbah && <Button className={tombolUtamaHP} onClick={() => buka({
          id: crypto.randomUUID(), kode: "PK-" + String(daftar.length + 3).padStart(3, "0"),
          nama: "", satuan: "", aktif: true, baris: [],
        }, true)}><Plus />Tambah Acuan Packing</Button>}
      </div>
      {umpan}
      <TabelCK judul={judul} kolom={kolomDaftar} kolomAngka={["Jumlah bahan", "Modal packing"]} toolbar={null}
        page={halaman} setPage={setHalaman} aksi
        cari={<Input type="search" aria-label="Cari packing" placeholder="Cari packing" className="min-w-0 md:max-w-sm"
          value={cari} onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
        rows={tampil.map((p) => ({
          id: p.id,
          sel: [p.nama, p.satuan, formatNumber(p.baris.length), rupiah(modalPacking(p, bahanContoh)),
            <Status key="status" nilai={p.aktif ? "Aktif" : "Nonaktif"} />],
          aksi: <AksiBaris nama={p.nama} jumlahMaks={2} tindakan={[
            { nama: "Lihat", ikon: Eye, jalankan: () => buka(p) },
            ...(bolehUbah ? [{ nama: "Ubah", ikon: Pencil, jalankan: () => buka(p, true) }] : []),
          ]} />,
        }))} />
    </section> : <DuaKolom jenis="acuan"
      kepala={<>{tandaPrototipe}<KepalaDetail judul={judul} status={item.aktif ? "Aktif" : "Nonaktif"}
        identitas={item.kode + (item.nama ? " · " + item.nama : "")} kembali={<Kembali href={alamat} tujuan={judul} aksi={() => buka()} />} />{umpan}</>}
      ringkasan={<RincianModal judul="Modal packing" keterangan={"Kode " + item.kode} baris={[
        ...baris.map(({ bahan, subtotal }) => ({ label: bahan.nama, nilai: rupiah(subtotal) })),
        { label: labelModal, nilai: modal, garis: true, tebal: true },
      ]} />}
      bilah={edit ? <BilahAcuan label={labelModal} nilai={modal}>
        <Button className={tombolUtamaHP} variant="outline" onClick={() => buka()}>Batal</Button>
        <Button className={tombolUtamaHP} onClick={simpan}>Simpan</Button>
      </BilahAcuan> : bolehUbah ? <BilahAcuan label={labelModal} nilai={modal}>
        <Button className={tombolUtamaHP} onClick={() => buka(item, true)}>Ubah</Button>
      </BilahAcuan> : undefined}>
      <Kartu judul="Informasi">
        <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
          <NamaIsian id="packing-nama" label="Nama packing" nilai={item.nama} batas={40}
            ubah={edit ? (nama) => ubahItem({ nama }) : undefined} />
          <PilihIsian id="packing-satuan" label="Satuan kemasan" nilai={item.satuan} opsi={satuan}
            ubah={edit ? (satuan) => ubahItem({ satuan }) : undefined} />
          <StatusIsian aktif={item.aktif} ubah={edit ? (aktif) => ubahItem({ aktif }) : undefined} />
        </div>
      </Kartu>
      <Kartu judul="Komposisi" keterangan={"untuk 1 " + (item.satuan || "kemasan")}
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
    {item && edit && atur && <DialogAtur judul="Atur Bahan" opsi={opsiBahan} tabel="bahan" terpilih={item.baris.map(({ id }) => id)}
      tutup={() => setAtur(false)} simpan={(ids) => {
        ubahItem({ baris: ids.map((id) => item.baris.find((r) => r.id === id) ?? { id, takaran: 1 }) });
        setAtur(false);
      }} />}
  </div>;
}
