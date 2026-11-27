import { bacaCK, bolehLihatHarga, db } from "@ssn/db";
import { cacheMaster } from "./cache-ck";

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

export const izinHarga = () => cacheMaster("izin-harga", bolehLihatHarga);
export const bahanCK = () => cacheMaster("bahan", () => semua((a, b) =>
  db().from("ck_bahan").select("id,nama,sku,status,kategori_id,monitor,min_stok,frekuensi_opname")
    .order("nama").order("id").range(a, b),
));
export const supplierCK = () => cacheMaster("supplier", () => semua((a, b) =>
  bacaCK("ck_supplier").order("nama").order("id").range(a, b),
));
export const kategoriCK = () => cacheMaster("kategori", () => semua((a, b) =>
  db().from("ck_kategori").select("id,nama,jenis").order("nama").order("id").range(a, b),
));
export const produkCK = () => cacheMaster("produk", () => semua((a, b) =>
  db().from("ck_produk").select("id,nama,kode,status,kategori_id,satuan_hasil,kemasan,konversi_per_kemasan,jenis_produk")
    .order("id").range(a, b),
));
export const satuanCK = () => cacheMaster("satuan", async () => {
  const harga = await izinHarga();
  const kolom = "id,bahan_id,satuan,urutan,konversi_ke_dasar,sku,status";
  const rows = harga
    ? await semua((a, b) => db().from("ck_bahan_satuan").select("id,bahan_id,satuan,urutan,konversi_ke_dasar,sku,status,harga_beli")
        .order("bahan_id").order("urutan").range(a, b))
    : await semua((a, b) => db().from("ck_bahan_satuan").select(kolom)
        .order("bahan_id").order("urutan").range(a, b));
  return rows.map((r) => ({
    ...r, harga_beli: "harga_beli" in r && typeof r.harga_beli === "number" ? r.harga_beli : null,
  }));
});
