"use client";

import { useState } from "react";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { Status } from "../../central-kitchen/_bersama/status";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { hrd, namaOutlet, type Isi, type Karyawan } from "../../head-office/data-karyawan/data";
import { Bagian, diri, Nilai, rekening } from "../../head-office/data-karyawan/isian";
import { PanelSensitif } from "../../head-office/data-karyawan/panel-sensitif";
import { FormPengajuan } from "../../head-office/data-karyawan/form-pengajuan";
import { useAkses } from "../../masuk/sesi";

import { komunikasi } from "../../_hrd/komunikasi-data";
import { SalinanSPKDataDiri } from "../../_hrd/salinan-spk";

const muat = async () => {
  const [data, status] = await Promise.all([komunikasi<Karyawan | null>("hrd_data_diri"), hrd("hrd_status_pengajuan")]);
  return { data, status };
};

function DataDiriTertaut({ crew }: { crew: boolean }) {
  const hasil = useMuatDaftar(muat);
  const [edit, setEdit] = useState(false);
  const data = hasil.data?.data;
  if (hasil.galat) return <GalatMuat galat="Data diri belum bisa dimuat." coba={hasil.segarkan} />;
  if (!hasil.data) return <GarisMemuat />;
  if (!data) return <p>Data diri belum tersedia.</p>;
  const pengajuan = hasil.data.status;
  const status = pengajuan?.jenis === "perubahan" && (pengajuan.status === "Menunggu" || pengajuan.status === "Ditolak") ? pengajuan : undefined;
  const lokasi = namaOutlet({ id: data.outlet_id, nama: data.outlet });
  if (edit) return <FormPengajuan jenis="perubahan" outlet={[]} awal={data as Isi} kembali={() => setEdit(false)}
    selesai={() => { setEdit(false); hasil.segarkan(); }} />;
  return <section className={formHalaman}>
    <header className="space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight">Data diri</h1>
      <p className="text-sm text-muted-foreground">ID {data.id} · {data.jabatan} · {lokasi}{data.tanggal_tercatat ? " · bergabung " + formatTanggal(data.tanggal_tercatat) : ""}</p>
    </header>
    {status?.status === "Menunggu" && <PesanInduk menunggu><div className="space-y-1">
      <p>Pengajuan perubahan · <Status nilai="Menunggu" /></p>
      <p>HRD sedang memeriksa perubahan data Anda.</p>
    </div></PesanInduk>}
    {status?.status === "Ditolak" && <PesanInduk gagal><div className="space-y-1">
      <p>Pengajuan perubahan · <Status nilai="Ditolak" /></p>
      <p>Alasan: {status.catatan}</p>
    </div></PesanInduk>}
    <div className="grid gap-4 lg:grid-cols-2">
      <Bagian judul="Data diri"><Nilai daftar={["nama_lengkap","nama_panggilan",...diri.filter((k) => !crew || k !== "nik")]} data={{ ...data, ...data.rahasia }} /></Bagian>
      <Bagian judul="Rekening"><Nilai daftar={rekening.filter((k) => !crew || k !== "nomor_rekening")} data={{ ...data, ...data.rahasia }} /></Bagian>
    </div>
    {crew && <PanelSensitif key={data.id} samar={{ ...data.rahasia, email_login: data.email_login ?? null }}
      ambil={() => hrd("hrd_buka_data_diri")} />}
    <SalinanSPKDataDiri />
    <BilahAksi ringkasan={<p className="text-sm text-muted-foreground">Perubahan rekening/NIK diperiksa HRD</p>}
      utama={<TombolAksi aksi="ubah" disabled={status?.status === "Menunggu"} onClick={() => setEdit(true)}>Ajukan perubahan</TombolAksi>} />
  </section>;
}
export default function DataDiri() {
  const akses = useAkses();
  return akses.status === "aktif" && akses.teamOutlet ? <DataDiriTertaut crew={String(akses.peran) === "crew"} /> : <section className="space-y-2">
    <h1 className="text-2xl font-semibold">Data diri</h1><p>{akses.status === "aktif" && akses.peran === "owner"
      ? "Akun ini belum tertaut ke data karyawan" : "Data diri tersedia untuk akun yang terhubung ke data karyawan."}</p>
  </section>;
}
