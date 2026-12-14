import { db } from "@ssn/db";
import type { Json } from "../../../../../packages/db/src/database.types.generated";
import type { FaktaMaintenance, PelaksanaMaintenance, rekapMaintenance, StatusMaintenance, TarifMaintenance, TingkatMaintenance } from "@ssn/domain";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";

export type FotoMaintenance = { jalur: string; jenis: "laporan" | "pengerjaan" };
export type Laporan = FaktaMaintenance & {
  id: string; nomor: string; outlet_id: string; outlet?: string; lokasi: string; aset: string;
  deskripsi: string; dibuat: string; status: StatusMaintenance; revisi: number;
  tingkat: TingkatMaintenance | null; pelaksana: PelaksanaMaintenance | null;
  catatan_validasi: string | null; nominal_manual: boolean; catatan_pengerjaan: string | null;
  alasan_verifikasi: string | null; alasan_koreksi: string | null; diverifikasi: string | null;
  foto?: FotoMaintenance[];
  riwayat?: { id: number; status: string; waktu: string; catatan?: string | null }[];
};
export type Aturan = { tarif: TarifMaintenance; maks_pokok: number; pembulatan: number };
export type DaftarMaintenance = { sekarang: string; outlet: string | null; aturan: Aturan | null;
  outlet_pelapor?: { id: string; nama: string }[] | null;
  laporan: Laporan[]; bulan: { bulan: string; ringkasan: Omit<ReturnType<typeof rekapMaintenance>, "status"> & { status: "Final" } }[] };

export async function daftarMaintenance() {
  const { data, error } = await db().rpc("hrd_daftar_maintenance");
  if (error) throw new Error(error.message);
  return data as unknown as DaftarMaintenance;
}

export async function detailMaintenance(id: string) {
  const { data, error } = await db().rpc("hrd_detail_maintenance", { id });
  if (error) throw new Error(error.message);
  return data as unknown as Laporan;
}

export async function laporKerusakan(data: Json) {
  const { error } = await db().rpc("hrd_lapor_kerusakan", { data });
  if (error) throw new Error(error.message);
}

export async function ubahMaintenance(data: Json) {
  const { error } = await db().rpc("hrd_ubah_maintenance", { data });
  if (error) throw new Error(error.message);
}

export async function verifikasiMaintenance(ids: readonly string[], verifikasi: string, alasan?: string) {
  const { error } = await db().rpc("hrd_verifikasi_maintenance", { data: { ids: [...ids], verifikasi, alasan } });
  if (error) throw new Error(error.message);
}

const bucket = "hrd-maintenance";

export async function unggahFotoMaintenance(files: File[]) {
  if (!files.length) return [];
  const fotoSiap = await Promise.all(files.map(kecilkanFoto));
  const client = db();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new Error("Masuk kembali untuk mengunggah foto.");
  const jalur: string[] = [];
  for (const foto of fotoSiap) {
    const path = data.user.id + "/" + crypto.randomUUID() + ".jpg";
    const { error: galat } = await client.storage.from(bucket).upload(path, foto, { contentType: "image/jpeg" });
    if (galat) throw new Error("Foto belum berhasil diunggah. Coba lagi.");
    jalur.push(path);
  }
  return jalur;
}

export async function bukaFotoMaintenance(jalur: string) {
  const { data, error } = await db().storage.from(bucket).createSignedUrl(jalur, 90);
  if (error) throw new Error("Foto belum bisa dibuka. Coba lagi.");
  return data.signedUrl;
}

export const waktuMaintenance = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
});
export const jamMaintenance = (tgl: string | null | undefined) => tgl ? waktuMaintenance.format(new Date(tgl)) : "—";

const formatTanggalMaintenance = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta",
});
export const tanggalMaintenance = (tgl: string | null | undefined) =>
  tgl ? formatTanggalMaintenance.format(new Date(tgl)) : "—";
