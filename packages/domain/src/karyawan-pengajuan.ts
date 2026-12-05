export const kerjaPengajuan = ["nama_lengkap", "nama_panggilan", "telepon", "outlet_id", "jabatan", "tanggal_tercatat"] as const;
export const diriPengajuan = ["nik", "tempat_lahir", "tanggal_lahir", "jenis_kelamin", "alamat", "provinsi", "kota", "kode_pos", "ukuran_seragam"] as const;
export const rekeningPengajuan = ["jenis_rekening", "bank", "nomor_rekening", "nama_pemilik_rekening"] as const;
export const fotoPengajuan = ["foto", "foto_ktp"] as const;

const langkah = [kerjaPengajuan, diriPengajuan, rekeningPengajuan, fotoPengajuan] as const;
const wajib = langkah.flat();
const kolomPerubahan = [...wajib, "shopeepay", "gopay", "ovo"] as const;

export function cekPengajuanKaryawan(isi: Record<string, unknown>, tahap: number | "perubahan") {
  const kolom = tahap === "perubahan"
    ? kolomPerubahan.filter((k) => Object.hasOwn(isi, k) || (Object.hasOwn(isi, "jenis_rekening") && rekeningPengajuan.some((r) => r === k)))
    : langkah[tahap] ?? wajib;
  return kolom.filter((k) => {
    const nilai = isi[k];
    if (k === "jenis_rekening") return nilai !== "bank" && nilai !== "e-wallet";
    if (k === "foto" || k === "foto_ktp") return nilai !== true;
    return typeof nilai !== "string" || !nilai.trim();
  });
}
