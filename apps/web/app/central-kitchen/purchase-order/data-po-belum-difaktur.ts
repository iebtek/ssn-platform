import { db, galatKoneksiCK, pesanGalatCK } from "@ssn/db";

export type BarisPOBelumDifaktur = {
  id: string;
  nomor: string;
  tanggal: string;
  supplier: string | null;
  status: "Menunggu" | "Diproses";
  umur: number;
  barang_diterima: number;
  barang_total: number;
  draf_faktur_id: string | null;
};
export type DataPOBelumDifaktur = { tanggal: string; baris: BarisPOBelumDifaktur[]; lebih_lama: number };

export async function bacaPOBelumDifaktur() {
  const klien = db();
  const rpc = klien.rpc.bind(klien) as unknown as (nama: "ck_po_belum_difaktur") => PromiseLike<{
    data: DataPOBelumDifaktur | null;
    error: { message: string } | null;
    status: number;
  }>;
  const { data, error, status } = await rpc("ck_po_belum_difaktur");
  if (error) throw new Error(status === 0 || [502, 503, 504].includes(status) ? galatKoneksiCK : pesanGalatCK(error));
  if (!data) throw new Error("Data PO belum difakturkan tidak tersedia.");
  return data;
}
