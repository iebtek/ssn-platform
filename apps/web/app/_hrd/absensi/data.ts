import { db } from "@ssn/db";
import { cekGalatKantorPusat } from "../../outlet/akses-absensi";
import type { AlasanCepat, JenisAbsen, StatusLokasi } from "../../../../../packages/domain/src/hrd/absensi";

export type PosisiAbsen = { lintang: number; bujur: number; akurasi: number };
export type PengumumanTahan = { jumlah: number; judul: string; id?: string };
export type TemanAbsen = {
  id: string; nama: string; jabatan: string; jenis: JenisAbsen; tahan_pulang?: PengumumanTahan | null;
};
export type JamKerja = { jam_masuk: string; jam_pulang: string; batas_pulang_cepat_menit: number };
export type HariAbsen = {
  sekarang: string;
  tanggal: string;
  id: string;
  nama: string;
  outlet: string;
  outlet_id: string;
  outlet_ditutup: boolean;
  jam_kerja: JamKerja | null;
  libur?: boolean;
  titik: { lintang: number; bujur: number; radius_meter: number } | null;
  // Pemakai lama membaca angka ini sebagai penahanan oleh pelaku. Aturan itu sudah pensiun.
  pengumuman: number;
  tahan_pulang?: PengumumanTahan | null;
  masuk: string | null;
  pulang: string | null;
  teman: TemanAbsen[];
};
export type HasilAbsen = {
  id: string; jenis: JenisAbsen; subjek_id: string; tanggal: string; waktu: string;
  nama_subjek?: string | null;
  diterima_pada: string; offline: boolean; lokasi: StatusLokasi; masuk: string | null;
};
export type TahananKirimanAbsen = {
  pesan: string; judul?: string; idPengumuman?: string; teman?: string;
};

export type KirimanAbsen = {
  id: string; jenis: JenisAbsen; subjek_id: string; foto: Blob;
  waktuHP: number; offline: boolean; gps: PosisiAbsen | null;
  alasan_lokasi: string; alasan_wakil: string; sebab_cepat: AlasanCepat | null; alasan_cepat: string;
  ditolak?: string;
  tahan_pulang?: TahananKirimanAbsen;
};

export class GalatAbsen extends Error {
  constructor(message: string, readonly kode: string, readonly tahanPulang?: TahananKirimanAbsen) { super(message); }
}

export class GalatLayananAbsen extends Error {}

function galatKiriman(status: number | undefined, pesan: string) {
  if (status && status >= 400 && status < 500 && ![408, 425, 429].includes(status)) {
    return new GalatAbsen(pesan, "KIRIMAN_DITOLAK");
  }
  return status ? new GalatLayananAbsen(pesan) : new Error(pesan);
}

export async function bacaHariAbsen(periksaHO = false): Promise<HariAbsen> {
  const { data, error } = await db().rpc("hrd_absen_hari");
  await cekGalatKantorPusat(error, periksaHO);
  if (error) throw new GalatAbsen("Data absen belum bisa dibuka.", error.code);
  return { ...(data as unknown as HariAbsen), pengumuman: 0 };
}

export type AnggotaTimHariIni = { nama: string; status: "masuk" | "telat" | "belum" | "libur"; jam: string | null };

export async function bacaTimHariIni(): Promise<AnggotaTimHariIni[]> {
  const { data, error } = await db().rpc("hrd_tim_hari_ini" as never);
  if (error) throw new Error("Tim hari ini belum bisa dimuat.");
  return data as unknown as AnggotaTimHariIni[];
}

function tahanPulang(pesan: string, details: string): TahananKirimanAbsen {
  try {
    const data: unknown = JSON.parse(details);
    if (!data || typeof data !== "object") return { pesan };
    const { id, judul, teman } = data as Record<string, unknown>;
    return {
      pesan,
      judul: typeof judul === "string" ? judul : undefined,
      teman: typeof teman === "string" ? teman : undefined,
      idPengumuman: typeof id === "string" && typeof teman !== "string" ? id : undefined,
    };
  } catch {
    return { pesan };
  }
}

export async function kirimAbsen(akun: string, kiriman: KirimanAbsen): Promise<HasilAbsen> {
  const jalur = akun + "/" + kiriman.id + ".jpg";
  const { error: unggah } = await db().storage.from("hrd-absensi").upload(jalur, kiriman.foto, {
    contentType: "image/jpeg", upsert: false,
  });
  if (unggah && !/already exists|duplicate/i.test(unggah.message) &&
    !("statusCode" in unggah && String(unggah.statusCode) === "409")) {
    throw galatKiriman(unggah.status, "Selfie belum bisa diunggah.");
  }
  const { error, data, status } = await db().rpc("hrd_catat_absen", { data: {
    id: kiriman.id, jenis: kiriman.jenis, subjek_id: kiriman.subjek_id, offline: kiriman.offline,
    waktu_hp: kiriman.offline ? new Date(kiriman.waktuHP).toISOString() : undefined,
    lintang: kiriman.gps?.lintang, bujur: kiriman.gps?.bujur, akurasi: kiriman.gps?.akurasi,
    alasan_lokasi: kiriman.alasan_lokasi, alasan_wakil: kiriman.alasan_wakil,
    sebab_cepat: kiriman.sebab_cepat, alasan_cepat: kiriman.alasan_cepat,
  } });
  if (error) {
    if (error.code === "42501") throw new GalatAbsen("Aksi absen ini tidak tersedia untuk akunmu.", error.code);
    if (error.code === "P4601") throw new GalatAbsen(error.message, error.code, tahanPulang(error.message, error.details));
    if (error.code === "P0001" || error.code.startsWith("P46")) throw new GalatAbsen(error.message, error.code);
    throw galatKiriman(status, "Kiriman absen belum diterima server.");
  }
  return data as unknown as HasilAbsen;
}

export const tanggalWibAbsen = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });
export const jamWibAbsen = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export const jamTampil = (waktu: string | number) => jamWibAbsen.format(new Date(waktu));
export const jamJadwal = (jam: string) => jam.slice(0, 5).replace(":", ".");
export const labelAbsen = (jenis: JenisAbsen) => jenis === "masuk" ? "Absen masuk" : "Absen pulang";
export const namaOutletAbsen = (data: HariAbsen) => data.outlet_id + "-" + data.outlet;
export const labelLokasi = {
  dalam_radius: "Dalam radius",
  luar_radius: "Di luar radius",
  gps_gagal: "Lokasi tidak terbaca",
  titik_belum_ada: "Titik Outlet belum tersedia",
} as const;

export function judulAlasanLokasi(lokasi: keyof typeof labelLokasi | undefined) {
  return lokasi ? "Alasan: " + labelLokasi[lokasi].toLowerCase() : "Alasan lokasi";
}
