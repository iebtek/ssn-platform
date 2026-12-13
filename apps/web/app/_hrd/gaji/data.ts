import { db } from "@ssn/db";
import { formatRupiah } from "@ssn/domain";
import { statusGaji, statusRekapGaji, type TahapBayarGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import type { HasilPegawai, PeriodeGajiTersaji } from "../../../../../packages/domain/src/hrd/rekap-gaji";

export type { HasilPegawai, PeriodeGajiTersaji };

export const alamatPeriode = "/head-office/periode-gaji/";
export const alamatTransfer = "/head-office/transfer-karyawan/";
export const urlPeriode = (bulan: string, layar?: "rekap", karyawan?: string) => alamatPeriode + "?" +
  new URLSearchParams({ bulan: bulan.slice(0, 7), ...(layar ? { layar } : {}), ...(karyawan ? { karyawan } : {}) });
export const rupiahGaji = (nilai?: number | null) => nilai == null ? "—" : formatRupiah(nilai);

export async function muatPeriode(bulan: string, tanda?: string, cekRevisi = false): Promise<PeriodeGajiTersaji> {
  const { data, error } = await db().functions.invoke("periode-gaji", {
    body: { bulan, aksi: tanda ? "tutup" : "baca", tanda, cekRevisi },
  });
  if (error) {
    const konteks = "context" in error && error.context instanceof Response ? error.context : null;
    const isi = await konteks?.json().catch(() => null);
    throw new Error(typeof isi?.pesan === "string" ? isi.pesan : "Periode gaji belum bisa dimuat.");
  }
  return data;
}

export function statusPerOrang(data: PeriodeGajiTersaji, id: string) {
  const tf1 = data.bayar.find((b) => b.karyawan_id === id && b.tahap === 1) ?? null;
  const tf2 = data.bayar.find((b) => b.karyawan_id === id && b.tahap === 2) ?? null;
  const status = statusGaji(tf1, tf2);
  const sebab = [...new Set([tf1, tf2].flatMap((t) => t?.status === "menunggu" && t.sebab ? [t.sebab] : []))].join(" · ");
  return { tf1, tf2, status, sebab, label: statusRekapGaji[status] };
}

export const labelTahap = (tahap: TahapBayarGaji | null) =>
  tahap?.status === "dibayar" ? "Sudah dibayar" : tahap?.status === "menunggu" ? "Menunggu"
    : tahap ? "Belum dibayar" : "Belum tersedia";
