"use client";

import { useState } from "react";
import { Switch } from "@ssn/ui/components/switch";
import { validasiTangga } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { formatRupiah } from "../../central-kitchen/_bersama/format-rupiah";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { angkaLokal, bacaAngka, simpanPengaturan, type AturanKebutuhan } from "./data";
import { TabelJadwal, type LayarTab, type PesanJadwal } from "./tabel-jadwal";

const SAKLAR = [
  ["libur_berurutan", "Libur berurutan untuk 5 hari kerja"],
  ["cek_kasir", "Hari tanpa Kasir"],
] as const;

type Draf = Pick<AturanKebutuhan, "libur_berurutan" | "cek_kasir"> & {
  tangga: { id: number; omzet: string; orang: string }[];
  pengali_merah: string;
};

function drafAwal(aturan: AturanKebutuhan): Draf {
  return {
    ...aturan,
    tangga: aturan.tangga.map(({ omzet, orang }, id) => ({ id, omzet: angkaLokal(omzet), orang: angkaLokal(orang) })),
    pengali_merah: angkaLokal(aturan.pengali_merah),
  };
}

export function Kebutuhan(layar: LayarTab) {
  const { kebutuhan, boleh_ubah, hari_ini } = layar.data;
  const [asal, setAsal] = useState<{ draf: Draf; revisi: number; hari: string }>();
  const [draf, setDraf] = useState<Draf>();
  const [pesan, setPesan] = useState<PesanJadwal>();
  const [sibuk, setSibuk] = useState(false);
  const blokir = sibuk || layar.menyegarkan;
  const tampil = draf ?? drafAwal(kebutuhan.aturan);

  function mulai() {
    const salinan = drafAwal(kebutuhan.aturan);
    setAsal({ draf: salinan, revisi: kebutuhan.revisi, hari: hari_ini });
    setDraf(salinan);
    setPesan(undefined);
  }

  function ubahBaris(id: number, kunci: "omzet" | "orang", nilai: string) {
    setDraf((lama) => lama && {
      ...lama, tangga: lama.tangga.map((item) => item.id === id ? { ...item, [kunci]: nilai } : item),
    });
  }

  async function simpan() {
    if (!asal || !draf) return;
    setSibuk(true);
    setPesan(undefined);
    try {
      const tangga = draf.tangga.map(({ omzet, orang }) => ({
        omzet: bacaAngka(omzet, "ambang omzet", 0, Number.MAX_SAFE_INTEGER),
        orang: bacaAngka(orang, "kebutuhan orang", 1, 9),
      }));
      const pengali_merah = bacaAngka(draf.pengali_merah, "pengali tanggal merah", 1, 10, 2);
      const galat = validasiTangga(tangga, pengali_merah);
      if (galat) throw new Error(galat);
      await simpanPengaturan({ tab: "kebutuhan", hari_ini: asal.hari, revisi: asal.revisi, aturan: {
        tangga, pengali_merah, libur_berurutan: draf.libur_berurutan, cek_kasir: draf.cek_kasir,
      } });
      setDraf(undefined);
      layar.segarkan();
      setPesan({ teks: "Kebutuhan orang tersimpan." });
    } catch (e) {
      setPesan({ teks: e instanceof Error ? e.message : "Kebutuhan orang belum tersimpan.", gagal: true });
    } finally {
      setSibuk(false);
    }
  }

  return <TabelJadwal layar={layar} sibuk={sibuk} pesan={pesan} tinggiSesuaiIsi edit={draf && {
    berubah: JSON.stringify(draf) !== JSON.stringify(asal?.draf),
    buang: () => { setDraf(undefined); setPesan(undefined); },
    simpan: () => void simpan(),
  }} tabel={{
    judul: "Tangga kebutuhan orang", kolom: ["Omzet mulai (Rp)", "Butuh (orang)"], kolomAngka: ["Omzet mulai (Rp)", "Butuh (orang)"],
    rows: tampil.tangga.map(({ id, omzet, orang }, i) => ({
      id: String(id),
      sel: [
        draf && i > 0 ? <InputAngka aria-label={"Ambang omzet " + (i + 1)} value={omzet} disabled={blokir} desimal={0}
          ubah={(nilai) => ubahBaris(id, "omzet", nilai)} /> : formatRupiah(kebutuhan.aturan.tangga[i]?.omzet ?? 0),
        draf ? <InputAngka aria-label={"Butuh orang " + (i + 1)} value={orang} disabled={blokir} desimal={0}
          ubah={(nilai) => ubahBaris(id, "orang", nilai)} /> : orang,
      ],
      aksi: <AksiBaris nama={"tangga " + (i + 1)} jumlahMaks={2} tindakan={blokir || draf && i === 0 ? [] : draf ? [{
        nama: "Hapus", ikon: ikonAksi.hapus,
        jalankan: () => setDraf({ ...draf, tangga: draf.tangga.filter((item) => item.id !== id) }),
      }] : [{ nama: "Ubah", ikon: ikonAksi.ubah, jalankan: mulai }]} />,
    })),
    aksi: boleh_ubah,
    toolbar: draf && <TombolAksi aksi="tambah" disabled={blokir || draf.tangga.length >= 10} onClick={() =>
      setDraf({ ...draf, tangga: [...draf.tangga, { id: Math.max(...draf.tangga.map((item) => item.id)) + 1, omzet: "", orang: "" }] })
    }>Tambah baris</TombolAksi>,
  }}>
    <div className="grid gap-3 text-sm">
      <label className="grid gap-1">
        <span className="font-medium">Pengali tanggal merah</span>
        {draf
          ? <InputAngka className="w-fit" value={tampil.pengali_merah} disabled={blokir} desimal={2}
              ubah={(pengali_merah) => setDraf({ ...draf, pengali_merah })} />
          : <span>{tampil.pengali_merah} × omzet acuan</span>}
      </label>
      <fieldset>
        <legend className="mb-1 font-medium">Peringatan jadwal</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {SAKLAR.map(([kunci, label]) => <label key={kunci} className="flex items-center gap-2">
            <Switch aria-label={label} checked={tampil[kunci]} disabled={!draf || blokir}
              onCheckedChange={(aktif) => draf && setDraf({ ...draf, [kunci]: aktif })} />
            <span>{label}</span>
          </label>)}
        </div>
      </fieldset>
    </div>
  </TabelJadwal>;
}
