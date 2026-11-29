import { Fraction, milli, nonNegative, type Decimal } from "#domain/decimal";
import { formatNumber } from "#domain/format";

export const jenisProduk = ["Produk", "Sub Produk"] as const;
type JenisProduk = (typeof jenisProduk)[number];
type Modal = Fraction | Decimal;
type Harga = Readonly<Record<string, Modal | null>>;
type BahanAcuan = { id: string; nama: string; harga?: Decimal };
type BarisAcuan<N> = { id: string; takaran: N; menyusut?: boolean };
type KemasanAcuan<N> = { id: string; isi: N };
type PackingAcuan<N = Decimal> = { id: string; nama: string; baris: readonly BarisAcuan<N>[] };

export type HargaAktivasi = { satuan: string; sumber: Harga; packing: Harga };
export type VersiAcuan<N = Decimal> = {
  jenis?: JenisProduk;
  nomor: number;
  status: "Draf" | "Aktif" | "Diganti";
  hasil: N;
  addCost: N;
  toleransi: N;
  baris: BarisAcuan<N>[];
  kemasan: KemasanAcuan<N>[];
  catatan: string;
  dari?: string;
  sampai?: string;
  alasan?: string;
  hargaAktivasi?: HargaAktivasi;
};
type ProdukAcuan<N = Decimal> = {
  id: string; nama: string; jenis: JenisProduk; satuan: string; versi: VersiAcuan<N>[];
  hasilRealAwal?: Decimal; terhapus?: boolean;
};

const nol = Fraction.from(0);
const seratus = Fraction.from(100);

function jumlahDasar(nilai: Decimal) {
  const angka = nonNegative(nilai);
  milli(angka);
  return angka;
}

function pecahan(nilai: Modal) {
  return nilai instanceof Fraction ? nilai : Fraction.from(nilai);
}

function hargaBaris(harga: Harga, id: string) {
  return Object.hasOwn(harga, id) ? harga[id] : null;
}

function jumlahModal(subtotal: readonly (Fraction | null)[]) {
  let total = nol;
  for (const biaya of subtotal) {
    if (biaya === null) return null;
    total = total.plus(biaya);
  }
  return total;
}

export function skalaModal(satuan: string) {
  return satuan === "g" || satuan === "ml" ? 100 : 1;
}

export function skalaHargaAcuan(harga: Modal | null, skala: number) {
  return harga === null ? null : pecahan(harga).times(Fraction.from(skala));
}

export function selisihModalAcuan(a: Modal | null, b: Modal | null, skala: number) {
  return a === null || b === null ? null : skalaHargaAcuan(pecahan(a).minus(pecahan(b)), skala);
}

export function subtotalModalAcuan(takaran: Decimal, harga: Modal | null) {
  const jumlah = jumlahDasar(takaran);
  return harga === null ? null : jumlah.times(pecahan(harga));
}

export function hitungModalAcuan(subtotal: readonly (Modal | null)[], persen: Decimal, hasil: Decimal, satuan = "pcs") {
  const jumlah = jumlahDasar(hasil);
  const porsi = nonNegative(persen).over(seratus);
  const bahan = jumlahModal(subtotal.map((biaya) => biaya === null ? null : pecahan(biaya)));
  const tambahan = bahan?.times(porsi) ?? null;
  const batch = bahan && tambahan && bahan.plus(tambahan);
  const perSatuan = jumlah.numerator > 0n && batch ? batch.over(jumlah) : null;
  return { bahan, tambahan, batch, perSatuan, perTampilan: skalaHargaAcuan(perSatuan, skalaModal(satuan)) };
}

export function hitungModalKemasanAcuan(isi: Decimal, perSatuan: Modal | null, modalPacking: Modal | null) {
  const modalIsi = subtotalModalAcuan(isi, perSatuan);
  return modalIsi === null || modalPacking === null ? null : modalIsi.plus(pecahan(modalPacking));
}

