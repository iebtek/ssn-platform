import { blend } from "#domain/cost";
import { Fraction, milli, nonNegative, type Decimal } from "#domain/decimal";

const nol = Fraction.from(0);
const seratus = Fraction.from(100);
const dasar = (nilai: Decimal) => new Fraction(milli(nonNegative(nilai)), 1000n);
const kurangDariNol = (v: Fraction) => v.numerator < 0n;
const positif = (v: Fraction) => v.numerator > 0n;
const lebih = (a: Fraction, b: Fraction) => positif(a.minus(b));
const total = (nilai: readonly Fraction[]) => nilai.reduce((a, b) => a.plus(b), nol);
const bulat = (nilai: Decimal) => {
  const angka = Fraction.from(nilai);
  return angka.denominator === 1n && angka.numerator >= 0n;
};
const akar = (nilai: Decimal | Fraction) => nilai instanceof Fraction ? nilai : Fraction.from(nilai);

export type BahanLog = { barang: string; takaran: Decimal; modal: Decimal; sebelum?: Decimal; sesudah?: Decimal; menyusut?: boolean };
export type BahanPackingLog = { barang: string; takaran: Decimal; modal: Decimal };
export type BarisPackingLog = { isi: Decimal; jumlah: Decimal; gagal: Decimal };
export type PackingLog = {
  id: string; tanggal: string; dibuang: Decimal; diisiTerbuang?: boolean; catatan: string; jumlahFoto: number;
  modalBelumDikemas?: Decimal;
  baris: readonly (BarisPackingLog & { barang: string; bahan: readonly BahanPackingLog[] })[];
};
export type ResepLog = {
  versi: string | number; barang: string; jenis: "Produk" | "Sub Produk"; standar: Decimal;
  biayaTambahan: Decimal; toleransi: Decimal; bahan: readonly BahanLog[];
};
export type MasakLog = { tanggal: string; batch: Decimal; hasil: Decimal; catatan: string; sampingan?: readonly { barang: string; jumlah: Decimal }[] };
export type StokAwalLog = Readonly<Record<string, { saldo: Decimal; modal: Decimal | null }>>;
export type KolomMutasiLog = "Hasil Produksi" | "Pakai Produksi" | "Terbuang";
export type MutasiLog = {
  log: string; tahap: string; barang: string; tanggal: string; kolom: KolomMutasiLog;
  masuk: Fraction; keluar: Fraction; nilaiModal: Fraction; jenis: "Log" | "Koreksi" | "Void";
};
export type StokTerbuangLog = { log: string; tahap: string; tanggal: string; alasan: "Gagal QC"; status: "Final" | "Void"; baris: readonly MutasiLog[] };

export function kebutuhanMasakLog(takaran: Decimal, batch: Decimal, sebelum?: Decimal) {
  if (sebelum !== undefined) return dasar(sebelum);
  return new Fraction(milli(dasar(takaran).times(nonNegative(batch))), 1000n);
}

export function hitungPacking(baris: readonly BarisPackingLog[], dibuang: Decimal) {
  const buang = dasar(dibuang);
  return {
    terpakai: buang.plus(total(baris.map((r) => dasar(r.isi).times(nonNegative(r.jumlah))))),
    gagal: buang.plus(total(baris.map((r) => dasar(r.isi).times(nonNegative(r.gagal))))),
  };
}

type UkuranPackingLog = { terpakai: Decimal | Fraction; gagal: Decimal | Fraction };

export function totalGagalPacking(ukuran: readonly UkuranPackingLog[]) {
  return total(ukuran.map((r) => akar(r.gagal)));
}

export function sisaBelumDikemas(hasil: Decimal, packing: readonly (Decimal | Fraction)[]) {
  return dasar(hasil).minus(total(packing.map(akar)));
}

export function hitungWaste(standarBatch: Decimal, batch: Decimal, hasil: Decimal, gagal: Decimal | Fraction, toleransi: Decimal) {
  const standar = dasar(standarBatch).times(nonNegative(batch));
  const selisih = standar.minus(dasar(hasil));
  const kurang = positif(selisih) ? selisih : nol;
  const waste = kurang.plus(akar(gagal));
  const persen = positif(standar) ? waste.times(seratus).over(standar) : null;
  return { standar, kurang, lebih: kurangDariNol(selisih) ? nol.minus(selisih) : nol, total: waste, persen, diAtas: persen !== null && lebih(persen, nonNegative(toleransi)) };
}

export function susut(sebelum: Decimal, sesudah: Decimal, menyusut = true) {
  const awal = dasar(sebelum);
  return menyusut && positif(awal) ? awal.minus(dasar(sesudah)).times(seratus).over(awal) : null;
}

