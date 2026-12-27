import { db, pesanGalatCK } from "@ssn/db";
import { rpcPembayaran } from "../../_finance/rpc";
import type { DataUmumSupplier } from "../../central-kitchen/supplier/data-umum";
import type { Metode, RincianMetode } from "../../central-kitchen/supplier/metode";

export type SupplierOutlet = DataUmumSupplier & {
  id: string;
  sumber: "CK" | "supplier_luar";
  termin_hari: number | null;
  kategori_wallet: string | null;
  kategori_wallet_id: string | null;
  ada_metode_bayar: boolean | null;
};

type GalatRPC = { code: string; message: string; details: string };
function periksaGalat(error: GalatRPC | null) {
  if (!error) return;
  const pesan = pesanGalatCK(error);
  throw new Error(error.code === "P0001" && pesan === pesanGalatCK({ message: "" })
    ? error.message : pesan, { cause: error });
}

export async function daftarSupplierOutlet() {
  const { data, error } = await db().rpc("outlet_daftar_supplier");
  periksaGalat(error);
  return data as SupplierOutlet[];
}

export async function rincianMetodeOutlet(supplier: string) {
  const { data, error } = await db().rpc("outlet_rincian_metode_supplier", { data: { supplier } });
  periksaGalat(error);
  return data as unknown as RincianMetode;
}

export const kategoriSupplierOutlet = () => rpcPembayaran<{ id: string; nama: string }[]>("fin_pilihan_kategori_wallet");

type IsianSupplier = {
  id?: string;
  nama: string;
  telepon: string;
  kota: string;
  alamat: string;
  keterangan: string;
  status: string;
  termin_hari: number;
  kategori_wallet_id?: string;
  metode_bayar?: Metode[];
  revisi_metode_bayar?: number;
};

export async function simpanSupplierOutlet(isian: IsianSupplier) {
  const { data, error } = await db().rpc("outlet_simpan_supplier", { data: { ...isian, sumber: "supplier_luar" } });
  periksaGalat(error);
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
  return data;
}

export async function hapusSupplierOutlet(id: string) {
  const { error } = await db().rpc("outlet_hapus_supplier", { data: { id, sumber: "supplier_luar" } });
  periksaGalat(error);
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
}
