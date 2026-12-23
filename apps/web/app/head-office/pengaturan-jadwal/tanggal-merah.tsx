"use client";

import { useState } from "react";
import { db } from "@ssn/db";
import { Input } from "@ssn/ui/components/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { DialogHapus } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat } from "../../central-kitchen/_bersama/muat";
import { PilihBulan } from "../../central-kitchen/_bersama/pilih-bulan";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { labelBulanJadwal, useBulanJadwal } from "./bulan";
import { periksaRPC, type TanggalMerah } from "./data";
import { TabelJadwal, type LayarTab, type PesanJadwal } from "./tabel-jadwal";

function opsiBulan(hari: string) {
  const awal = new Date(hari.slice(0, 7) + "-01T00:00:00Z");
  return Array.from({ length: 25 }, (_, indeks) => {
    const tanggal = new Date(awal);
    tanggal.setUTCMonth(awal.getUTCMonth() + indeks - 12);
    return tanggal.toISOString().slice(0, 10);
  });
}

export function TanggalMerahJadwal(layar: LayarTab) {
  const bulanIni = layar.data.hari_ini.slice(0, 7) + "-01";
  const [bulan, pilihBulan] = useState(bulanIni);
  const hasil = useBulanJadwal(bulan);
  const [tambah, setTambah] = useState(false);
  const [hapus, setHapus] = useState<TanggalMerah>();
  const [tanggal, setTanggal] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [pesan, setPesan] = useState<PesanJadwal>();
  const [galatDialog, setGalatDialog] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const rows = (hasil.data?.tanggal_merah ?? []).filter((r) => r.tanggal.startsWith(bulan.slice(0, 7)));
  const penuh = rows.filter(({ sumber }) => sumber === "hrd").length >= 10;
  const valid = tanggal.startsWith(bulan.slice(0, 7)) && keterangan.trim();
  const bolehUbah = layar.data.boleh_ubah;

  async function simpan(p_tanggal: string, p_keterangan?: string) {
    setSibuk(true);
    setGalatDialog("");
    try {
      const res = await db().rpc("hrd_ubah_tanggal_merah_jadwal", {
        p_tanggal, ...(p_keterangan === undefined ? {} : { p_keterangan }),
      });
      periksaRPC(res.error);
      setTambah(false);
      setHapus(undefined);
      setPesan({ teks: p_keterangan === undefined ? "Tanggal merah dihapus." : "Tanggal merah tersimpan." });
      hasil.segarkan();
    } catch (e) {
      setGalatDialog(e instanceof Error ? e.message : "Tanggal merah belum bisa diubah.");
    } finally {
      setSibuk(false);
    }
  }

  return <>
    <TabelJadwal layar={layar} sibuk={sibuk} pesan={pesan} tabel={{
      judul: "Tanggal merah", kolom: ["Tanggal", "Keterangan", "Sumber"], aksi: bolehUbah,
      memuat: hasil.menyegarkan && !hasil.data,
      pesan: hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />,
      kosong: { judul: "Belum ada tanggal merah", catatan: "Tanggal libur akan muncul setelah disinkronkan atau ditambahkan.",
        reset: bulan !== bulanIni && (() => { pilihBulan(bulanIni); setPesan(undefined); }) },
      toolbar: <>
        <PilihBulan label="Bulan tanggal merah" nilai={bulan} opsi={opsiBulan(layar.data.hari_ini)}
          ubah={(nilai) => { pilihBulan(nilai); setPesan(undefined); }} disabled={sibuk} />
        {bolehUbah && <TombolAksi aksi="tambah" disabled={sibuk || hasil.menyegarkan || penuh} onClick={() => {
          setTanggal(bulan);
          setKeterangan("");
          setPesan(undefined);
          setGalatDialog("");
          setTambah(true);
        }}>Tambah tanggal</TombolAksi>}
      </>,
      rows: rows.map((row) => ({
        id: row.tanggal,
        sel: [formatTanggal(row.tanggal), row.keterangan, row.sumber === "hrd" ? "HRD" : "Google"],
        aksi: <AksiBaris nama={formatTanggal(row.tanggal)} jumlahMaks={2} tindakan={sibuk ? [] : [{
          nama: "Hapus", ikon: ikonAksi.hapus, jalankan: () => {
            setPesan(undefined);
            setGalatDialog("");
            setHapus(row);
          },
        }]} />,
      })),
    }}>
      <p className="text-sm text-muted-foreground">{rows.length} dari maks. 10 tanggal · {labelBulanJadwal(bulan)}</p>
    </TabelJadwal>
    {tambah && <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) setTambah(false); }}>
      <DialogContent showCloseButton={!sibuk} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
        <DialogHeader className="border-b pb-4 text-left">
          <DialogTitle>Tambah tanggal merah</DialogTitle>
          <DialogDescription>Pilih tanggal di {labelBulanJadwal(bulan)}.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 overflow-y-auto">
          <div className="grid gap-1 text-sm">
            <label htmlFor="tanggal-merah">Tanggal</label>
            <PilihTanggal id="tanggal-merah" nilai={tanggal} ubah={setTanggal} disabled={sibuk} />
          </div>
          <label className="grid gap-1 text-sm">
            Keterangan
            <Input value={keterangan} onChange={(e) => setKeterangan(e.target.value)} maxLength={120} disabled={sibuk} />
          </label>
          {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
        </div>
        <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
          <TombolAksi aksi="batal" disabled={sibuk} onClick={() => setTambah(false)}>Batal</TombolAksi>
          <TombolAksi aksi="simpan" utama disabled={sibuk || !valid}
            onClick={() => void simpan(tanggal, keterangan.trim())}>Simpan</TombolAksi>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
    {hapus && <DialogHapus open nama="tanggal merah" identitas={[{ label: "Tanggal", value: formatTanggal(hapus.tanggal) }, { label: "Nama libur", value: hapus.keterangan }]} sibuk={sibuk}
      deskripsi="Tanggal ini akan dihitung sebagai hari biasa dan tetap disembunyikan setelah sinkron ulang."
      tutup={() => setHapus(undefined)} konfirmasi={() => simpan(hapus.tanggal)}>
      {galatDialog && <PesanInduk gagal>{galatDialog}</PesanInduk>}
    </DialogHapus>}
  </>;
}
