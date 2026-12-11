import { db } from "@ssn/db";
import { parseNonNegativeNumber } from "@ssn/domain";
import type { TarifGajiPeriode, TarifKaryawan, TarifUmumGaji } from "../../../../../packages/domain/src/hrd/tarif-gaji";

export type KaryawanGaji = { id: string; nama: string; outlet_id: string; outlet: string; jabatan: string };
export type DataGaji = TarifGajiPeriode & { boleh_ubah: boolean; karyawan: KaryawanGaji[] };
export type SimpanTarif = { periode: string } & (
  { tab: "umum"; revisi: number | null } & TarifUmumGaji |
  { tab: "karyawan"; perubahan: Record<string, TarifKaryawan & { revisi: number | null }> }
);

function galatRPC(error: { code: string; message: string }) {
  return new Error(error.code === "42501" ? "Pengaturan gaji tidak tersedia untuk peranmu."
    : error.code === "P0001" ? error.message : "Pengaturan gaji belum bisa diproses. Coba lagi.");
}

export async function bacaPengaturanGaji() {
  const hasil = await db().rpc("hrd_baca_tarif_gaji");
  if (hasil.error) throw galatRPC(hasil.error);
  return hasil.data as DataGaji;
}

export async function simpanPengaturanGaji(data: SimpanTarif) {
  const hasil = await db().rpc("hrd_simpan_tarif_gaji", { data });
  if (hasil.error) throw galatRPC(hasil.error);
}

export function bacaNominalGaji(teks: string, label: string) {
  if (teks === "") return null;
  const nominal = parseNonNegativeNumber(teks);
  if (nominal === undefined) throw new Error("Periksa nilai " + label + ".");
  return nominal;
}