export function modalPackingAcuan(packing: PackingAcuan, bahan: readonly BahanAcuan[]) {
  const tanpaHarga = new Set<string>();
  const subtotal = packing.baris.map(({ id, takaran }) => {
    const sumber = bahan.find((b) => b.id === id);
    if (sumber?.harga == null) tanpaHarga.add(sumber?.nama ?? id);
    return subtotalModalAcuan(takaran, sumber?.harga ?? null);
  });
  return { total: jumlahModal(subtotal), subtotal, tanpaHarga: [...tanpaHarga] };
}

export function modalKemasanVersiAcuan(versi: VersiAcuan, kemasan: KemasanAcuan<Decimal>, perSatuan: Modal | null,
  packing: PackingAcuan, bahan: readonly BahanAcuan[]) {
  const harga = versi.status === "Diganti"
    ? hargaBaris(versi.hargaAktivasi?.packing ?? {}, kemasan.id)
    : modalPackingAcuan(packing, bahan).total;
  return hitungModalKemasanAcuan(kemasan.isi, perSatuan, harga);
}

export function namaStokAcuan(namaProduk: string, namaPacking: string) {
  return namaProduk + " " + namaPacking;
}

export function nilaiResepAcuan(produk: ProdukAcuan, versi: VersiAcuan, semua: readonly ProdukAcuan[], bahan: readonly BahanAcuan[]) {
  const tanpaHarga = new Set<string>();
  function hitung(item: ProdukAcuan, resep: VersiAcuan, jalur: readonly string[]) {
    if (jalur.includes(item.id)) throw new Error("Resep berputar. Periksa pilihan sumber.");
    if (jalur.length === 3) throw new Error("Resep maksimal 3 tingkat.");
    const harga: Harga = resep.status === "Diganti" ? resep.hargaAktivasi?.sumber ?? {}
      : Object.fromEntries(resep.baris.map(({ id }) => {
        const komponen = bahan.find((b) => b.id === id);
        if (komponen) {
          if (komponen.harga == null) tanpaHarga.add(komponen.nama);
          return [id, komponen.harga ?? null];
        }
        const sumber = semua.find((p) => p.id === id && !p.terhapus);
        const aktif = sumber?.versi.find((v) => v.status === "Aktif");
        if (id === item.id || jalur.includes(id)) throw new Error("Resep berputar. Periksa pilihan sumber.");
        if (!sumber || !aktif) throw new Error((sumber?.nama ?? "Produk sumber") + " belum memiliki resep Aktif.");
        return [id, hitung(sumber, aktif, [...jalur, item.id]).modal.perSatuan];
      }));
    const subtotal = resep.baris.map(({ id, takaran }) => subtotalModalAcuan(takaran, hargaBaris(harga, id)));
    const satuan = resep.status === "Diganti" ? resep.hargaAktivasi?.satuan ?? item.satuan : item.satuan;
    return { modal: hitungModalAcuan(subtotal, resep.addCost, resep.hasil, satuan), subtotal, harga };
  }
  return { ...hitung(produk, versi, []), tanpaHarga: [...tanpaHarga] };
}

export function bekukanHargaAcuan(satuan: string, harga: Harga, kemasan: readonly KemasanAcuan<Decimal>[],
  packing: readonly PackingAcuan[], bahan: readonly BahanAcuan[]): HargaAktivasi {
  const salinan = Object.fromEntries(kemasan.map(({ id }) => {
    const acuan = packing.find((p) => p.id === id);
    return [id, acuan ? modalPackingAcuan(acuan, bahan).total : null];
  }));
  return { satuan, sumber: { ...harga }, packing: salinan };
}

export function ambilDrafAcuan<N extends Decimal>(versi: readonly VersiAcuan<N>[]): VersiAcuan<N | number> {
  const draf = versi.find((v) => v.status === "Draf");
  if (draf) return draf;
  const asal = versi.find((v) => v.status === "Aktif");
  return {
    nomor: Math.max(0, ...versi.map((v) => v.nomor)) + 1, status: "Draf",
    hasil: asal?.hasil ?? 0, addCost: asal?.addCost ?? 0, toleransi: asal?.toleransi ?? 5,
    baris: asal?.baris.map((b) => ({ ...b })) ?? [], kemasan: asal?.kemasan.map((k) => ({ ...k })) ?? [],
    catatan: asal?.catatan ?? "",
  };
}