export function modalAktualLog(bahan: readonly Pick<BahanLog, "takaran" | "sebelum" | "modal">[], batch: Decimal, biayaTambahan: Decimal, hasil: Decimal) {
  const modalBahan = total(bahan.map((b) => kebutuhanMasakLog(b.takaran, batch, b.sebelum).times(nonNegative(b.modal))));
  const tambahan = modalBahan.times(nonNegative(biayaTambahan)).over(seratus);
  const biaya = modalBahan.plus(tambahan);
  const jumlah = dasar(hasil);
  return { modalBahan, tambahan, total: biaya, perDasar: positif(jumlah) ? biaya.over(jumlah) : null };
}

export function skalaModalLog(modal: Decimal | Fraction, skala: Decimal) {
  return akar(modal).times(nonNegative(skala));
}

export function modalKemasanLog(isi: Decimal, modalBelumDikemas: Decimal | Fraction, bahan: readonly BahanPackingLog[]) {
  return dasar(isi).times(akar(modalBelumDikemas)).plus(total(bahan.map((b) => dasar(b.takaran).times(nonNegative(b.modal)))));
}

export function statusQCLog(ukuran: readonly UkuranPackingLog[]) {
  if (!ukuran.length) return "—";
  const gagal = totalGagalPacking(ukuran);
  return !positif(gagal) ? "Lolos" : lebih(total(ukuran.map((r) => akar(r.terpakai))), gagal) ? "Lolos sebagian" : "Tidak lolos";
}

export function statusTahapLog(jumlahPacking: number, selesai = false, voided = false) {
  return voided ? "Void" : selesai ? "Selesai" : jumlahPacking > 0 ? "Dipacking" : "Dimasak";
}

// Label layar saja (P143): status tersimpan tetap "Dimasak"/"Dipacking" dan dipakai logika.
export function tahapTampilanLog(status: "Belum dicatat" | "Dimasak" | "Dipacking" | "Selesai" | "Void",
  bisaDikemas: boolean, isian?: "masak" | "packing") {
  if (isian === "masak") return "Dimasak";
  if (status === "Void" || status === "Selesai" || status === "Belum dicatat") return status;
  return isian === "packing" || status === "Dimasak" && bisaDikemas ? "Dipacking" : "Periksa";
}

export function validasiMasakLog(resep: ResepLog, masak: MasakLog) {
  if (!masak.tanggal || !bulat(masak.batch) || !positif(Fraction.from(masak.batch)))
    return "Pilih tanggal dan isi batch minimal 1.";
  if (resep.bahan.some((b) => b.menyusut && b.sesudah !== undefined &&
    lebih(dasar(b.sesudah), kebutuhanMasakLog(b.takaran, masak.batch, b.sebelum))))
    return "Berat setelah diproses tidak boleh melebihi berat sebelum diproses.";
  if (hitungWaste(resep.standar, masak.batch, masak.hasil, 0, resep.toleransi).diAtas && !masak.catatan.trim())
    return "Isi Catatan bila waste di atas toleransi.";
  return null;
}

export function validasiPackingLog(jenis: ResepLog["jenis"], tanggalMasak: string, packing: PackingLog, sisaSetelah: Fraction | Decimal, diAtas: boolean) {
  if (jenis === "Sub Produk") return "Sub Produk tidak punya kemasan jual.";
  if (!packing.tanggal || packing.tanggal < tanggalMasak) return "Tanggal packing tidak boleh sebelum tanggal masak.";
  if (packing.baris.some((r) => !bulat(r.jumlah) || !bulat(r.gagal) || lebih(Fraction.from(r.gagal), Fraction.from(r.jumlah))))
    return "Jumlah packing harus bulat. Tidak lolos QC tidak boleh melebihi jumlah dipacking.";
  const ukuran = hitungPacking(packing.baris, packing.dibuang);
  if (!positif(ukuran.terpakai)) return "Isi jumlah dipacking atau jumlah terbuang karena gagal QC.";
  if (kurangDariNol(akar(sisaSetelah))) return "Melebihi sisa belum dikemas Log ini.";
  const gagal = packing.diisiTerbuang || positif(ukuran.gagal);
  if ((gagal || diAtas) && !packing.catatan.trim())
    return "Isi Catatan QC bila ada yang terbuang karena gagal QC, kemasan tidak lolos QC, atau waste di atas toleransi.";
  if (!Number.isInteger(packing.jumlahFoto) || packing.jumlahFoto < 0 || packing.jumlahFoto > 3) return "Maksimal 3 foto QC.";
  if (gagal && !packing.jumlahFoto) return "Tambahkan minimal 1 Foto QC bila ada yang terbuang karena gagal QC atau kemasan tidak lolos QC.";
  return null;
}

