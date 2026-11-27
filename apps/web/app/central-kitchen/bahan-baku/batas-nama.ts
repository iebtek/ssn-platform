import { db, pesanGalatCK } from "@ssn/db";
import type { bacaImpor } from "./baca-impor";

export const maksNama = 30;
export const pesanBatasNama = "Nama lebih dari 30 karakter";
export const panjangNama = (nama: string) => Array.from(nama.trim()).length;

type DataImpor = ReturnType<typeof bacaImpor>["data"];
type NamaDitolak = Record<"bahan" | "produk", string[]>;

export async function periksaNamaImpor(data: DataImpor) {
  // RPC baru khusus P3, sementara tipe klien bersama mengikuti migrasi di main.
  const klien = db() as unknown as {
    rpc: (fungsi: "ck_periksa_nama_impor", argumen: { data: DataImpor }) => PromiseLike<{
      data: NamaDitolak | null;
      error: { message: string; details?: string } | null;
    }>;
  };
  const hasil = await klien.rpc("ck_periksa_nama_impor", { data });
  if (hasil.error) throw new Error(pesanGalatCK(hasil.error));
  if (!hasil.data) throw new Error("Hasil pemeriksaan nama tidak terbaca.");
  return hasil.data;
}
