import { db } from "@ssn/db";
import { formatNamaOrang } from "@ssn/domain";
import type { Database, Json } from "../../../../../packages/db/src/database.types.generated";
import { labelJenisPengajuan, rincianPengajuan, type HariBanding, type JenisPengajuan } from "../../../../../packages/domain/src/hrd/pengajuan";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";

export type Pengajuan = {
  id: string; nomor: string; jenis: JenisPengajuan; rincian: keyof typeof rincianPengajuan;
  status: "Menunggu HRD" | "Disetujui" | "Ditolak" | "Ditransfer";
  nama: string; outlet: string; outlet_id: string; tanggal: string; alasan: string;
  info: string | null; sebab: "sakit" | "pribadi" | null; catatan: string | null;
  masuk: string | null; pulang: string | null; absen_kosong: string | null;
  diperiksa: string | null; ditransfer: string | null; bukti: string[]; bukti_tf: string | null;
  nominal: number | null; nama_absen: string | null; nama_penerima: string | null; cek_sistem: string;
  wallet_status?: "belum" | import("../../_finance/status-wallet").NilaiStatusWallet;
  wallet_galat?: string; akun_wallet?: string; akun_id?: string; kategori_id?: string;
  wallet_bayar?: string; biaya_admin?: number; dibayar_pada?: string | null;
  wallet_hapus_lama?: { id: string; nomor: string; status: "gagal_hapus" | "hapus_manual" }[];
};

export type Konteks = {
  id: string; nama: string; outlet_id: string; jabatan: string; hari_ini: string; batas_sesudah: number;
  batas_mendadak: number; kuota_sakit: number; nominal_kompensasi: number; banding?: HariBanding;
  sakit: Record<string, number>; rekan: { id: string; nama: string }[];
};

export type CalonKaryawan = { id: string; nama: string; tetap?: boolean };

export function opsiKaryawan(rekan: readonly CalonKaryawan[]) {
  const jumlah = new Map<string, number>();
  const daftar = rekan.map((r) => {
    const nama = formatNamaOrang(r.nama);
    jumlah.set(nama, (jumlah.get(nama) ?? 0) + 1);
    return { ...r, nama };
  });
  return daftar.map(({ id, nama, tetap }) => ({
    value: id,
    label: nama + ((jumlah.get(nama) ?? 0) > 1 ? " · " + id : "") + (tetap ? " (saat ini)" : ""),
  }));
}

export const bucketPengajuan = "hrd-bukti-pengajuan";

type RpcM2 = Extract<keyof Database["public"]["Functions"], `hrd_m2_${string}`>;

export async function rpcPengajuan<T>(nama: Exclude<RpcM2, "hrd_m2_boleh_foto">, data: Json = {}): Promise<T> {
  const hasil = await db().rpc(nama, { data });
  if (hasil.error) throw new Error(hasil.error.code === "P0001" ? hasil.error.message : "Permintaan belum berhasil. Coba lagi.");
  return hasil.data as T;
}

export const daftarPengajuan = () => rpcPengajuan<Pengajuan[]>("hrd_m2_daftar");
export const daftarPengajuanSendiri = () => rpcPengajuan<Pengajuan[]>("hrd_m2_daftar", { lingkup: "sendiri" });
export const konteksPengajuan = () => rpcPengajuan<Konteks>("hrd_m2_konteks");
export const konteksKompensasi = () => rpcPengajuan<KonteksKompensasi>("hrd_m2_konteks", { jenis: "kompensasi" });
export type KonteksKompensasi = Pick<Konteks, "id" | "nama" | "hari_ini" | "rekan">;
export function namaRincian(a: Pengajuan) {
  const rincian = rincianPengajuan[a.rincian];
  if (a.sebab) return rincian + (a.sebab === "sakit" ? " · Sakit" : " · Izin pribadi");
  if (a.absen_kosong) return rincian + " · " + ({ masuk: "Jam masuk", pulang: "Jam pulang", keduanya: "Keduanya" }[a.absen_kosong] ?? "");
  return rincian;
}

export { labelJenisPengajuan, rincianPengajuan, type JenisPengajuan };
export const rutePengajuan = { izin: "/outlet/perizinan/", banding: "/outlet/banding/", kompensasi: "/outlet/kompensasi/" };
export const daftarSaya = "/outlet/pengajuan-saya/";
export const statusPengajuan = ["Menunggu HRD", "Disetujui", "Ditolak", "Ditransfer"];

export async function unggahBukti(file: File, jenis: "ajuan" | "transfer") {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Pilih foto JPG, PNG, atau WebP.");
  const isi = await kecilkanFoto(file);
  const client = db();
  const { data: { session } } = await client.auth.getSession();
  if (!session) throw new Error("Sesi sudah berakhir. Masuk kembali.");
  const nama = jenis + "/" + session.user.id + "/" + crypto.randomUUID() + ".jpg";
  const { error } = await client.storage.from(bucketPengajuan).upload(nama, isi, { contentType: "image/jpeg" });
  if (error) throw new Error("Foto belum bisa diunggah. Coba lagi.");
  return nama;
}
