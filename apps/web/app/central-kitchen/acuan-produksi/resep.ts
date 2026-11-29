export type Bahan = { id: string; nama: string; satuan: string; harga?: number; jualOutlet?: number };
export type BarisResep = { id: string; takaran: number; menyusut?: boolean };
export type KemasanJual = { id: string; isi: number };
export type Packing = {
  id: string; kode: string; nama: string; satuanId: string; aktif: boolean; baris: BarisResep[];
};
export const jenisProduk = ["Produk", "Sub Produk"] as const;
type JenisProduk = (typeof jenisProduk)[number];
export type Versi = {
  jenis?: JenisProduk;
  nomor: number;
  status: "Draf" | "Aktif" | "Diganti";
  hasil: number;
  addCost: number;
  toleransi: number;
  baris: BarisResep[];
  kemasan: KemasanJual[];
  catatan: string;
  dari?: string;
  sampai?: string;
  alasan?: string;
  hargaAktivasi?: {
    satuan: string;
    sumber: ReadonlyMap<string, number>;
    packing: ReadonlyMap<string, number>;
  };
};
export type Produk = {
  id: string; kode: string; nama: string; kategoriId: string; jenis: JenisProduk; satuan: string; aktif: boolean; versi: Versi[];
  terhapus?: boolean;
};

export function hitungModal(subtotal: number[], persen: number, hasil: number) {
  const bahan = subtotal.reduce((jumlah, biaya) => jumlah + biaya, 0);
  const tambahan = bahan * persen / 100;
  const batch = bahan + tambahan;
  return { bahan, tambahan, batch, perSatuan: batch / hasil };
}
export function hitungModalKemasan(isi: number, modalPerSatuan: number, modalPacking: number) {
  return isi * modalPerSatuan + modalPacking;
}
export function skalaModal(satuan: string) {
  return satuan === "g" || satuan === "ml" ? 100 : 1;
}
export function modalPacking(packing: Packing, bahan: Bahan[]) {
  return packing.baris.reduce((jumlah, baris) => {
    const harga = bahan.find(({ id }) => id === baris.id)?.harga;
    return jumlah + baris.takaran * (harga ?? Number.NaN);
  }, 0);
}
export function bekukanHarga(
  satuan: string, hargaSumber: ReadonlyMap<string, number>, kemasan: KemasanJual[],
  packing: Packing[], bahan: Bahan[],
): NonNullable<Versi["hargaAktivasi"]> {
  const hargaPacking = new Map<string, number>();
  for (const { id } of kemasan) {
    const acuan = packing.find((p) => p.id === id);
    if (acuan) hargaPacking.set(id, modalPacking(acuan, bahan));
  }
  return { satuan, sumber: new Map(hargaSumber), packing: hargaPacking };
}
export function modalKemasanVersi(versi: Versi, kemasan: KemasanJual, perSatuan: number, packing: Packing, bahan: Bahan[]) {
  const harga = versi.status === "Diganti"
    ? versi.hargaAktivasi?.packing.get(kemasan.id)
    : modalPacking(packing, bahan);
  return hitungModalKemasan(kemasan.isi, perSatuan, harga ?? Number.NaN);
}
export function namaStok(produk: Produk, packing: Packing) {
  const namaPacking = packing.nama.replace(/^\[Contoh\]\s*/, "");
  return produk.nama + " " + (namaPacking === "Refill Pouch 250 g" ? "Refill 250 g" : namaPacking);
}

export function nilaiResep(produk: Produk, versi: Versi, semua: Produk[], bahan: Bahan[]) {
  const tanpaHarga = new Set<string>();
  if (versi.status === "Diganti") {
    const harga = versi.hargaAktivasi?.sumber ?? new Map<string, number>();
    const subtotal = versi.baris.map(({ id, takaran }) => takaran * (harga.get(id) ?? Number.NaN));
    return { modal: hitungModal(subtotal, versi.addCost, versi.hasil), harga, tanpaHarga: [] };
  }
  function hitung(item: Produk, resep: Versi, jalur: string[]) {
    if (jalur.includes(item.id)) throw new Error("Resep berputar. Periksa pilihan sumber.");
    if (jalur.length === 3) throw new Error("Resep maksimal 3 tingkat.");
    const harga = new Map<string, number>();
    const subtotal: number[] = resep.baris.map((baris) => {
      const bahanBaris = bahan.find((b) => b.id === baris.id);
      let nilai: number;
      if (bahanBaris) {
        if (bahanBaris.harga == null) tanpaHarga.add(bahanBaris.nama);
        nilai = bahanBaris.harga ?? Number.NaN;
      } else {
        if (baris.id === item.id || jalur.includes(baris.id)) throw new Error("Resep berputar. Periksa pilihan sumber.");
        const sumber = semua.find((p) => p.id === baris.id);
        const aktif = sumber?.versi.find((v) => v.status === "Aktif");
        if (!sumber || !aktif) throw new Error((sumber?.nama ?? "Produk sumber") + " belum memiliki resep Aktif.");
        nilai = hitung(sumber, aktif, [...jalur, item.id]).modal.perSatuan;
      }
      harga.set(baris.id, nilai);
      return baris.takaran * nilai;
    });
    return { modal: hitungModal(subtotal, resep.addCost, resep.hasil), harga };
  }
  return { ...hitung(produk, versi, []), tanpaHarga: [...tanpaHarga] };
}

export function ambilDraf(produk: Produk): Versi {
  const draf = produk.versi.find((v) => v.status === "Draf");
  if (draf) return draf;
  const asal = produk.versi.find((v) => v.status === "Aktif");
  return {
    nomor: Math.max(0, ...produk.versi.map((v) => v.nomor)) + 1, status: "Draf",
    hasil: asal?.hasil ?? 0, addCost: asal?.addCost ?? 0, toleransi: asal?.toleransi ?? 5,
    baris: asal?.baris ?? [], kemasan: asal?.kemasan ?? [], catatan: asal?.catatan ?? "",
  };
}
