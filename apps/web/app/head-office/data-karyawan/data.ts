"use client";

import { db, pesanGalatCK } from "@ssn/db";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";

export type Outlet = { id: string; nama: string };
export type Isi = Record<string, string | boolean | number | null>;
type Riwayat = { id: number; aksi: string; waktu: string; peran?: string | null; sebelum?: Isi; sesudah?: Isi };
export type Karyawan = {
  id: string; nama_lengkap: string; nama_panggilan?: string | null; outlet_id: string; outlet: string; jabatan: string;
  akun: string; tampil_di_web: boolean; wajib_absen: boolean; tanggal_tercatat?: string | null; tanggal_keluar?: string | null;
  status_onboarding?: string | null; batas_onboarding?: string | null; foto?: string | null;
  tarif_jam_khusus?: number | null; setor_tunai_tetap?: number | null; skema_manual?: string | null;
  menggantikan_id?: string | null; catatan?: string | null;
  rahasia?: Isi; riwayat?: Riwayat[];
} & Record<string, unknown>;
export type Pengajuan = {
  id: string; jenis: "hubungkan_akun" | "daftar_baru" | "perubahan"; nama_lengkap: string; outlet_id: string;
  jabatan?: string | null; dibuat_pada: string;
};
export type DetailPengajuan = Pick<Pengajuan, "id" | "jenis" | "outlet_id" | "dibuat_pada"> & {
  lama?: Karyawan | null; baru: Isi; kandidat: { id: string; nama_lengkap: string; jabatan: string }[];
};
export type StatusPengajuan = { jenis: Pengajuan["jenis"]; status: "Menunggu" | "Disetujui" | "Ditolak"; catatan?: string };
type Kontrak = {
  hrd_status_pendaftar: [undefined, boolean];
  hrd_outlet: [undefined, Outlet[]];
  hrd_daftar_karyawan: [undefined, { karyawan: Karyawan[]; pengajuan: Pengajuan[]; sudah_impor: boolean }];
  hrd_nama_pendaftar: [{ outlet_id: string }, { id: string; nama: string }[]];
  hrd_gmail_pendaftar: [undefined, string | null];
  hrd_status_pengajuan: [undefined, StatusPengajuan | null];
  hrd_detail_karyawan: [{ id?: string }, Karyawan | null];
  hrd_detail_pengajuan: [{ id: string }, DetailPengajuan | null];
  hrd_buka_rahasia: [{ id: string }, Isi | null];
  hrd_ajukan_data: [{ jenis: Pengajuan["jenis"]; outlet_id?: string; karyawan_id?: string; isi: Isi }, string];
  hrd_periksa_pengajuan: [{ id: string; setuju: boolean; karyawan_id?: string; catatan: string }, string | null];
  hrd_ubah_karyawan: [Isi, string];
  hrd_akses_karyawan: [Isi, void];
};

export function rpcHrd<N extends keyof Kontrak>(nama: N, ...[data]: Kontrak[N][0] extends undefined ? [] : [Kontrak[N][0]]) {
  // Kontrak HRD disimpan di satu tempat agar tipe layar mengikuti bentuk RPC.
  const panggil = db().rpc as unknown as (
    fungsi: N, arg?: { data: Kontrak[N][0] },
  ) => PromiseLike<{ data: Kontrak[N][1]; status: number; error: { message: string; code?: string; details?: string } | null }>;
  return panggil.call(db(), nama, data === undefined ? undefined : { data });
}

export async function hrd<N extends keyof Kontrak>(nama: N, ...input: Kontrak[N][0] extends undefined ? [] : [Kontrak[N][0]]) {
  const hasil = await rpcHrd(nama, ...input);
  if (hasil.error) {
    const { message, code } = hasil.error;
    const pesan = (code === "P0001" && message !== "AKSES_DITOLAK") || code === "P15D1" || code === "P15E1" ? message : pesanGalatCK(hasil.error);
    throw Object.assign(new Error(pesan), { kolom: code === "P15E1" ? hasil.error.details : undefined });
  }
  return hasil.data;
}

const storage = () => db().storage.from("hrd-foto");
export async function unggahFotoKaryawan(jenis: "karyawan" | "ktp", file: File) {
  const { data } = await db().auth.getSession();
  if (!data.session) throw new Error("Sesi berakhir. Silakan masuk lagi.");
  const foto = await kecilkanFoto(file);
  const jalur = data.session.user.id + "/" + jenis + "/" + crypto.randomUUID() + ".jpg";
  const { error } = await storage().upload(jalur, foto, { contentType: "image/jpeg" });
  if (error) throw new Error("Foto belum berhasil diunggah. Coba lagi.");
  return jalur;
}

export async function unduhFotoKaryawan(jalur: string) {
  const { data, error } = await storage().download(jalur);
  if (error) throw new Error("Foto belum berhasil dibuka.");
  return data;
}

export const daftarJabatan = ["Staff", "SPV", "Wakil SPV", "Kasir"];
export const labelPengajuan = {
  daftar_baru: "Daftar karyawan baru", perubahan: "Perubahan data", hubungkan_akun: "Hubungkan akun",
};
export function namaOutlet(lokasi?: Outlet) {
  if (!lokasi) return "—";
  return lokasi.id === "HO" ? lokasi.nama : lokasi.id + "-" + lokasi.nama;
}
