import { db } from "@ssn/db";
import type { JenisAbsen, StatusLokasi } from "../../../../../packages/domain/src/hrd/absensi";
import type { StatusFreelance } from "../../../../../packages/domain/src/hrd/freelance";
import type { PosisiAbsen } from "../../_hrd/absensi/data";

export type FreelanceTerdaftar = {
  id: string;
  nama: string;
  outlet_daftar_id: string;
  outlet_daftar: string;
  tanggal_daftar: string;
  shift_id: string | null;
  status: StatusFreelance | null;
  masuk: string | null;
  pulang: string | null;
  aksi: JenisAbsen | null;
};

export async function bacaFreelance(): Promise<FreelanceTerdaftar[]> {
  const { data, error } = await db().rpc("hrd_cari_freelance");
  if (error || !Array.isArray(data)) throw new Error("Daftar freelance belum berhasil dimuat.");
  return data as FreelanceTerdaftar[];
}

export type IsianFreelance = {
  nama: string;
  nomor_whatsapp: string;
  bank: string;
  nomor_rekening: string;
  atas_nama: string;
};

export class NamaFreelanceTerdaftar extends Error {}

export type KolomNomor = "nomor_whatsapp" | "nomor_rekening";

export async function daftarFreelance(isian: IsianFreelance, dompet: boolean): Promise<
  { id: string; nama: string } | { duplikat: KolomNomor[] }
> {
  const { data, error } = await db().rpc("hrd_daftar_freelance", { data: { ...isian, e_wallet: dompet } });
  if (error?.code === "42501") throw new Error("Pendaftaran hanya tersedia untuk Crew dan Owner yang tertaut ke Outlet aktif.");
  if (error?.code === "P0001") {
    if (error.message === "Nama sudah terdaftar. Cari di daftar freelance.") throw new NamaFreelanceTerdaftar("Nama sudah terdaftar.");
    throw new Error(error.message);
  }
  if (!error && data && typeof data === "object" && !Array.isArray(data)) {
    if (typeof data.id === "string" && typeof data.nama === "string") return { id: data.id, nama: data.nama };
    if (Array.isArray(data.duplikat)) {
      const duplikat = data.duplikat.filter((k): k is KolomNomor =>
        k === "nomor_whatsapp" || k === "nomor_rekening");
      if (duplikat.length) return { duplikat };
    }
  }
  throw new Error("Pendaftaran freelance belum berhasil. Coba lagi.");
}

export type SubjekFreelance = { id: string; nama: string; jenis: JenisAbsen; shift_id?: string };
export type KirimanFreelance = {
  id: string; shift_id: string; subjek: SubjekFreelance; foto: Blob; gps: PosisiAbsen | null;
  alasan: string; waktuHP: number; ditolak?: string;
};
export type HasilFreelance = {
  id: string; jenis: JenisAbsen; nama: string; outlet_id: string; outlet: string;
  waktu: string; lokasi: StatusLokasi; offline: boolean; status: StatusFreelance;
};

export class GalatFreelance extends Error {
  constructor(message: string, readonly kode: string) { super(message); }
}

export async function kirimFreelance(akun: string, kiriman: KirimanFreelance, offline: boolean): Promise<HasilFreelance> {
  const jalur = akun + "/freelance/" + kiriman.id + ".jpg";
  const { error: unggah } = await db().storage.from("hrd-absensi").upload(jalur, kiriman.foto, {
    contentType: "image/jpeg", upsert: false,
  });
  if (unggah && !/already exists|duplicate/i.test(unggah.message) &&
    !("statusCode" in unggah && String(unggah.statusCode) === "409")) {
    if (unggah.status && [400, 401, 403, 413, 422].includes(unggah.status))
      throw new GalatFreelance("Selfie belum bisa diunggah.", "UNGGAH");
    throw new Error("Selfie belum bisa diunggah.");
  }
  const { error, data, status } = await db().rpc("hrd_catat_freelance", { data: {
    id: kiriman.id, shift_id: kiriman.shift_id, jenis: kiriman.subjek.jenis, freelance_id: kiriman.subjek.id,
    offline, waktu_hp: offline ? new Date(kiriman.waktuHP).toISOString() : undefined,
    lintang: kiriman.gps?.lintang, bujur: kiriman.gps?.bujur, akurasi: kiriman.gps?.akurasi, alasan_lokasi: kiriman.alasan,
  } });
  if (error?.code === "42501") throw new GalatFreelance("Aksi absen ini tidak tersedia untuk akunmu.", error.code);
  if (error?.code === "P0001" || error?.code.startsWith("P46")) throw new GalatFreelance(error.message, error.code);
  if (error && status >= 400 && status < 500 && ![408, 425, 429].includes(status))
    throw new GalatFreelance("Kiriman absen freelance ditolak.", error.code);
  if (error || !data) throw new Error("Kiriman absen freelance belum diterima.");
  return data as unknown as HasilFreelance;
}