export function validasiSelesaiLog(jenis: ResepLog["jenis"], masakTersimpan: boolean, jumlahPacking: number, diAtas: boolean, catatan: string, hasilLayak?: number) {
  if (!masakTersimpan) return "Simpan hasil masak sebelum menyelesaikan Log.";
  if (jenis === "Produk" && !jumlahPacking && hasilLayak !== 0) return "Simpan packing sebelum menyelesaikan Log.";
  if (jenis === "Sub Produk" && jumlahPacking) return "Sub Produk tidak punya kemasan jual.";
  return diAtas && !catatan.trim() ? "Isi Catatan bila waste di atas toleransi." : null;
}

export function saldoMutasiLog(mutasi: readonly MutasiLog[], stokAwal: StokAwalLog) {
  const saldo = new Map<string, { saldo: Fraction; modal: Fraction | null }>();
  const peringatan: { barang: string; tanggal: string; sebelum: Fraction; sesudah: Fraction }[] = [];
  for (const r of mutasi) {
    const awal = stokAwal[r.barang];
    const lama = saldo.get(r.barang) ?? { saldo: Fraction.from(awal?.saldo ?? 0), modal: awal?.modal == null ? null : nonNegative(awal.modal) };
    const sesudah = lama.saldo.plus(r.masuk).minus(r.keluar);
    let modal = lama.modal;
    if (positif(r.masuk)) modal = blend(lama.saldo, modal, r.masuk, r.nilaiModal.over(r.masuk));
    if (positif(r.keluar) && kurangDariNol(sesudah)) peringatan.push({ barang: r.barang, tanggal: r.tanggal, sebelum: lama.saldo, sesudah });
    saldo.set(r.barang, { saldo: sesudah, modal });
  }
  return { saldo: Object.fromEntries(saldo), peringatan };
}

export type InputLog = {
  id: string; resep: ResepLog; masak: MasakLog; packing: readonly PackingLog[];
  stok: StokAwalLog; selesai?: boolean; catatanSelesai?: string; mulaiStok?: string;
};

export function hitungMutasiLog(input: InputLog) {
  const { id, resep, masak, packing, stok, mulaiStok } = input;
  const modal = modalAktualLog(resep.bahan, masak.batch, resep.biayaTambahan, masak.hasil);
  const mutasi: MutasiLog[] = [];
  const terbuang: StokTerbuangLog[] = [];
  const ukuran = packing.map((p) => hitungPacking(p.baris, p.dibuang));
  const sisa = sisaBelumDikemas(masak.hasil, ukuran.map((p) => p.terpakai));
  if (resep.jenis === "Sub Produk" && packing.length) throw new RangeError("Sub Produk tidak punya kemasan jual.");
  if (kurangDariNol(sisa)) throw new RangeError("Melebihi sisa belum dikemas Log ini.");

  function tambah(tahap: string, tanggal: string, barang: string, kolom: KolomMutasiLog, jumlah: Fraction, harga: Fraction) {
    if (!positif(jumlah) || mulaiStok && tanggal < mulaiStok) return;
    milli(jumlah);
    mutasi.push({ log: id, tahap, tanggal, barang, kolom, masuk: kolom === "Hasil Produksi" ? jumlah : nol,
      keluar: kolom === "Hasil Produksi" ? nol : jumlah, nilaiModal: jumlah.times(harga), jenis: "Log" });
  }

  for (const b of resep.bahan)
    tambah("masak", masak.tanggal, b.barang, "Pakai Produksi", kebutuhanMasakLog(b.takaran, masak.batch, b.sebelum), nonNegative(b.modal));
  tambah("masak", masak.tanggal, resep.barang, "Hasil Produksi", dasar(masak.hasil), modal.perDasar ?? nol);
  for (const s of masak.sampingan ?? []) tambah("masak", masak.tanggal, s.barang, "Hasil Produksi", dasar(s.jumlah), nol);
  const awal = stok[resep.barang];
  const hasil = dasar(masak.hasil);
  const modalAwal = awal?.modal == null ? null : nonNegative(awal.modal);
  const modalStok = positif(hasil) && (!mulaiStok || masak.tanggal >= mulaiStok)
    ? blend(Fraction.from(awal?.saldo ?? 0), modalAwal, hasil, modal.perDasar ?? nol)
    : modalAwal ?? nol;

  for (const p of packing) {
    const tahap = "packing:" + p.id;
    const modalSaatPacking = p.modalBelumDikemas === undefined ? modalStok : nonNegative(p.modalBelumDikemas);
    tambah(tahap, p.tanggal, resep.barang, "Terbuang", dasar(p.dibuang), modalSaatPacking);
    for (const r of p.baris) {
      const isi = dasar(r.isi);
      const jumlah = dasar(r.jumlah);
      const gagal = dasar(r.gagal);
      if (lebih(gagal, jumlah)) throw new RangeError("Tidak lolos QC tidak boleh melebihi jumlah dipacking.");
      const harga = modalKemasanLog(r.isi, modalSaatPacking, r.bahan);
      tambah(tahap, p.tanggal, resep.barang, "Pakai Produksi", isi.times(jumlah), modalSaatPacking);
      tambah(tahap, p.tanggal, r.barang, "Hasil Produksi", jumlah, harga);
      for (const b of r.bahan) tambah(tahap, p.tanggal, b.barang, "Pakai Produksi", dasar(b.takaran).times(jumlah), nonNegative(b.modal));
      tambah(tahap, p.tanggal, r.barang, "Terbuang", gagal, harga);
    }
    const baris = mutasi.filter((r) => r.tahap === tahap && r.kolom === "Terbuang");
    if (baris.length) terbuang.push({ log: id, tahap, tanggal: p.tanggal, alasan: "Gagal QC", status: "Final", baris });
  }

  const waste = hitungWaste(resep.standar, masak.batch, masak.hasil, totalGagalPacking(ukuran), resep.toleransi);
  return { mutasi, terbuang, modal, sisa, waste, qc: statusQCLog(ukuran),
    status: statusTahapLog(packing.length, input.selesai),
    galatMasak: validasiMasakLog(resep, masak),
    galatPacking: packing.map((p) => validasiPackingLog(resep.jenis, masak.tanggal, p, sisa, waste.diAtas)),
    galatSelesai: validasiSelesaiLog(resep.jenis, !!masak.tanggal, packing.length, waste.diAtas,
      [masak.catatan, input.catatanSelesai, ...packing.map((p) => p.catatan)].filter(Boolean).join(" ")),
    ...saldoMutasiLog(mutasi, stok),
  };
}

