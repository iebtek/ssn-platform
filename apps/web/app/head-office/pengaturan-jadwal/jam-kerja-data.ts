import { db } from "@ssn/db";
import { periksaRPC, type Outlet } from "./data";

export type ModeLembur = "per_hari" | "per_jam";

export type AturanJamKerja = {
  berlaku_mulai: string;
  jam_masuk: string;
  jam_pulang: string;
  toleransi_telat_menit: number;
  batas_pulang_cepat_menit: number;
  mode_lembur: ModeLembur;
  nominal_lembur: number;
};

export type VersiJamKerja = AturanJamKerja & { outlet_id: string; diubah_pada: string };
export type JamKerjaOutlet = Outlet & { aktif: VersiJamKerja | null; mendatang: VersiJamKerja[] };
export type DataJamKerja = { hari_ini: string; boleh_ubah: boolean; outlet: JamKerjaOutlet[] };
export type SimpanJamKerja = AturanJamKerja & { outlet_id: string; alasan: string; revisi: string | null };

export async function bacaJamKerja() {
  const hasil = await db().rpc("hrd_baca_jam_kerja_jadwal");
  periksaRPC(hasil.error);
  return hasil.data as DataJamKerja;
}

export async function simpanJamKerja(data: SimpanJamKerja) {
  const hasil = await db().rpc("hrd_simpan_jam_kerja_jadwal", { data });
  periksaRPC(hasil.error);
}
