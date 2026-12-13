"use client";

import { useState } from "react";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { TindakanBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { DialogTolakAbsen } from "../periksa-foto/dialog-alasan";
import { labelHari } from "../periksa-foto/data";
import { labelSebab, putusHari, type BarisTemuan } from "./data";

export function usePutusanHari(segarkan: () => void, selesai: () => void) {
  const [tolak, setTolak] = useState<BarisTemuan[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; gagal: boolean }>();
  async function simpan(rows: BarisTemuan[], putusan: "sah" | "tolak", alasan?: string) {
    setPesan(undefined);
    const jumlah = await putusHari(rows,putusan,alasan);
    setTolak([]);
    selesai();
    segarkan();
    setPesan({ teks: formatNumber(jumlah) + (putusan === "sah" ? " hari disahkan." : " hari ditolak."), gagal: false });
  }
  async function sah(rows: BarisTemuan[]) {
    setSibuk(true);
    try { await simpan(rows,"sah"); }
    catch (e) { setPesan({ teks: e instanceof Error ? e.message : "Putusan absen belum bisa disimpan.", gagal: true }); }
    finally { setSibuk(false); }
  }
  function mintaTolak(rows: BarisTemuan[]) {
    setPesan(undefined);
    setTolak(rows);
  }
  return {
    sibuk,
    pesan: pesan && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>,
    aksi: (baris: BarisTemuan): TindakanBaris[] => [
      { nama: "Sah", ikon: ikonAksi.setujui, jalankan: () => void sah([baris]) },
      { nama: "Tolak", ikon: ikonAksi.batal, jalankan: () => mintaTolak([baris]) },
    ],
    massal: (rows: BarisTemuan[], disabled: boolean) => <>
      <TombolAksi aksi="batal" disabled={sibuk || disabled} onClick={() => mintaTolak(rows)}>Tolak terpilih</TombolAksi>
      <TombolAksi aksi="setujui" utama disabled={sibuk || disabled} onClick={() => void sah(rows)}>Sah terpilih</TombolAksi>
    </>,
    dialog: tolak.length > 0 && <DialogTolakAbsen
      judul={tolak.length === 1 ? "Tolak absen " + formatNamaOrang(tolak[0].nama) + "?" : "Tolak " + formatNumber(tolak.length) + " absen terpilih?"}
      deskripsi={(tolak.length === 1 ? labelHari(tolak[0].tanggal) + " · " + labelSebab(tolak[0].sebab) + ". " : "") +
        "Hari yang ditolak tidak dihitung. Crew menerima alasan melalui lonceng dan dapat membuka Riwayat absen untuk Banding."}
      tutup={() => setTolak([])} simpan={(alasan) => simpan(tolak,"tolak",alasan)} />,
  };
}
