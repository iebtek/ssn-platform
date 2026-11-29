// Adaptor angka untuk tes prototipe P8b. Log memakai hasil domain secara langsung.
import {
  hitungPacking as packingDomain, hitungWaste as wasteDomain, modalAktualLog, skalaModalLog,
  sisaBelumDikemas as sisaDomain, susut as susutDomain,
} from "@ssn/domain";

export type BarisPacking = { isi: number; jumlah: number; gagal: number };
const angka = (nilai: ReturnType<typeof sisaDomain>) => Number(nilai.decimal());

export function hitungPacking(baris: readonly BarisPacking[], dibuang: number) {
  const hasil = packingDomain(baris, dibuang);
  return { terpakai: angka(hasil.terpakai), gagal: angka(hasil.gagal) };
}
export function sisaBelumDikemas(hasil: number, packing: readonly number[]) {
  return angka(sisaDomain(hasil, packing));
}
export function hitungWaste(standarBatch: number, batch: number, hasil: number, gagal: number, toleransi: number) {
  const waste = wasteDomain(standarBatch, batch, hasil, gagal, toleransi);
  return { standar: angka(waste.standar), kurang: angka(waste.kurang), total: angka(waste.total),
    persen: waste.persen === null ? 0 : angka(waste.persen), diAtas: waste.diAtas };
}
export function susut(sebelum: number, sesudah: number) {
  const hasil = susutDomain(sebelum, sesudah);
  return hasil === null ? undefined : angka(hasil);
}
export function modalAktual(bahan: number, biayaTambahan: number, hasil: number, per: number) {
  const { perDasar } = modalAktualLog([{ takaran: 1, modal: bahan }], 1, biayaTambahan, hasil);
  return perDasar === null ? undefined : angka(skalaModalLog(perDasar, per));
}
