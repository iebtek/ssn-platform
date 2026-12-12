import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { sesiUji } from "./local-auth.mjs";

export async function katalogStokUji() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60[1-5]01|60601|60701|60801)$/.test(url)) throw Error("Fixture stok memakai Supabase lokal.");
  const kode = randomUUID().slice(0, 7);
  const sesi = await sesiUji("qa-p11f-" + kode, "owner", true);
  const auth = { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token };
  async function baca<T>(path: string, data?: object): Promise<T> {
    const respons = await fetch(url + "/rest/v1/" + path, data ? {
      method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ data }),
    } : { headers: auth });
    if (!respons.ok) throw Error(path + " · " + await respons.text());
    return respons.json();
  }
  const rpc = <T>(fungsi: string, data: object) => baca<T>("rpc/ck_" + fungsi, data);
  const nama = "Minyak " + kode;
  const bahan = await rpc<string>("simpan_bahan", {
    nama: "Bahan " + kode, sku: "P11F-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const supplier = await rpc<string>("simpan_supplier", { nama: "Pemasok " + kode, telepon: "uji" });
  const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  await rpc("simpan_faktur", {
    ...await dataFotoNotaUji(sesi.access_token),
    tanggal: hari, supplier_id: supplier, no_nota: "P11F-" + kode,
    baris: [{ bahan_id: bahan, satuan: "g", qty: 100, harga_satuan: 10 }],
  });
  const { produk_id: induk, versi_id } = await rpc<{ produk_id: string; versi_id: string }>("acuan_baru", { nama, satuan_hasil: "g" });
  const satuan_kemasan_id = await rpc<string>("atur_satuan_kemasan", { aksi: "tambah", nama: "botol " + kode });
  const label = ["Botol 150 " + kode, "Botol 250 " + kode];
  const kemasan = [];
  for (const nama of label) {
    const acuan_packing_id = await rpc<string>("simpan_acuan_packing", {
      nama, satuan_kemasan_id, bahan: [{ bahan_id: bahan, jumlah: 1 }],
    });
    kemasan.push({ acuan_packing_id, isi: 10 });
  }
  await rpc("simpan_draf_resep", {
    produk_id: induk, versi_id, hasil_standar: 1380, kemasan, baris: [{ jenis_item: "bahan", item_id: bahan, takaran: 1 }],
  });
  await rpc("aktifkan_resep", { versi_id, alasan_perubahan: "Uji stok" });
  const varian = await baca<{ id: string; nama: string; satuan_hasil: string }[]>(
    "ck_produk?select=id,nama,satuan_hasil&produk_induk_id=eq." + induk + "&order=nama",
  );
  expect(varian.map((v) => v.nama)).toEqual(label.map((l) => nama + " " + l));
  const { id: log_id } = await rpc<{ id: string }>("simpan_log_masak", {
    produk_id: induk, tanggal: hari, batch: 1, hasil_real: 1380,
  });
  await rpc("simpan_packing", {
    log_id, tanggal: hari, baris: [{ varian_id: varian[0].id, jumlah: 18, tidak_lolos: 0 }],
  });
  return { baca, rpc, nama, bahan, induk, varian, label, kode, hari };
}
