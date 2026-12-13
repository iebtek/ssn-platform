import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { rupiahValid, type JenisBagi, type KolomNominal, type PenyesuaianGaji } from "../../../../../packages/domain/src/hrd/penyesuaian-gaji";
import { muatPeriode } from "../../_hrd/gaji/data";

export type NilaiTersimpan = Record<KolomNominal, number | string> & { catatan: string; revisi: number };
export type PerubahanNilai = Partial<PenyesuaianGaji> & { revisi: number };
export type PilihanBagi = { jenis: JenisBagi; outlet_id: string };
export type RencanaBagi = PilihanBagi & { total: number | null; manual: Record<string, number>; revisi: number };
export type Bacaan = {
  ditutup: boolean; checkpoint: Record<string, boolean>; nilai: Record<string, NilaiTersimpan>;
  pembagian: Record<string, RencanaBagi>;
};
export const kunciRencana = ({ jenis, outlet_id }: PilihanBagi) => jenis + "/" + outlet_id;
export const rencanaKosong = (pilihan: PilihanBagi): RencanaBagi => ({ ...pilihan, total: null, manual: {}, revisi: 0 });
export const judul = "Tunjangan/Penyesuaian";
export const alamat = "/head-office/tunjangan-penyesuaian/";
export const isiRupiah = (nilai: number | string | null) => typeof nilai === "string"
  ? nilai.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : nilai ? formatNumber(nilai) : "";
export const bacaRupiah = (teks: string) => Number(teks.replaceAll(".", ""));
export const editRupiah = (teks: string, ubah: (nominal: number) => void) => {
  const nominal = bacaRupiah(teks);
  if (rupiahValid(nominal)) ubah(nominal);
};

export async function muatPenyesuaian(bulan: string) {
  const [periode, { data, error }] = await Promise.all([
    muatPeriode(bulan, undefined, true), db().rpc("hrd_p55_baca", { p_bulan: bulan }),
  ]);
  if (error) throw new Error(error.message);
  return { periode, penyesuaian: data as Bacaan };
}

export async function simpanPenyesuaian(bulan: string, perubahan: Record<string, PerubahanNilai>,
  pembagian: Record<string, RencanaBagi>) {
  const { data, error } = await db().rpc("hrd_p55_simpan", {
    p_bulan: bulan, p_perubahan: perubahan, p_pembagian: pembagian,
  });
  if (error) throw new Error(error.message === "AKSES_DITOLAK" ? "Hanya HRD yang bisa menyimpan penyesuaian." : error.message);
  return data as Bacaan;
}
