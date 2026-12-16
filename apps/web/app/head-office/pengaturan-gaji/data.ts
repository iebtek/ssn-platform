import { db } from "@ssn/db";
import { parseNonNegativeNumber } from "@ssn/domain";
import type { TarifGajiPeriode, TarifKaryawan, TarifUmumGaji } from "../../../../../packages/domain/src/hrd/tarif-gaji";

import { AksesKomponenGajiDitolak } from "../komponen-gaji/muat-panel";

export type KaryawanGaji = { id: string; nama: string; outlet_id: string; outlet: string; jabatan: string };
export type DataGaji = TarifGajiPeriode & { boleh_ubah: boolean; karyawan: KaryawanGaji[] };
export type SimpanTarif = { periode: string } & (
  { tab: "umum"; revisi: number | null } & TarifUmumGaji |
  { tab: "karyawan"; perubahan: Record<string, TarifKaryawan & { revisi: number | null }> }
);

function galatRPC(error: { code: string; message: string }, status: number, pesan: string) {
  if (status === 401 || status === 403 || error.code === "42501")
    return new AksesKomponenGajiDitolak("Pengaturan gaji tidak tersedia untuk peranmu.");
  return new Error(error.code === "P0001" ? error.message : pesan);
}

export async function bacaPengaturanGaji() {
  const hasil = await db().rpc("hrd_baca_tarif_gaji");
  if (hasil.error) throw galatRPC(hasil.error, hasil.status, "Pengaturan gaji belum bisa dimuat.");
  return hasil.data as DataGaji;
}

export async function simpanPengaturanGaji(data: SimpanTarif) {
  const hasil = await db().rpc("hrd_simpan_tarif_gaji", { data });
  if (hasil.error) throw galatRPC(hasil.error, hasil.status, "Pengaturan gaji belum bisa diproses. Coba lagi.");
}

export function bacaNominalGaji(teks: string, label: string) {
  if (teks === "") return null;
  const nominal = parseNonNegativeNumber(teks);
  if (nominal === undefined) throw new Error("Periksa nilai " + label + ".");
  return nominal;
}
