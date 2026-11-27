import { bolehLihatHarga, db } from "@ssn/db";
import { ambilSemua } from "../_bersama/induk";

export async function daftarBahan() {
  const izin = bolehLihatHarga();
  const [harga, bahan, kategori, satuan, saldo] = await Promise.all([
    izin,
    ambilSemua((a, b) =>
      db()
        .from("ck_bahan")
        .select("id,nama,sku,kategori_id,monitor,min_stok,frekuensi_opname,status")
        .order("nama")
        .order("id")
        .range(a, b),
    ),
    ambilSemua((a, b) =>
      db().from("ck_kategori").select("id,nama").eq("jenis", "bahan").order("nama").order("id").range(a, b),
    ),
    izin.then((boleh) =>
      boleh
        ? ambilSemua((a, b) =>
            db()
              .from("ck_bahan_satuan")
              .select("bahan_id,satuan,urutan,konversi_ke_dasar,sku,status,harga_beli")
              .order("bahan_id")
              .order("urutan")
              .range(a, b),
          )
        : ambilSemua((a, b) =>
            db()
              .from("ck_bahan_satuan")
              .select("bahan_id,satuan,urutan,konversi_ke_dasar,sku,status")
              .order("bahan_id")
              .order("urutan")
              .range(a, b),
          ),
    ),
    izin.then((boleh) =>
      boleh
        ? ambilSemua((a, b) =>
            db()
              .from("ck_stok_saldo")
              .select("item_id,harga_modal")
              .eq("jenis_item", "bahan")
              .order("item_id")
              .range(a, b),
          )
        : [],
    ),
  ]);
  const modal = new Map(saldo.map((s) => [s.item_id, s.harga_modal]));
  const rows = bahan.map((b) => ({
    ...b,
    modal: modal.get(b.id),
    satuan: satuan
      .filter((s) => s.bahan_id === b.id)
      .map((s) => ({
        nama: s.satuan,
        faktor: String(s.konversi_ke_dasar),
        sku: s.sku ?? "",
        status: s.status,
        harga: "harga_beli" in s && s.harga_beli != null ? String(s.harga_beli) : "",
      })),
  }));
  return { rows, kategori, harga };
}
export type Bahan = Awaited<ReturnType<typeof daftarBahan>>["rows"][number];
