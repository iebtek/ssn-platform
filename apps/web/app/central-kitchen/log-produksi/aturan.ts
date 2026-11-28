export type BarisPacking = { isi: number; jumlah: number; gagal: number };

export function hitungPacking(baris: readonly BarisPacking[], curahDibuang: number) {
  return baris.reduce((total, r) => ({
    terpakai: total.terpakai + r.isi * r.jumlah,
    gagal: total.gagal + r.isi * r.gagal,
  }), { terpakai: curahDibuang, gagal: curahDibuang });
}

export function sisaCurah(hasil: number, packing: readonly number[]) {
  return hasil - packing.reduce((total, n) => total + n, 0);
}

export function hitungWaste(standarBatch: number, batch: number, hasil: number, gagal: number, toleransi: number) {
  const standar = standarBatch * batch;
  const kurang = Math.max(0, standar - hasil);
  const total = kurang + gagal;
  const persen = standar > 0 ? total / standar * 100 : 0;
  return { standar, kurang, total, persen, diAtas: persen > toleransi };
}

export function susut(sebelum: number, sesudah: number) {
  return sebelum > 0 ? (sebelum - sesudah) / sebelum * 100 : undefined;
}

export function modalAktual(bahan: number, biayaTambahan: number, hasil: number, per: number) {
  return hasil > 0 ? bahan * (1 + biayaTambahan / 100) / hasil * per : undefined;
}
