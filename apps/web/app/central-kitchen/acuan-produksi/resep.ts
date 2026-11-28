export type Bahan = { id: string; nama: string; satuan: string; harga?: number; kemasan?: boolean };
export type BarisResep = {
  id: string; takaran: number; ditimbang?: boolean; sebelum?: number; sesudah?: number; tanggalUkur?: string;
};
export type Biaya = { batch: number; porsi?: number; kemasan?: number };
export type Versi = {
  nomor: number;
  status: "Draf" | "Aktif" | "Diganti";
  hasil: number;
  addCost: number;
  baris: BarisResep[];
  dari?: string;
  sampai?: string;
  alasan?: string;
  hpp?: Biaya;
};
export type Produk = {
  id: string;
  nama: string;
  jenis: "Produksi" | "Kemasan ulang" | "Dagang";
  satuan?: string;
  standar?: number;
  realAwal?: number;
  ukuranPorsi?: number;
  isiKemasan?: number;
  simpanStok?: boolean;
  induk?: string;
  hargaOutlet?: number;
  versi: Versi[];
};

export function hitungHpp(
  biayaBaris: number[], addCost: number, hasil: number, ukuranPorsi?: number, isiKemasan?: number,
): Biaya {
  const batch = biayaBaris.reduce((jumlah, biaya) => jumlah + biaya, 0) * (1 + addCost / 100);
  if (!hasil || !ukuranPorsi) return { batch };
  const porsi = batch / (hasil / ukuranPorsi);
  return { batch, porsi, kemasan: isiKemasan ? porsi * isiKemasan : undefined };
}

export function nilaiResep(produk: Produk, versi: Versi, semua: Produk[], bahan: Bahan[]) {
  const tanpaHarga = new Set<string>();
  function hitung(item: Produk, resep: Versi, jalur: string[]): Biaya {
    if (jalur.includes(item.id)) throw Error("Sub-resep berputar. Periksa pilihan produk.");
    if (jalur.length === 3) throw Error("Sub-resep maksimal 3 tingkat.");
    if (!(resep.hasil > 0) || !(resep.addCost >= 0)) throw Error("Isi hasil standar lebih dari nol dan Add cost yang sah.");
    const biaya = resep.baris.map((baris) => {
      if (!(baris.takaran > 0)) throw Error("Takaran setiap barang harus lebih dari nol.");
      const bahanBaris = bahan.find((b) => b.id === baris.id);
      if (bahanBaris) {
        if (bahanBaris.harga == null) tanpaHarga.add(bahanBaris.nama);
        return baris.takaran * (bahanBaris.harga ?? 0);
      }
      const turunan = semua.find((p) => p.id === baris.id);
      if (!turunan || turunan.jenis !== "Produksi") throw Error("Barang resep tidak tersedia.");
      const aktif = turunan.versi.find((v) => v.status === "Aktif");
      if (!aktif) throw Error(turunan.nama + " belum memiliki resep Aktif.");
      const hasil = hitung(turunan, aktif, [...jalur, item.id]);
      return ((aktif.hpp ?? hasil).batch / aktif.hasil) * baris.takaran;
    });
    return hitungHpp(biaya, resep.addCost, resep.hasil, item.ukuranPorsi, item.isiKemasan);
  }
  const hpp = hitung(produk, versi, []);
  return { hpp, tanpaHarga: [...tanpaHarga] };
}

export function ambilDraf(produk: Produk): Versi {
  const draf = produk.versi.find((v) => v.status === "Draf");
  if (draf) return draf;
  const aktif = produk.versi.find((v) => v.status === "Aktif");
  return {
    nomor: Math.max(0, ...produk.versi.map((v) => v.nomor)) + 1,
    status: "Draf",
    hasil: aktif?.hasil ?? 0,
    addCost: aktif?.addCost ?? 0,
    baris: aktif?.baris.map((b) => ({ ...b })) ?? [],
  };
}
