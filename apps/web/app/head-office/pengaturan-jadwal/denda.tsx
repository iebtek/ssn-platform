"use client";

import { useState } from "react";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { formatRupiah } from "../../central-kitchen/_bersama/format-rupiah";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { angkaLokal, bacaAngka, simpanPengaturan, type DendaJadwal } from "./data";
import { TabelJadwal, type LayarTab, type PesanJadwal } from "./tabel-jadwal";

type Draf = { jenjang: { menit: string; nominal: string; id: number }[]; lebihDari: string; pengali: string };

function drafAwal(aturan: DendaJadwal): Draf {
  return {
    jenjang: aturan.jenjang.map(({ menit, nominal }, id) => ({ menit: angkaLokal(menit), nominal: angkaLokal(nominal), id })),
    lebihDari: angkaLokal(aturan.lebih_dari),
    pengali: angkaLokal(aturan.pengali),
  };
}

export function Denda(layar: LayarTab) {
  const { denda, boleh_ubah, hari_ini } = layar.data;
  const [asal, setAsal] = useState<{ draf: Draf; revisi: number; hari: string }>();
  const [draf, setDraf] = useState<Draf>();
  const [pesan, setPesan] = useState<PesanJadwal>();
  const [sibuk, setSibuk] = useState(false);
  const blokir = sibuk || layar.menyegarkan;
  const tampil = draf ?? drafAwal(denda.aturan);

  function mulai() {
    const salinan = drafAwal(denda.aturan);
    setAsal({ draf: salinan, revisi: denda.revisi, hari: hari_ini });
    setDraf(salinan);
    setPesan(undefined);
  }

  function ubahJenjang(id: number, kunci: "menit" | "nominal", nilai: string) {
    setDraf((lama) => lama && {
      ...lama, jenjang: lama.jenjang.map((item) => item.id === id ? { ...item, [kunci]: nilai } : item),
    });
  }

  async function simpan() {
    if (!draf || !asal) return;
    setSibuk(true);
    setPesan(undefined);
    try {
      await simpanPengaturan({ tab: "denda", hari_ini: asal.hari, revisi: asal.revisi, aturan: {
        jenjang: draf.jenjang.map(({ menit, nominal }) => ({
          menit: bacaAngka(menit, "mulai menit", 1, 1439),
          nominal: bacaAngka(nominal, "denda", 0, 2147483647),
        })),
        lebih_dari: bacaAngka(draf.lebihDari, "jumlah telat sebulan", 0, 31),
        pengali: bacaAngka(draf.pengali, "pengali denda", 1, 10, 2),
      } });
      setDraf(undefined);
      layar.segarkan();
      setPesan({ teks: "Denda telat tersimpan." });
    } catch (e) {
      setPesan({ teks: e instanceof Error ? e.message : "Denda telat belum tersimpan.", gagal: true });
    } finally {
      setSibuk(false);
    }
  }

  const aksiUbah = (nama: string) => <AksiBaris nama={nama} jumlahMaks={2} disabled={blokir}
    tindakan={[{ nama: "Ubah", ikon: ikonAksi.ubah, jalankan: mulai }]} />;
  const rows = tampil.jenjang.map(({ id, menit, nominal }, i) => {
    const nama = i === 0 ? "Telat ringan" : i === tampil.jenjang.length - 1 ? "Telat berat" : "Telat tingkat " + (i + 1);
    const berikut = denda.aturan.jenjang[i+1]?.menit;
    const batas = berikut ? menit + "–" + (berikut - 1) + " mnt" : "Mulai " + menit + " mnt";
    return {
      id: String(id), sel: [nama,
        draf ? <InputAngka className="w-16" aria-label={"Mulai menit " + (i + 1)} value={menit} disabled={blokir} desimal={0}
          ubah={(nilai) => ubahJenjang(id, "menit", nilai)} /> : batas,
        draf ? <InputAngka className="w-20 text-right" aria-label={"Denda tingkat " + (i + 1)} value={nominal} disabled={blokir} desimal={0}
          ubah={(nilai) => ubahJenjang(id, "nominal", nilai)} /> : formatRupiah(denda.aturan.jenjang[i].nominal),
      ],
      aksi: draf ? <AksiBaris nama={nama} jumlahMaks={2} tindakan={draf.jenjang.length < 2 || blokir ? [] : [{
        nama: "Hapus", ikon: ikonAksi.hapus,
        jalankan: () => setDraf({ ...draf, jenjang: draf.jenjang.filter((item) => item.id !== id) }),
      }]} /> : aksiUbah(nama),
    };
  });
  rows.push({
    id: "sering", sel: ["Telat sering",
      draf ? <InputAngka className="w-16" aria-label="Lebih dari berapa kali sebulan" value={draf.lebihDari} disabled={blokir} desimal={0}
        ubah={(lebihDari) => setDraf({ ...draf, lebihDari })} /> : "Lebih dari " + tampil.lebihDari + " kali/bulan",
      draf ? <InputAngka className="w-20 text-right" aria-label="Pengali seluruh denda sebulan" value={draf.pengali} disabled={blokir} desimal={2}
        ubah={(pengali) => setDraf({ ...draf, pengali })} /> : "Semua denda × " + tampil.pengali,
    ], aksi: draf ? <></> : aksiUbah("Telat sering"),
  });

  return <TabelJadwal layar={layar} sibuk={sibuk} pesan={pesan} edit={draf && {
    berubah: JSON.stringify(draf) !== JSON.stringify(asal?.draf),
    buang: () => { setDraf(undefined); setPesan(undefined); },
    simpan: () => void simpan(),
  }} tabel={{
    judul: "Denda telat", kolom: ["Aturan", "Batas", "Denda"], kolomAngka: ["Denda"],
    rows, aksi: boleh_ubah,
    toolbar: draf && <TombolAksi aksi="tambah" disabled={blokir || draf.jenjang.length >= 10} onClick={() =>
      setDraf({ ...draf, jenjang: [...draf.jenjang, { id: Math.max(...draf.jenjang.map((item) => item.id)) + 1, menit: "", nominal: "" }] })
    }>Tambah aturan</TombolAksi>,
  }}>
    <p className="text-sm text-muted-foreground">Aturan berlaku untuk semua Outlet. Pengali berlaku pada seluruh denda telat bulan tersebut.</p>
  </TabelJadwal>;
}