type HasilMutasiLog = Pick<ReturnType<typeof hitungMutasiLog>, "mutasi" | "terbuang">;
const balik = (r: MutasiLog, jenis: "Koreksi" | "Void"): MutasiLog =>
  ({ ...r, masuk: r.keluar, keluar: r.masuk, jenis });

export function voidMutasiLog(hasil: HasilMutasiLog) {
  return { mutasi: [...hasil.mutasi].reverse().map((r) => balik(r, "Void")),
    terbuang: hasil.terbuang.map((r): StokTerbuangLog => ({ ...r, status: "Void" })) };
}

export function koreksiMutasiLog(lama: HasilMutasiLog, baru: HasilMutasiLog) {
  const kelompok = new Map<string, MutasiLog>();
  const kunci = (r: MutasiLog) => JSON.stringify([r.log, r.tahap, r.tanggal, r.barang, r.kolom]);
  const isi = (r: MutasiLog, tanda: Fraction) => {
    const id = kunci(r);
    const asal = kelompok.get(id);
    kelompok.set(id, { ...r, jenis: "Koreksi", masuk: (asal?.masuk ?? nol).plus(r.masuk.times(tanda)),
      keluar: (asal?.keluar ?? nol).plus(r.keluar.times(tanda)), nilaiModal: (asal?.nilaiModal ?? nol).plus(r.nilaiModal.times(tanda)) });
  };
  for (const r of [...lama.mutasi].reverse()) isi(r, Fraction.from(-1));
  for (const r of baru.mutasi) isi(r, Fraction.from(1));
  const mutasi = [...kelompok.values()].flatMap((r): MutasiLog[] => {
    if (!r.masuk.numerator && !r.keluar.numerator && !r.nilaiModal.numerator) return [];
    if (kurangDariNol(r.masuk) || kurangDariNol(r.keluar))
      return [{ ...r, masuk: nol.minus(r.keluar), keluar: nol.minus(r.masuk), nilaiModal: nol.minus(r.nilaiModal) }];
    return [r];
  });
  const cocok = (a: StokTerbuangLog, b: StokTerbuangLog) => a.log === b.log && a.tahap === b.tahap && a.tanggal === b.tanggal &&
    JSON.stringify(a.baris.map((r) => [r.barang, r.keluar.numerator.toString(), r.keluar.denominator.toString(),
      r.nilaiModal.numerator.toString(), r.nilaiModal.denominator.toString()])) ===
    JSON.stringify(b.baris.map((r) => [r.barang, r.keluar.numerator.toString(), r.keluar.denominator.toString(),
      r.nilaiModal.numerator.toString(), r.nilaiModal.denominator.toString()]));
  return { mutasi, terbuang: [
    ...lama.terbuang.filter((a) => !baru.terbuang.some((b) => cocok(a, b))).map((r): StokTerbuangLog => ({ ...r, status: "Void" })),
    ...baru.terbuang.filter((b) => !lama.terbuang.some((a) => cocok(a, b))),
  ] };
}
