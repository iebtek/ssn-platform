import { Fraction, milli, nonNegative, quantity, type Decimal } from "#domain/decimal";
import type { Peran } from "#domain/peran";

export * from "#domain/produksi/rencana";

type BarangJual = { jenis: string; kemasanJual?: boolean; bisaDijual?: boolean };
type BarisNota<Id extends string = string> = {
  id: Id; jumlah: Decimal | null; harga: Decimal | null;
  hargaJual: Decimal | null; hargaDiubah: boolean;
};
const nol = Fraction.from(0);
const sama = (a: Decimal | null, b: Decimal | null) =>
  a === null || b === null ? a === b : Fraction.from(a).minus(Fraction.from(b)).numerator === 0n;
const dasar = (n: Fraction) => quantity(milli(n));

export function bolehDijual(barang: BarangJual) {
  return barang.jenis === "Produk" && barang.kemasanJual === true ||
    barang.jenis === "Bahan Baku" && barang.bisaDijual === true;
}

export const bolehUbahHargaJual = (peran?: Peran) => peran === "owner";
export const bolehUbahHargaBaris = (peran?: Peran) => bolehUbahHargaJual(peran) || peran === "manager";
export const hargaAwalPenjualan = (hargaJual: Decimal | null) => hargaJual;

export function subtotalPenjualan(jumlah: Decimal | null, harga: Decimal | null) {
  return nonNegative(jumlah ?? 0).times(nonNegative(harga ?? 0)).decimal(0);
}

export function totalPenjualan(baris: readonly Pick<BarisNota, "jumlah" | "harga">[]) {
  return baris.reduce((total, r) => total.plus(Fraction.from(subtotalPenjualan(r.jumlah, r.harga))), nol).decimal(0);
}

export function marginPenjualan(harga: Decimal, modal: Decimal) {
  const jual = nonNegative(harga);
  const margin = jual.minus(nonNegative(modal));
  return { nominal: margin.decimal(), persen: jual.numerator ? margin.times(Fraction.from(100)).over(jual).decimal(1) : null };
}

export function siapkanPenjualan<Id extends string>(peran: Peran | undefined, final: boolean, baris: readonly (BarisNota<Id> & {
  barang: BarangJual;
  tersimpan?: { harga: Decimal | null; hargaDiubah: boolean };
})[]) {
  const umum = "Pilih barang dan isi jumlah serta Harga Jual pada setiap baris.";
  const bolehManual = bolehUbahHargaBaris(peran);
  const galat = (pesan: string) => ({ galat: pesan, baris: [], diperbarui: [] });
  const hasil = [];
  const diperbarui = [];
  if (final && !baris.length) return galat(umum);
  for (const r of baris) {
    if (!bolehDijual(r.barang)) return galat("Pilih barang yang bisa dijual.");
    if (r.hargaDiubah && !bolehManual &&
      !(r.tersimpan?.hargaDiubah && sama(r.harga, r.tersimpan.harga)))
      return galat("Harga baris hanya bisa diubah Management atau Manager.");
    const harga = r.hargaDiubah ? r.harga : hargaAwalPenjualan(r.hargaJual);
    if (final && harga === null && !bolehManual)
      return galat("Ada barang yang belum punya Harga Jual. Minta Management mengisi Harga Produk, lalu tambahkan ulang barang itu.");
    if (final && (harga === null || Fraction.from(harga).numerator < 0n || !milli(nonNegative(r.jumlah ?? 0)))) return galat(umum);
    if (!r.hargaDiubah && !sama(r.harga, harga)) diperbarui.push({ id: r.id, lama: r.harga, baru: harga });
    hasil.push({ id: r.id, harga, hargaJualMaster: r.hargaJual, hargaDiubah: r.hargaDiubah });
  }
  return { galat: null, baris: hasil, diperbarui };
}

export function mutasiPenjualan<Id extends string>(
  aksi: "Final" | "Void", tanggal: string,
  baris: readonly { id: Id; jumlah: Decimal }[],
  saldo: Partial<Record<Id, Decimal>> = {},
) {
  const berjalan = new Map<Id, Fraction>();
  const peringatan: { id: Id; stok: number; dijual: number; jadi: number }[] = [];
  const mutasi = baris.flatMap(({ id, jumlah }) => {
    const qty = nonNegative(jumlah);
    if (!qty.numerator) return [];
    const delta = aksi === "Final" ? nol.minus(qty) : qty;
    const sebelum = berjalan.get(id) ?? Fraction.from(saldo[id] ?? 0);
    const sesudah = sebelum.plus(delta);
    berjalan.set(id, sesudah);
    if (aksi === "Final" && sesudah.numerator < 0n)
      peringatan.push({ id, stok: dasar(sebelum), dijual: dasar(qty), jadi: dasar(sesudah) });
    return [{ id, tanggal, kolom: "Terjual", delta: dasar(delta) }];
  });
  return { mutasi, peringatan };
}

export function saldoPenjualan(saldoAwal: Decimal, mutasi: readonly Decimal[]) {
  return dasar(mutasi.reduce<Fraction>((saldo, delta) => saldo.plus(Fraction.from(delta)), Fraction.from(saldoAwal)));
}
