import { db } from "@ssn/db";
import type { StatusFreelance } from "../../../../../packages/domain/src/hrd/freelance";

export type ShiftHrd = {
  id: string; nama: string; outlet_id: string; outlet: string; status: StatusFreelance;
  masuk: string; pulang: string | null; detik_dibayar: number | null; nominal: number | null;
  peringatan: "jam_pulang_kosong" | "kurang_dari_1_jam" | "lebih_dari_12_jam" | null;
  foto_masuk: "ok" | "ditolak" | null; foto_pulang: "ok" | "ditolak" | null;
  rekening_lengkap: boolean; catatan_hrd: string | null;
  pulang_manual_pada: string | null; alasan_pulang_manual: string | null;
};

export async function bacaShiftHrd(): Promise<ShiftHrd[]> {
  const { data, error } = await db().rpc("hrd_baca_shift_freelance");
  if (error || !Array.isArray(data)) throw new Error("Daftar shift freelance belum berhasil dimuat.");
  return data as ShiftHrd[];
}

export async function putusShiftHrd(shift: string, setuju: boolean, catatan: string) {
  const { error } = await db().rpc("hrd_putus_shift_freelance", {
    p_shift: shift, p_setuju: setuju, p_catatan: catatan,
  });
  if (error?.code === "P0001") throw new Error(error.message);
  if (error) throw new Error("Keputusan belum berhasil disimpan.");
}

export async function isiPulangHrd(shift: string, pulang: string, alasan: string) {
  const { error } = await db().rpc("hrd_isi_pulang_freelance", {
    p_shift: shift, p_pulang: pulang, p_alasan: alasan,
  });
  if (error?.code === "P0001") throw new Error(error.message);
  if (error) throw new Error("Jam pulang belum berhasil disimpan.");
}