export function validasiResepAcuan(jenis: JenisProduk, versi: VersiAcuan, alasan?: string) {
  const final = alasan !== undefined;
  if (jenis === "Produk" && !versi.kemasan.length) throw new Error("Produk wajib memiliki minimal satu Kemasan jual.");
  if (jenis === "Sub Produk" && versi.kemasan.length) throw new Error("Sub Produk tidak boleh memiliki Kemasan jual.");
  if (final && !alasan.trim()) throw new Error("Isi alasan perubahan sebelum mengaktifkan resep.");

  let hasilValid = false;
  try {
    hasilValid = jumlahDasar(versi.hasil).numerator > 0n && nonNegative(versi.addCost).numerator >= 0n &&
      nonNegative(versi.toleransi).minus(seratus).numerator <= 0n;
  } catch {
    // Form bisa mengirim isian angka yang masih kosong.
  }
  if (!hasilValid) throw new Error("Isi satuan hasil, hasil standar lebih dari nol, biaya tambahan, dan toleransi 0–100%.");

  if (final && !versi.baris.length) throw new Error("Pilih setidaknya satu bahan atau produk sumber.");
  const jumlah = [...versi.baris.map((b) => b.takaran), ...versi.kemasan.map((k) => k.isi)];
  const angkaValid = jumlah.every((nilai) => {
    try {
      const dasar = jumlahDasar(nilai);
      return !final || dasar.numerator > 0n;
    } catch {
      return false;
    }
  });
  if (!angkaValid) throw new Error(final ? "Isi semua takaran dan isi per kemasan lebih dari nol."
    : "Isi takaran dan isi per kemasan dengan angka nol atau lebih.");
}

export function aktifkanVersiAcuan<N extends Decimal>(produk: ProdukAcuan<N>, draf: VersiAcuan<N>, alasan: string, tanggal: string,
  semua: readonly ProdukAcuan[], packing: readonly PackingAcuan[], bahan: readonly BahanAcuan[]) {
  if (draf.status !== "Draf" || !produk.versi.some((v) => v.nomor === draf.nomor && v.status === "Draf"))
    throw new Error("Pilih versi Draf untuk diaktifkan.");
  validasiResepAcuan(produk.jenis, draf, alasan);
  const { tanpaHarga, harga, modal } = nilaiResepAcuan(produk, draf, semua, bahan);
  for (const { id } of draf.kemasan) {
    const acuan = packing.find((p) => p.id === id);
    if (!acuan) throw new Error("Pilih Acuan Packing yang masih tersedia.");
    tanpaHarga.push(...modalPackingAcuan(acuan, bahan).tanpaHarga);
  }
  if (tanpaHarga.length) throw new Error("Harga belum lengkap " + [...new Set(tanpaHarga)].join(", ") + ".");
  if (modal.perSatuan === null) throw new Error("Modal resep belum lengkap.");
  const aktif: VersiAcuan<N> = {
    ...draf, status: "Aktif", jenis: produk.jenis, dari: tanggal, alasan: alasan.trim(),
    hargaAktivasi: bekukanHargaAcuan(produk.satuan, harga, draf.kemasan, packing, bahan),
  };
  const versi = produk.versi.map((v): VersiAcuan<N> => v.nomor === aktif.nomor ? aktif
    : v.status === "Aktif" ? { ...v, status: "Diganti", sampai: tanggal } : v);
  const peringatan = produk.hasilRealAwal != null && jumlahDasar(draf.hasil).minus(jumlahDasar(produk.hasilRealAwal)).numerator > 0n
    ? "Hasil standar lebih besar dari hasil real awal." : null;
  return { aktif, versi, peringatan };
}

export function alasanHapusAcuan(jenis: "Packing" | "Produk", pemakaian: number) {
  if (pemakaian <= 0) return null;
  return jenis === "Packing" ? "Dipakai di " + formatNumber(pemakaian) + " resep." : "Produk sudah pernah dipakai. Nonaktifkan produk.";
}
