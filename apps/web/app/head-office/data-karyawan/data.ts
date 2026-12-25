"use client";

import { db, pesanGalatCK, type Peran, type Undangan } from "@ssn/db";
import { labelPeran } from "@ssn/domain/peran";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";

export type Outlet = { id: string; nama: string };
export type PeranKaryawan = Peran | "crew";
export type Isi = Record<string, string | boolean | number | null>;
type Riwayat = { id: number; aksi: string; waktu: string; peran?: string | null; pelaku_grup?: number; sebelum?: Isi;
  sesudah?: Record<string, Isi[string] | string[]> };
export type BukaTerakhir = { waktu: string; peran: PeranKaryawan };
export type Karyawan = {
  id: string; nama_lengkap: string; nama_panggilan?: string | null; outlet_id: string; outlet: string; jabatan: string;
  outlet_ditutup?: boolean; akun: string; tampil_di_web: boolean; wajib_absen: boolean; tanggal_tercatat?: string | null; tanggal_keluar?: string | null;
  foto?: string | null; onboarding_jumlah?: number | null; onboarding_total?: number; onboarding_selesai?: boolean;
  tarif_jam_khusus?: number | null; setor_tunai_tetap?: number | null; skema_manual?: string | null;
  menggantikan_id?: string | null; catatan?: string | null;
  email?: string | null; peran?: PeranKaryawan | null; jenis_resign?: string | null;
  email_login?: string | null; terakhir_buka_rahasia?: BukaTerakhir | null;
  rahasia?: Isi; riwayat?: Riwayat[];
} & Record<string, unknown>;
export type WaktuAkun = {
  undangan_id: string; karyawan_id: string | null; alamat_samar: string; terakhir_masuk: string | null; peran: PeranKaryawan;
};
export type Pengajuan = {
  id: string; jenis: "hubungkan_akun" | "daftar_baru" | "perubahan"; nama_lengkap: string; outlet_id: string;
  jabatan?: string | null; dibuat_pada: string;
};
export type DetailPengajuan = Pick<Pengajuan, "id" | "jenis" | "outlet_id" | "dibuat_pada"> & {
  lama?: Karyawan | null; baru: Isi; kandidat: { id: string; nama_lengkap: string; jabatan: string }[];
};
export type StatusPengajuan = { id: string; jenis: Pengajuan["jenis"]; status: "Menunggu" | "Disetujui" | "Ditolak"; catatan?: string; nama_lengkap?: string | null; jabatan?: string | null };
type Kontrak = {
  hrd_status_pendaftar: [undefined, boolean];
  hrd_outlet: [undefined, Outlet[]];
  hrd_terakhir_masuk: [undefined, WaktuAkun[]];
  hrd_daftar_karyawan: [undefined, { karyawan: Karyawan[]; pengajuan: Pengajuan[]; pengelola?: Undangan[]; sudah_impor: boolean }];
  hrd_nama_pendaftar: [{ outlet_id: string }, { id: string; nama: string }[]];
  hrd_gmail_pendaftar: [undefined, string | null];
  hrd_status_pengajuan: [undefined, StatusPengajuan | null];
  hrd_detail_karyawan: [{ id?: string }, Karyawan | null];
  hrd_detail_pengajuan: [{ id: string }, DetailPengajuan | null];
  hrd_buka_rahasia: [{ id: string; bagian?: "kontak" }, Isi | null];
  hrd_buka_data_diri: [undefined, Isi];
  hrd_buka_foto_ktp: [{ id: string }, string | null];
  hrd_foto_pengajuan: [{ id: string; buka_ktp?: boolean }, { foto?: string | null; ada_foto_ktp?: boolean; gmail_lama?: string; gmail_baru?: string } | null];
  hrd_ganti_peran_karyawan: [{ id: string; peran: PeranKaryawan }, void];
  hrd_ajukan_data: [{ jenis: Pengajuan["jenis"]; outlet_id?: string; karyawan_id?: string; isi: Isi }, string];
  hrd_periksa_pengajuan: [{ id: string; setuju: boolean; karyawan_id?: string; catatan: string; menggantikan_id?: string }, string | null];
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
    const pesan = message === "OWNER_TERAKHIR" ? "Satu Owner aktif harus tetap ada."
      : (code === "P0001" && message !== "AKSES_DITOLAK") || code === "P15D1" || code === "P15E1" ? message : pesanGalatCK(hasil.error);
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

const formatWaktuAkun = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short",
});
export const waktuAkun = (waktu?: string | null) => waktu ? formatWaktuAkun.format(new Date(waktu)) + " WIB" : "—";

export const daftarJabatan = ["Staff", "SPV", "Wakil SPV", "Kasir"];
export const namaPeran = (peran?: PeranKaryawan | null) => peran === "crew" ? "Crew" : peran ? labelPeran[peran] : "—";
export const statusKaryawan = (keluar?: string | null, outletDitutup?: boolean | null) =>
  outletDitutup || (keluar && keluar <
    new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", dateStyle: "short" }).format(new Date())) ? "Nonaktif" : "Aktif";
export function samarkanGmail(alamat?: string | null) {
  if (!alamat) return "—";
  const [nama, domain] = alamat.split("@");
  return nama && domain ? nama.slice(0, Math.min(3, nama.length - 1)) + "•••@" + domain : "•••";
}
export const labelPengajuan = {
  daftar_baru: "Daftar karyawan baru", perubahan: "Perubahan data", hubungkan_akun: "Hubungkan akun",
};
export function namaOutlet(lokasi?: Outlet) {
  if (!lokasi) return "—";
  return lokasi.id === "HO" ? lokasi.nama : lokasi.id + "-" + lokasi.nama;
}
