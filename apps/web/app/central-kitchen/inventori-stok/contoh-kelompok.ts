import type { Barang, rincianStok } from "./data";

const dasar: Pick<Barang, "jenis" | "kategori" | "min" | "monitor" | "bolehPilih"> = {
  jenis: "produk", kategori: "Topping Produksi", min: null, monitor: false, bolehPilih: false,
};

const induk: Barang = {
  ...dasar, id: "contoh-minyak-bawang", nama: "[Contoh] Minyak Bawang", sku: "CONTOH-MB",
  dasar: "g", satuan: [{ nama: "g", faktor: 1 }], saldo: 1200,
};

const varian = [
  { kemasan: "Botol 150 ml", id: "contoh-minyak-bawang-150", sku: "CONTOH-MB-150", saldo: 18 },
  { kemasan: "Botol 250 ml", id: "contoh-minyak-bawang-250", sku: "CONTOH-MB-250", saldo: 10 },
].map(({ kemasan, ...data }) => ({
  kemasan,
  barang: { ...dasar, ...data, nama: induk.nama + " " + kemasan, dasar: "botol", satuan: [{ nama: "botol", faktor: 1 }] },
}));

// Contoh hanya untuk layar Inventori. Pemilih barang tetap membaca katalog database.
export const kelompokContoh = { induk, varian };
export const stokContoh = [induk, ...varian.map(({ barang }) => barang)];

export async function rincianContoh(): Promise<Awaited<ReturnType<typeof rincianStok>>> {
  return { kartu: [], dok: new Map(), inputDokumen: new Map(), modal: undefined, harga: false, riwayat: [] };
}
