import { db } from "@ssn/db";

export type FreelanceTerdaftar = {
  id: string;
  nama: string;
  outlet_daftar_id: string;
  outlet_daftar: string;
  tanggal_daftar: string;
};

export async function bacaFreelance(): Promise<FreelanceTerdaftar[]> {
  const { data, error } = await db().rpc("hrd_cari_freelance");
  if (error || !Array.isArray(data)) throw new Error("Daftar freelance belum berhasil dimuat.");
  return data as FreelanceTerdaftar[];
}
