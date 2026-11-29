import { bacaCK, bolehLihatHarga, db } from "@ssn/db";
import { segarkanCacheDaftar } from "./cache-ck";

type Halaman<T> = { data: T[] | null; error: { message: string } | null };
export async function semua<T>(ambil: (awal: number, akhir: number) => PromiseLike<Halaman<T>>) {
  const hasil: T[] = [];
  for (let mulai = 0; ; mulai += 500) {
    const { data, error } = await ambil(mulai, mulai + 499);
    if (error) throw Error(error.message);
    hasil.push(...(data ?? []));
    if (!data || data.length < 500) return hasil;
  }
}

export const izinHarga = () => segarkanCacheDaftar("master:izin-harga", bolehLihatHarga);
export const bahanCK = () => segarkanCacheDaftar("master:bahan", () => semua((a, b) =>
  db().from("ck_bahan").select("id,nama,sku,status,kategori_id,monitor,min_stok,frekuensi_opname")
    .order("nama").order("id").range(a, b),
));
export const supplierCK = () => segarkanCacheDaftar("master:supplier", () => semua((a, b) =>
  bacaCK("ck_supplier").order("nama").order("id").range(a, b),
));
export const kategoriCK = () => segarkanCacheDaftar("master:kategori", () => semua((a, b) =>
  db().from("ck_kategori").select("id,nama,jenis").order("nama").order("id").range(a, b),
));
export const produkCK = () => segarkanCacheDaftar("master:produk", () => semua((a, b) =>
  db().from("ck_produk").select("id,nama,kode,status,kategori_id,satuan_hasil,kemasan,konversi_per_kemasan,jenis_produk")
    .order("id").range(a, b),
));
// View menyamarkan harga di database. Pemanggil daftar stok tetap meminta kolom dasar saja.
export const satuanDasarCK = () => segarkanCacheDaftar("master:satuan-dasar", () => semua((a, b) =>
  db().from("ck_bahan_satuan").select("id,bahan_id,satuan,urutan,konversi_ke_dasar,sku,status")
    .order("bahan_id").order("urutan").range(a, b),
));
export const satuanCK = () => segarkanCacheDaftar("master:satuan-harga", () => semua((a, b) =>
  db().from("ck_bahan_satuan").select("id,bahan_id,satuan,urutan,konversi_ke_dasar,sku,status,harga_beli")
    .order("bahan_id").order("urutan").range(a, b),
));
