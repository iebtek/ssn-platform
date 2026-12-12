import { db } from "@ssn/db";
import type { AnggotaJadwal, JadwalLintasOutlet, KaryawanJadwal, VersiJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { bacaBulan, type PengaturanJadwal } from "../pengaturan-jadwal/data";
import { tanggalPolaJadwal } from "../../../../../packages/domain/src/hrd/jadwal";

export type JamJadwal = { jam_masuk: string; jam_pulang: string };
export type OutletJadwal = { id: string; nama: string };
export type DataJadwal = {
  hari_ini: string;
  boleh_ubah: boolean;
  outlet_id: string | null;
  outlet: OutletJadwal[];
  versi: VersiJadwal | null;
  revisi: number | null;
  jam: JamJadwal | null;
  anggota: AnggotaJadwal[];
  calon: KaryawanJadwal[];
};
export type KirimanJadwal = {
  outlet_id: string;
  berlaku_mulai: string;
  alasan: string;
  revisi: number | null;
  anggota: Pick<AnggotaJadwal, "id" | "pola">[];
};

export function periksaRPCJadwal(error: { code: string; message: string } | null) {
  if (error) throw new Error(error.code === "42501" ? "Jadwal tidak tersedia untuk peranmu."
    : error.code === "P0001" ? error.message : "Jadwal belum bisa diproses. Coba lagi.");
}

export async function bacaJadwal(outlet?: string, tanggal?: string) {
  const hasil = await db().rpc("hrd_jadwal_pengelola", { p_outlet: outlet, p_tanggal: tanggal });
  periksaRPCJadwal(hasil.error);
  return hasil.data as DataJadwal;
}

export async function simpanJadwal(data: KirimanJadwal) {
  const hasil = await db().rpc("hrd_jadwal_simpan", { data });
  periksaRPCJadwal(hasil.error);
}

export async function bacaDukunganJadwal(outlet: string, tanggal: string) {
  const pekan = tanggalPolaJadwal(tanggal);
  const bulan = [...new Set(pekan.map((hari) => hari.slice(0, 7) + "-01"))].sort();
  const [pengaturan, lintas, acuan] = await Promise.all([
    db().rpc("hrd_baca_pengaturan_jadwal", { p_tanggal: tanggal }),
    db().rpc("hrd_jadwal_lintas", { p_outlet: outlet, p_mulai: tanggal }),
    outlet === "00" ? [] : Promise.all(bulan.map(bacaBulan)),
  ]);
  periksaRPCJadwal(pengaturan.error);
  periksaRPCJadwal(lintas.error);
  return {
    pekan,
    acuan,
    aturan: (pengaturan.data as PengaturanJadwal).kebutuhan.aturan,
    lintas: lintas.data as JadwalLintasOutlet[],
  };
}

export function tanggalJadwal(tanggal: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" })
    .format(new Date(tanggal + "T00:00:00Z"));
}

export function jamJadwal(jam: JamJadwal) {
  return [jam.jam_masuk, jam.jam_pulang].map((nilai) => nilai.slice(0, 5).replace(":", ".")).join("–");
}
