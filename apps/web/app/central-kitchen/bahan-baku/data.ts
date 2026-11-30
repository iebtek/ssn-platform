import { db, pesanGalatCK } from "@ssn/db";
import { bahanCK, izinHarga, kategoriCK, satuanDasarCK, satuanCK, semua } from "../_bersama/master-ck";

async function bahanDenganTanda() {
  const hasil = [];
  for (let awal = 0; ; awal += 500) {
    const { data, error } = await db().from("ck_bahan")
      .select("id,nama,sku,status,kategori_id,monitor,min_stok,frekuensi_opname,bisa_dijual")
      .order("nama").order("id").range(awal, awal + 499);
    if (error && (error.code === "42703" || error.code === "PGRST204") && error.message.includes("bisa_dijual"))
      return { bahan: await bahanCK(), tandaTersedia: false } as const;
    if (error) throw Error(pesanGalatCK(error));
    hasil.push(...(data ?? []));
    if (!data || data.length < 500) return { bahan: hasil, tandaTersedia: true } as const;
  }
}

export async function daftarBahan() {
  const [{ bahan, tandaTersedia }, kategori, satuan] = await Promise.all([bahanDenganTanda(), kategoriCK(), satuanDasarCK()]);
  const rows = gabung(bahan, satuan);
  return { rows, tandaTersedia, kategori: kategori.filter((k) => k.jenis === "bahan") };
}

export async function hargaBahan() {
  const [harga, satuan, saldo] = await Promise.all([
    izinHarga(), satuanCK(),
    semua((a, b) => db().from("ck_stok_saldo").select("item_id,harga_modal")
      .eq("jenis_item", "bahan").order("item_id").range(a, b)).catch((e: unknown) => {
        throw new Error(pesanGalatCK(e instanceof Error ? e : { message: "Gagal memuat data." }));
      }),
  ]);
  return { harga, satuan, saldo };
}

function gabung(bahan: (Awaited<ReturnType<typeof bahanCK>>[number] & { bisa_dijual?: boolean })[], satuan: Awaited<ReturnType<typeof satuanDasarCK>>) {
  const perBahan = new Map<string, typeof satuan>();
  for (const unit of satuan) {
    const grup = perBahan.get(unit.bahan_id);
    if (grup) grup.push(unit);
    else perBahan.set(unit.bahan_id, [unit]);
  }
  return bahan.map((b) => ({
    ...b,
    satuan: (perBahan.get(b.id) ?? []).map((s) => ({
      nama: s.satuan, faktor: String(s.konversi_ke_dasar), sku: s.sku ?? "", status: s.status, harga: "",
    })),
  }));
}

export function isiHargaBahan(bahan: Bahan, data: Awaited<ReturnType<typeof hargaBahan>>) {
  const satuan = data.satuan.filter((s) => s.bahan_id === bahan.id);
  return {
    ...bahan,
    modal: data.saldo.find((s) => s.item_id === bahan.id)?.harga_modal,
    satuan: bahan.satuan.map((s) => {
      const harga = satuan.find((u) => u.satuan === s.nama)?.harga_beli;
      return { ...s, harga: data.harga && harga != null ? String(harga) : "" };
    }),
  };
}

export type Bahan = ReturnType<typeof gabung>[number] & { modal?: number | null };
