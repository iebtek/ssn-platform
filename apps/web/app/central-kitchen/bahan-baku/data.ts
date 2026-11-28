import { db } from "@ssn/db";
import { ambilSemua } from "../_bersama/induk";
import { bahanCK, izinHarga, kategoriCK, satuanCK } from "../_bersama/master-ck";

export async function daftarBahan() {
  const izin = izinHarga();
  const [harga, bahan, kategori, satuan, saldo] = await Promise.all([
    izin, bahanCK(), kategoriCK(), satuanCK(izin),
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
  return { rows, kategori: kategori.filter((k) => k.jenis === "bahan"), harga };
}
export type Bahan = Awaited<ReturnType<typeof daftarBahan>>["rows"][number];
