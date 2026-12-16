import { db } from "@ssn/db";
import type { AplikasiBerkah, HasilBerkah, JumlahVoucherBerkah, KejadianAlpa } from "../../../../../packages/domain/src/hrd/seblak-berkah";

import { AksesKomponenGajiDitolak } from "../komponen-gaji/muat-panel";

export type OutletBerkah = {
  id: string;
  nama: string;
  dapat: boolean;
  bonus: boolean;
  aplikasi: AplikasiBerkah | null;
};

export type PengaturanBerkah = {
  bulan: string;
  nominal: number;
  jumlah_voucher: JumlahVoucherBerkah;
  salin_dari: string | null;
  revisi: number;
};

export type Voucher = { voucher: number; tanggal: string; mulai: string; nominal: number };

export type Hasil = {
  id: number | null;
  voucher: number;
  karyawan_id: string;
  outlet_id: string;
  nama: string;
  dompet: string | null;
  status: HasilBerkah;
  kejadian: (KejadianAlpa & { jendela: "awal" | "ini" })[];
  dibayar_pada: string | null;
  tujuan_lengkap: boolean | null;
  review: "Sudah" | "Belum" | null;
};

export type Audit = {
  karyawan_id: string;
  tanggal: string;
  waktu: string;
  tindakan: "batalkan" | "konfirmasi";
  alasan: string;
  peran: "HRD" | "Owner";
};

export type DataBerkah = {
  aktif: string;
  hari: string;
  bulan_tersedia: string[];
  outlet_diatur: boolean;
  pengaturan: PengaturanBerkah | null;
  outlet: OutletBerkah[];
  voucher: Voucher[];
  hasil: Hasil[];
  audit: Audit[];
};

export function galatBerkah(error: { code: string; message: string }, status?: number,
  pesan = "Seblak Berkah belum bisa diproses. Coba lagi.") {
  if (status === 401 || status === 403 || error.code === "42501")
    return new AksesKomponenGajiDitolak("Seblak Berkah tidak tersedia untuk peranmu.");
  return new Error(error.code === "P0001" ? error.message : pesan);
}

export async function bacaBerkah(bulan?: string) {
  const { data, error, status } = await db().rpc("hrd_berkah_baca", { p_bulan: bulan });
  if (error) throw galatBerkah(error, status, "Seblak Berkah belum bisa dimuat.");
  return data as DataBerkah;
}

export async function siapkanBerkah(bulan: string) {
  const { error, status } = await db().rpc("hrd_berkah_siapkan", { p_bulan: bulan });
  if (error) throw galatBerkah(error, status, "Pengaturan Seblak Berkah belum bisa disiapkan.");
}

export async function simpanBerkah(pengaturan: PengaturanBerkah, outlet: OutletBerkah[]) {
  const { bulan, revisi, nominal, jumlah_voucher } = pengaturan;
  const { error, status } = await db().rpc("hrd_berkah_simpan_kuota", {
    p_bulan: bulan, p_revisi: revisi, p_nominal: nominal,
    p_jumlah_voucher: jumlah_voucher,
    p_outlet: outlet.map(({ id, dapat, bonus, aplikasi }) => ({ id, dapat, bonus, aplikasi })),
  });
  if (error) throw galatBerkah(error, status);
}

export async function putusAlpa(bulan: string, karyawan: string, tanggal: string, tindakan: Audit["tindakan"], alasan: string) {
  const { error } = await db().rpc("hrd_berkah_putus_alpa", {
    p_bulan: bulan, p_karyawan: karyawan, p_tanggal: tanggal, p_tindakan: tindakan, p_alasan: alasan,
  });
  if (error) throw galatBerkah(error);
}

export async function catatReview(id: number, status: "Sudah" | "Belum") {
  const { error } = await db().rpc("hrd_berkah_catat_review", { p_id: id, p_status: status });
  if (error) throw galatBerkah(error);
}
