import { Fraction, milli, nonNegative, quantity, type Decimal } from "#domain/decimal";

type Takaran<Id extends string = string> = { id: Id; jumlah: Decimal };
type Varian<Id extends string = string> = { isi: Decimal; jumlah: Decimal; bahan: readonly Takaran<Id>[] };
type ProdukRencana = { nama: string; jenis: string; aktif: boolean };
type Rencana<Id extends string> = {
  batch: Decimal; resep: readonly Takaran<Id>[]; packing: readonly Varian<Id>[];
};
const nol = Fraction.from(0);
const jumlahDasar = (n: Fraction) => quantity(milli(n));

export function jumlahRencana(nilai: readonly Decimal[]) {
  return jumlahDasar(nilai.reduce<Fraction>((total, n) => total.plus(nonNegative(n)), nol));
}

export function bolehPilihProdukRencana(produk: ProdukRencana) {
  return produk.aktif && (produk.jenis === "Produk" || produk.jenis === "Sub Produk");
}

export function hasilStandarRencana(standar: Decimal, batch: Decimal) {
  return jumlahDasar(nonNegative(standar).times(nonNegative(batch)));
}

export function isiKemasanRencana(isi: Decimal, jumlah: Decimal) {
  return jumlahDasar(nonNegative(isi).times(nonNegative(jumlah)));
}

export function sisaPackingRencana(standar: Decimal, batch: Decimal, packing: readonly Pick<Varian, "isi" | "jumlah">[]) {
  const hasil = nonNegative(standar).times(nonNegative(batch));
  return jumlahDasar(packing.reduce((sisa, v) => sisa.minus(nonNegative(v.isi).times(nonNegative(v.jumlah))), hasil));
}

export function kebutuhanBahanRencana<Id extends string>(rencana: readonly Rencana<Id>[], stok: Partial<Record<Id, Decimal>>) {
  const masak = new Map<Id, Fraction>();
  const packing = new Map<Id, Fraction>();
  function tambah(grup: Map<Id, Fraction>, bahan: readonly Takaran<Id>[], pengali: Decimal) {
    const faktor = nonNegative(pengali);
    for (const t of bahan) grup.set(t.id, (grup.get(t.id) ?? nol).plus(nonNegative(t.jumlah).times(faktor)));
  }
  for (const r of rencana) {
    tambah(masak, r.resep, r.batch);
    for (const v of r.packing) {
      if (Fraction.from(v.jumlah).numerator !== 0n) tambah(packing, v.bahan, v.jumlah);
    }
  }
  function rincian(grup: Map<Id, Fraction>) {
    return Array.from(grup, ([id, butuh]) => {
      const saldo = Fraction.from(stok[id] ?? 0);
      const selisih = butuh.minus(saldo);
      return { id, butuh: jumlahDasar(butuh), stok: jumlahDasar(saldo), kurang: selisih.numerator > 0n ? jumlahDasar(selisih) : 0 };
    });
  }
  return { masak: rincian(masak), packing: rincian(packing) };
}

export function validasiRencana(tanggal: string, hariIni: string, baris: readonly {
  produk: ProdukRencana; batch: Decimal; pic: string; standar: Decimal;
  packing: readonly { isi: Decimal; jumlah: Decimal | null; dikenal?: boolean }[]; terkunci?: boolean;
}[]) {
  if (!tanggal || tanggal < hariIni) return "Tanggal produksi sebelum hari ini tidak boleh disimpan.";
  if (!baris.length) return "Pilih minimal satu produk.";
  for (const r of baris) {
    if (r.terkunci) continue;
    const { produk, pic, packing } = r;
    if (!bolehPilihProdukRencana(produk)) return produk.nama + " belum bisa dipilih. Gunakan Produk atau Sub Produk dengan versi Aktif.";
    const batch = Fraction.from(r.batch);
    if (batch.numerator < 1n || batch.denominator !== 1n) return "Batch minimal 1 dan harus bilangan bulat untuk " + produk.nama + ".";
    if (!pic.trim()) return "Isi PIC untuk setiap produk yang akan dimasak.";
    if ([...pic.trim()].length > 40) return "PIC maksimal 40 karakter.";
    if (produk.jenis === "Sub Produk" && packing.length) return "Sub Produk tidak punya kemasan jual.";
    if (packing.some((v) => {
      const jumlah = Fraction.from(v.jumlah ?? 0);
      return v.dikenal === false || jumlah.numerator < 0n || jumlah.denominator !== 1n || jumlah.numerator > BigInt(Number.MAX_SAFE_INTEGER);
    })) return "Jumlah kemasan harus berupa bilangan bulat yang valid.";
    if (sisaPackingRencana(r.standar, r.batch, packing.map((v) => ({ ...v, jumlah: v.jumlah ?? 0 }))) < 0)
      return "Total isi kemasan " + produk.nama + " melebihi hasil standar.";
  }
  return null;
}

type LogRencana = { status: "Draf" | "Tersimpan" | "Void"; selesai?: boolean } | null;
export const rencanaTerkunci = (log: LogRencana) => log?.status === "Tersimpan";
export function statusRencanaProduksi(disimpan: boolean, logs: readonly LogRencana[]) {
  if (!disimpan) return "Draf";
  return logs.length > 0 && logs.every((log) => rencanaTerkunci(log) && log?.selesai) ? "Selesai" : "Aktif";
}
