import { db, pesanGalatCK } from "@ssn/db";
import type { BarisFakturNota, HasilNota } from "@ssn/domain";
import { formatRupiah } from "../_bersama/isian";

export const pembayaran = {
  menunggu_baca: "Menunggu baca nota",
  perlu_cek: "Perlu cek harga",
  siap_bayar: "Siap dibayar",
  lunas: "Lunas",
} as const;
export type StatusBayar = keyof typeof pembayaran;

export type RincianCekNota = {
  id: string;
  nomor: string;
  tanggal: string;
  supplier: string;
  po: string | null;
  dibuat: string;
  peran: string | null;
  selesai: string | null;
  status: StatusBayar;
  alasan: string | null;
  alasanTanpaNota?: string | null;
  revisi?: string | null;
  penyebab?: "kunci_kosong" | "foto_gagal" | "ai_ditolak" | "ai_terpotong" | "json_rusak" | "kosong" | "yakin_rendah" | "berhasil" | null;
  contoh: boolean;
  upaya: string | null;
  total: number;
  foto: string[];
  baris: (BarisFakturNota & { hargaPO?: number | null; nota: { jumlahNota: number | null; hargaNota: number | null; hargaBeda?: boolean } | null })[];
};

export async function rpcNota(nama: "ck_rincian_cek_nota" | "ck_putuskan_harga_nota", data: object) {
  const client = db();
  // Kontrak RPC ini mengikuti migrasi P14b.
  const rpc = client.rpc as unknown as (nama: string, args: { data: object }) =>
    PromiseLike<{ data: unknown; error: { message: string } | null }>;
  const hasil = await rpc.call(client, nama, { data });
  if (hasil.error) throw new Error(hasil.error.message.includes(" ") ? hasil.error.message : pesanGalatCK(hasil.error));
  return hasil.data;
}

export async function bacaNota(body: { id?: string; foto?: string[]; draf_id?: string; ulang?: boolean }) {
  const { data, error } = await db().functions.invoke<{ hasil?: HasilNota | null; contoh?: boolean }>("nota-baca", { body, timeout: body.id && !body.ulang ? 20_000 : 60_000 });
  if (error) throw new Error("Nota belum terbaca.");
  return data;
}

export const storageNota = () => db().storage.from("ck-nota");

export const alamatCekHarga = (id: string) => "/central-kitchen/faktur-pembelian/?cek=" + encodeURIComponent(id);
export const nilaiSelisih = (nilai: number | null | undefined) =>
  nilai == null ? "—" : (nilai > 0 ? "+" : nilai < 0 ? "−" : "") + formatRupiah(Math.abs(nilai));
