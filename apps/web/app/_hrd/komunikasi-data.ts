import { db } from "@ssn/db";
import type { BlokDokumen } from "../../../../packages/domain/src/hrd/komunikasi";

const masalah: Record<string, string> = {
  PNG_TIDAK_VALID: "Gambar tanda tangan tidak valid atau melebihi 200 KB.",
  SPK_BELUM_DIBACA: "Centang bahwa kamu sudah membaca SPK.",
  SPK_SUDAH_BERUBAH: "Data atau template SPK berubah. Buka ulang dan baca versi terbaru.",
  SPK_SUDAH_DITANDATANGANI: "SPK sudah ditandatangani. Salinan tersedia di Data diri.",
  TEMPLATE_SPK_TIDAK_TERSEDIA: "Pratinjau SPK belum tersedia. Hubungi HRD.",
  AKSES_DITOLAK: "Aksi ini tidak tersedia untuk peranmu.",
  BATAS_KONFIRMASI_TIDAK_VALID: "Pilih batas konfirmasi hari ini atau setelahnya.",
  SASARAN_TIDAK_VALID: "Pilih minimal satu outlet atau jabatan.",
  TIDAK_ADA_PENERIMA: "Tidak ada karyawan aktif yang cocok.",
  LAMPIRAN_TIDAK_VALID: "Lampiran belum tersimpan. Pilih berkas dan coba lagi.",
  DOKUMEN_SUDAH_BERUBAH: "Versi dokumen berubah. Muat ulang untuk membaca versi terbaru.",
  ISI_JENIS_DAN_CATATAN_PERUBAHAN: "Pilih jenis perubahan dan isi catatan untuk karyawan.",
};

export async function komunikasi<T>(nama: string, data: object = {}): Promise<T> {
  const hasil = await db().rpc(nama as never, { data } as never);
  if (hasil.error) throw new Error(masalah[hasil.error.message] ?? "Permintaan belum berhasil. Coba lagi.");
  return hasil.data as T;
}

export const teksGalat = (galat: unknown) => galat instanceof Error ? galat.message : "Terjadi gangguan. Coba lagi.";

export type Sasaran = "semua" | "outlet" | "jabatan";
export type Target = { target: Sasaran; sasaran: string[] };
export type Outlet = { id: string; nama: string };

export type BroadcastDaftar = Target & {
  id: string; judul: string; wajib: boolean; dikirim: string; total: number; konfirmasi: number;
};
export type Pengumuman = {
  id: string; judul: string; isi: string; wajib: boolean; batas: string | null; dikirim: string;
  dibaca: string | null; dikonfirmasi: string | null; diingatkan: string | null;
  lampiran: string | null; lampiran_mime: string | null; lampiran_nama: string | null;
  pengirim_peran: "owner" | "manager" | "hrd";
};
export type TargetDokumen = "semua" | "team_outlet" | "central_kitchen" | "head_office";
export type Dokumen = {
  target: TargetDokumen;
  id: string; judul: string; kategori: string; wajib: boolean; ikut_onboarding: boolean;
  sinkron_pada: string; versi_terbaru_id: string; berubah: boolean; status: "Tampil" | "Baru · belum diatur";
};
export type Panduan = {
  id: string; judul: string; kategori: string; wajib: boolean; ikut_onboarding: boolean;
  perlu_konfirmasi: boolean;
  versi_id: string; isi: BlokDokumen[]; diperbarui: string; catatan_perubahan: string | null; dikonfirmasi: string | null;
};

export const daftarBroadcast = () => komunikasi<BroadcastDaftar[]>("hrd_daftar_broadcast");
export const daftarPengumuman = () => komunikasi<Pengumuman[]>("hrd_pengumuman");
export const daftarPanduan = () => komunikasi<Panduan[]>("hrd_panduan");
export const daftarDokumen = () => komunikasi<{ dokumen: Dokumen[]; folder_url: string | null }>("hrd_daftar_dokumen");
export const bacaSasaran = (data: Target) => komunikasi<{ outlet: Outlet[]; jumlah: number }>("hrd_broadcast_sasaran", data);

const waktuID = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});
export const waktu = (nilai: string) => waktuID.format(new Date(nilai));
export const sasaranAwal = (): Target => ({ target: "semua", sasaran: [] });
export const jabatan = ["Staff", "SPV", "Wakil SPV", "Kasir"];
