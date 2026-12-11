import { db } from "@ssn/db";
import { galatFinance } from "../../_finance/galat";

type Metode = "qris" | "transfer" | "tunai";
export const labelMetode: Record<Metode, string> = { qris: "QRIS", transfer: "Transfer", tunai: "Tunai" };

export type PilihanBayar = {
  metode: { jenis: Metode; penyedia?: string; nomor?: string; atas_nama?: string; nama_merchant?: string;
    foto_qris?: string; diubah_pada?: string }[];
  akun: { id: string; nama: string }[];
  akun_terakhir: string | null;
  kategori: string | null;
  catatan: string;
};
export type InfoBayar = {
  nomor: string;
  tanggal: string;
  metode: Metode;
  pelaku: string;
  total: number;
  jumlah: number;
  status_wallet: import("../../_finance/status-wallet").NilaiStatusWallet;
  bukti: string;
  pesan_wallet?: string | null;
};

const galatBayar = {
  fin_pilihan_bayar: "Pilihan bayar belum bisa dimuat. Coba lagi.",
  fin_bayar_faktur: "Pembayaran belum tersimpan. Coba lagi.",
  fin_info_bayar: "Informasi pembayaran belum bisa dimuat. Coba lagi.",
};

export async function rpcBayar<T>(nama: "fin_pilihan_bayar" | "fin_info_bayar" | "fin_bayar_faktur", data: object) {
  const klien = db();
  const rpc = klien.rpc as unknown as (fungsi: string, args: { data: object }) =>
    PromiseLike<{ data: T; error: { message: string } | null }>;
  try {
    const hasil = await rpc.call(klien, nama, { data });
    if (hasil.error) throw hasil.error;
    return hasil.data;
  } catch (e) {
    throw new Error(galatFinance(nama, e, galatBayar[nama]));
  }
}

export async function ringkasanWallet() {
  const klien = db();
  const rpc = klien.rpc as unknown as (nama: "fin_ringkasan_wallet") =>
    PromiseLike<{ data: { tersambung: boolean; menunggu: number; terputus_pada?: string | null }; error: { message: string } | null }>;
  const hasil = await rpc.call(klien, "fin_ringkasan_wallet");
  if (hasil.error) throw new Error(hasil.error.message);
  return hasil.data;
}

export const buktiBayar = () => db().storage.from("fin-bukti-bayar");
