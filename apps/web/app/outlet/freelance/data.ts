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

export type IsianFreelance = {
  nama: string;
  nomor_whatsapp: string;
  bank: string;
  nomor_rekening: string;
  atas_nama: string;
};

export type KolomNomor = "nomor_whatsapp" | "nomor_rekening";

export async function daftarFreelance(isian: IsianFreelance): Promise<
  { nama: string } | { duplikat: KolomNomor[] }
> {
  const { data, error } = await db().rpc("hrd_daftar_freelance", { data: isian });
  if (error?.code === "42501") throw new Error("Pendaftaran hanya tersedia untuk Crew Team Outlet.");
  if (error?.code === "P0001") throw new Error(error.message);
  if (!error && data && typeof data === "object" && !Array.isArray(data)) {
    if (typeof data.id === "string" && typeof data.nama === "string") return { nama: data.nama };
    if (Array.isArray(data.duplikat)) {
      const duplikat = data.duplikat.filter((k): k is KolomNomor =>
        k === "nomor_whatsapp" || k === "nomor_rekening");
      if (duplikat.length) return { duplikat };
    }
  }
  throw new Error("Pendaftaran freelance belum berhasil. Coba lagi.");
}
