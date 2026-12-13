import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { rupiahValid, type PenyesuaianGaji } from "../../../../../packages/domain/src/hrd/penyesuaian-gaji";
import { muatPeriode } from "../../_hrd/gaji/data";

export type NilaiTersimpan = PenyesuaianGaji & { revisi: number };
type Bacaan = { ditutup: boolean; checkpoint: Record<string, boolean>; nilai: Record<string, NilaiTersimpan> };
export const judul = "Tunjangan/Penyesuaian";
export const alamat = "/head-office/tunjangan-penyesuaian/";
export const isiRupiah = (nilai: number) => nilai ? formatNumber(nilai) : "";
export const bacaRupiah = (teks: string) => Number(teks.replaceAll(".", ""));
export const editRupiah = (teks: string, ubah: (nominal: number) => void) => {
  const nominal = bacaRupiah(teks);
  if (rupiahValid(nominal)) ubah(nominal);
};

export async function muatPenyesuaian(bulan: string) {
  const [periode, { data, error }] = await Promise.all([
    muatPeriode(bulan), db().rpc("hrd_p55_baca", { p_bulan: bulan }),
  ]);
  if (error) throw new Error(error.message);
  return { periode, penyesuaian: data as Bacaan };
}

export async function simpanPenyesuaian(bulan: string, perubahan: Record<string, NilaiTersimpan>) {
  const { data, error } = await db().rpc("hrd_p55_simpan", { p_bulan: bulan, p_perubahan: perubahan });
  if (error) throw new Error(error.message === "AKSES_DITOLAK" ? "Hanya HRD yang bisa menyimpan penyesuaian." : error.message);
  return data as Bacaan;
}
