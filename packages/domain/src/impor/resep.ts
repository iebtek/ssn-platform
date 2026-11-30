import { Fraction, milli, nonNegative } from "#domain/decimal";

type Sel = string | number | null | undefined;
type Baris = readonly Sel[];
type Master = { nama: string; sku?: string | null; satuanDasar: string; produkInduk?: string | null };
type Padanan = { jenis: "bahan" | "produk"; dari: string; ke: string };
export type MasukanResepImpor = {
  baris: readonly Baris[];
  bahan: readonly Master[];
  produk: readonly Master[];
  padanan?: readonly Padanan[];
};
type SumberResep = {
  jenis: "bahan" | "produk" | "hasil_sampingan"; nama: string; sku: string | null;
  takaran: string | null; satuanDasar: string | null; barisExcel: number;
};
type Masalah = { kode: string; produk: string; sumber?: string; barisExcel: number; selisih?: string };
type Grup = { nama: string; baris: { nomor: number; sel: Baris }[]; arsip: boolean };
type KomposisiPacking = { nama: string; sku: string | null; satuanDasar: string | null; takaran: string | null };
type UsulanPacking = {
  id: string; nama: string; namaAlternatif: string[]; satuanKemasan: string | null;
  komposisi: KomposisiPacking[]; perluTinjau: boolean;
};
type UsulanKemasan = {
  nama: string; isi: string | null; acuanPackingId: string | null; barisExcel: number; perluTinjau: boolean;
};
type Draf = {
  nama: string; sku: string | null; nomor: 1; status: "Draf"; jenis: "Produk" | "Sub Produk";
  satuanDasar: string | null; hasilStandar: string | null; hasilRealAwal: string | null;
  biayaTambahanPersen: string | null; toleransiWastePersen: "5"; baris: SumberResep[];
  kemasanJual: UsulanKemasan[]; perluTinjau: boolean;
};

const kolom = { kategori: 0, produk: 2, bahan: 3, takaran: 4, satuanBahan: 5, tambahan: 9,
  hasil: 12, satuanHasil: 13, kemasan: 21, labelReal: 27, real: 28, satuanReal: 29 } as const;
const teks = (nilai: Sel) => String(nilai ?? "").trim().replace(/\s+/g, " ");
const kunci = (nama: string) => teks(nama).toLowerCase();
const tanpaAwalan = (nama: string) => kunci(nama).replace(/^ck\s*-\s*/, "");
const slug = (nama: string) => tanpaAwalan(nama).replace(/[^a-z0-9]/g, "");
const creamyKerry = (nama: string) => kunci(nama) === "bumbu kuah creamy kerry";
const produkCK = (nama: string) => /^ck\s*-/i.test(nama) || creamyKerry(nama);
// Keputusan K2 mencakup baris Creamy Kerry yang masih berada di dalam kelompok arsip workbook.
const produkArsip = ({ nama, arsip }: Grup) => arsip && !creamyKerry(nama);
const usang = new Set(["makaronipedas", "basreng", "dimsummbg"]);
const dagang = new Set([
  "miekeritinglombokmerah", "mietelur3ayam", "bubukmachazenlatte22g", "bubukthaiteazenlatte22g",
  "aluminiumfoiltraysuper", "aluminiumfoiltrayekonomis", "msgsasa", "squashmelon", "squashcocopandan",
  "squashorange", "siruplemonmarjan", "tehtarikbonteh25g", "cupsablon22oz", "cupsablon16oz",
]);
const adonan = "adonanwonton";
const terkoreksi = "24000";
const kulitSisa = "kulitsisaproduksiminyakbawang";
const kelompokArsip = /^(?:resep lama|old|riset)$/;
const rujukanResep = /^li(?:h)?at resep\s+(.+?)\s+di\s*atas[.!]?(?:\s*\(.*\))?$/i;
// Padanan eksplisit dari daftar resep turunan yang dikonfirmasi pada 15 Nov.
const padananResep = new Map([["chili oil", "chili oil dimsum"]]);
const ukuranVarian = /\s+(\d+(?:[.,]\d+)?\s*(?:ml|g|pcs))$/i;
const satuanHitungKemasan = new Set(["pcs", "pack", "botol", "pouch", "plastik", "sachet", "dus", "renceng"]);

function satuan(nilai: Sel) {
  const nama = kunci(teks(nilai));
  if (["g", "gr", "gram"].includes(nama)) return "g";
  if (["pc", "pcs"].includes(nama)) return "pcs";
  if (["l", "lt", "liter"].includes(nama)) return "l";
  if (["rcn", "rnc", "renceng"].includes(nama)) return "renceng";
  return nama;
}

function angka(nilai: Sel) {
  if (!teks(nilai)) return null;
  try { return nonNegative(teks(nilai).replace(",", ".")); } catch { return null; }
}

function jumlahPecahan(nilai: Sel, asal: string, dasar: string) {
  const n = angka(nilai);
  if (!n || !asal || !dasar) return null;
  let hasil = n;
  if (asal !== dasar) {
    if ((asal === "kg" && dasar === "g") || (asal === "l" && dasar === "ml")) hasil = n.times(Fraction.from(1000));
    else if ((asal === "g" && dasar === "kg") || (asal === "ml" && dasar === "l")) hasil = n.over(Fraction.from(1000));
    else return null;
  }
  return hasil;
}

function teksJumlah(hasil: Fraction | null) {
  if (!hasil) return null;
  try { milli(hasil); } catch { return null; }
  return hasil.decimal(3);
}

function jumlah(nilai: Sel, asal: string, dasar: string) {
  return teksJumlah(jumlahPecahan(nilai, asal, dasar));
}

function cocok(master: readonly Master[], nama: string, padanan?: Padanan, produk = false) {
  const dicari = padanan?.ke ?? nama;
  const persis = master.filter((baris) => kunci(baris.nama) === kunci(dicari));
  const hasil = persis.length || !produk ? persis : master.filter((baris) => tanpaAwalan(baris.nama) === tanpaAwalan(dicari));
  return hasil.length === 1 ? hasil[0] : undefined;
}

function bacaGrup(baris: readonly Baris[]) {
  const grup = new Map<string, Grup>();
  let arsip = false;
  let sekarang: Grup | undefined;
  for (const [offset, sel] of baris.slice(2).entries()) {
    const nama = teks(sel[kolom.produk]);
    if (teks(sel[kolom.kategori])) arsip = kelompokArsip.test(kunci(teks(sel[kolom.kategori])));
    if (nama) {
      if (kelompokArsip.test(kunci(nama))) arsip = true;
      sekarang = grup.get(kunci(nama)) ?? { nama, baris: [], arsip: arsip || /\b(?:old|riset)\b/i.test(nama) };
      grup.set(kunci(nama), sekarang);
    } else if (!sel.some(teks)) {
      sekarang = undefined;
    }
    sekarang?.baris.push({ nomor: offset + 3, sel });
  }
  return [...grup.values()];
}

function hasilReal(grup: Grup, unit: string, dasar: string) {
  const label = unit === "pcs" ? "hasil total" : ["g", "kg", "ml", "l"].includes(unit) ? "total produksi" : "";
  if (!label) return null;
  for (const { sel } of grup.baris) {
    if (kunci(teks(sel[kolom.labelReal])).replace(/\s*:\s*$/, "") !== label) continue;
    const unitReal = satuan(sel[kolom.satuanReal]);
    // Catatan gram juga dipakai oleh Excel untuk hasil cair. Keputusan impor memakai satuan M.
    const satuanSama = !unitReal || unitReal === unit || (unit === "ml" && unitReal === "g");
    if (satuanSama) {
      const nilai = jumlah(sel[kolom.real], unit, dasar);
      if (nilai !== null) return nilai;
    }
  }
  return null;
}

function masalahGraf(id: string, graf: Map<string, string[]>, jalur: string[] = []): string | null {
  if (jalur.includes(id)) return "Resep berputar. Periksa pilihan sumber.";
  if (jalur.length === 3) return "Resep maksimal 3 tingkat.";
  for (const sumber of graf.get(id) ?? []) {
    const masalah = masalahGraf(sumber, graf, [...jalur, id]);
    if (masalah) return masalah;
  }
  return null;
}

export function bacaResepImpor(masukan: MasukanResepImpor) {
  const { baris, bahan, produk, padanan = [] } = masukan;
  const judul = baris[1] ?? [];
  const wajib = [[2, "Nama Produk"], [3, "Nama Bahan"], [4, "Takaran"], [5, "Satuan"],
    [9, "% Add Cost"], [12, "Hasil Produksi"], [13, "Satuan"]] as const;
  if (!wajib.every(([posisi, nama]) => kunci(teks(judul[posisi])) === kunci(nama))) {
    throw new Error("Judul kolom HPP Database tidak sesuai.");
  }

  const produkTerbaca = bacaGrup(baris);
  const dilewati: Masalah[] = [], masalah: Masalah[] = [], koreksi: Masalah[] = [], peringatan: Masalah[] = [];
  const pertanyaan: Masalah[] = [], hasilSampingan: Masalah[] = [], subResep: Masalah[] = [], cocokBahan: Masalah[] = [];
  const bahanUnik = new Set<string>();
  const ck = produkTerbaca.filter(({ nama }) => produkCK(nama));
  const setelahArsip = ck.filter((grup) => !produkArsip(grup));
  const setelahUsang = setelahArsip.filter(({ nama }) => !usang.has(slug(nama)));
  const bahanSebelumDagang = setelahUsang.flatMap((grup) => grup.baris.map(({ sel }) => String(sel[kolom.bahan] ?? "")).filter(teks));
  const namaProdukDikenal = new Set([...produkTerbaca, ...produk].map(({ nama }) => tanpaAwalan(nama)));
  const calonSemua = produkTerbaca.filter((grup) => {
    const { nama, baris: [awal] } = grup;
    const id = slug(nama);
    const bagian = String(awal.sel[kolom.produk] ?? "").split(/\s+(?:dan|&|\+|\/)\s+|[\r\n;]+/i).map(tanpaAwalan);
    const gabungan = (nama.match(/\bck\s*-/gi)?.length ?? 0) > 1 ||
      (!produk.some((p) => kunci(p.nama) === kunci(nama)) && bagian.length > 1 && bagian.every((p) => namaProdukDikenal.has(p)));
    const kode = produkArsip(grup) ? "old-riset" : usang.has(id) ? "produk-usang" : dagang.has(id) ? "dagang-prd-164"
      : gabungan ? "dua-produk-satu-baris" : !produkCK(nama) ? "produk-tanpa-awalan-perlu-keputusan" : null;
    if (!kode) return true;
    dilewati.push({ kode, produk: nama, barisExcel: awal.nomor });
    if (kode === "dua-produk-satu-baris" || kode === "produk-tanpa-awalan-perlu-keputusan") {
      pertanyaan.push({ kode, produk: nama, barisExcel: awal.nomor });
    }
    return false;
  });
  const graf = new Map<string, string[]>();
  const sumberProduk = new Set<string>();
  const namaExcel = new Map<string, string>();
  const kunciGanda = new Set<string>();
  const namaMaster = new Map<string, string>();
  function padananProduk(nama: string) {
    return padanan.find((p) => p.jenis === "produk" && tanpaAwalan(p.dari) === tanpaAwalan(nama));
  }
  const varian = new Map<Grup, { induk: string; ukuran?: string }>();
  for (const grup of calonSemua) {
    const { nama } = grup;
    const indukMaster = cocok(produk, nama, padananProduk(nama), true)?.produkInduk;
    const ukuran = ukuranVarian.exec(nama);
    const indukDariNama = ukuran && nama.slice(0, ukuran.index);
    const punyaPetunjuk = indukDariNama && (namaProdukDikenal.has(tanpaAwalan(indukDariNama)) ||
      grup.baris.some(({ sel }) => rujukanResep.test(teks(sel[kolom.bahan])) || teks(sel[kolom.kemasan])));
    if (indukMaster || punyaPetunjuk) varian.set(grup, { induk: indukMaster || indukDariNama || "", ukuran: ukuran?.[1] });
  }
  const calon = calonSemua.filter((grup) => !varian.has(grup));
  for (const { nama } of calon) {
    const id = tanpaAwalan(nama);
    if (namaExcel.has(id)) kunciGanda.add(id);
    namaExcel.set(id, nama);
    const master = cocok(produk, nama, padananProduk(nama), true);
    const tujuan = kunci(master?.nama ?? nama);
    const asal = namaMaster.get(tujuan);
    if (asal) {
      kunciGanda.add(asal);
      kunciGanda.add(id);
    }
    namaMaster.set(tujuan, id);
  }
  function sumberUntuk(nama: string, rujukan: boolean) {
    const alias = padananProduk(nama);
    const id = tanpaAwalan(alias?.ke ?? nama);
    const kunci = rujukan && !alias && !namaExcel.has(id) ? padananResep.get(id) ?? id : id;
    return kunciGanda.has(kunci) ? undefined : namaExcel.get(kunci);
  }

  const draf = calon.map((grup): Draf => {
    const { nama, baris: [awal] } = grup;
    const id = tanpaAwalan(nama);
    const catat = (daftar: Masalah[], kode: string, barisExcel = awal.nomor, sumber?: string) =>
      daftar.push({ kode, produk: nama, barisExcel, ...(sumber ? { sumber } : {}) });
    const alias = padananProduk(nama);
    const master = cocok(produk, nama, alias, true);
    if (!master) catat(masalah, "produk-master-tidak-cocok");
    const khusus = slug(nama) === adonan;
    const kepala = grup.baris.find(({ sel }) => teks(sel[kolom.hasil]) || teks(sel[kolom.satuanHasil])) ?? awal;
    const unit = satuan(kepala.sel[kolom.satuanHasil]) || (khusus ? "g" : "");
    const dasar = satuan(master?.satuanDasar) || unit;
    const selHasil = khusus ? awal.sel[kolom.hasil] : kepala.sel[kolom.hasil];
    let standar = jumlah(selHasil, unit, dasar);
    if (khusus && !teks(selHasil)) {
      standar = jumlah(terkoreksi, "g", dasar);
      catat(koreksi, "hasil-standar-adonan-wonton-prd-48");
    } else if (khusus && standar !== jumlah(terkoreksi, "g", dasar)) {
      const acuan = jumlah(terkoreksi, "g", dasar);
      peringatan.push({ kode: "hasil-excel-adonan-wonton-berbeda-dari-koreksi", produk: nama, barisExcel: awal.nomor,
        ...(standar && acuan ? { selisih: Fraction.from(standar).minus(Fraction.from(acuan)).decimal(3) } : {}) });
    }
    const real = hasilReal(grup, unit, dasar) ?? (khusus ? jumlah("24375", "g", dasar) : null);
    if (!dasar || standar === null || Fraction.from(standar).numerator === 0n) catat(masalah, "hasil-standar-atau-satuan-perlu-dilengkapi");
    if (standar !== null && real !== null && Fraction.from(standar).minus(Fraction.from(real)).numerator > 0n) {
      catat(peringatan, "hasil-standar-melebihi-hasil-real-awal");
    }
    const biayaExcel = teks(awal.sel[kolom.tambahan]);
    const persenTeks = biayaExcel.endsWith("%");
    const tambah = angka(persenTeks ? biayaExcel.slice(0, -1) : biayaExcel);
    if (biayaExcel && !tambah) catat(masalah, "biaya-tambahan-tidak-valid");
    if (!biayaExcel) catat(masalah, "biaya-tambahan-kosong");
    const anak: string[] = [];
    const resep = grup.baris.flatMap(({ nomor, sel }): SumberResep[] => {
      const sumber = teks(sel[kolom.bahan]);
      if (!sumber) return [];
      bahanUnik.add(kunci(sumber));
      const target = rujukanResep.exec(sumber);
      if (slug(sumber) === kulitSisa) {
        catat(hasilSampingan, "usulan-hasil-sampingan-minyak-bawang", nomor, sumber);
        return [{ jenis: "hasil_sampingan", nama: sumber, sku: null, takaran: null, satuanDasar: null, barisExcel: nomor }];
      }
      const padan = padanan.find((p) => p.jenis === "bahan" && kunci(p.dari) === kunci(sumber));
      const item = target ? undefined : cocok(bahan, sumber, padan);
      const terkait = item ? undefined : sumberUntuk(target?.[1] ?? sumber, !!target);
      if (terkait) {
        const masterSumber = cocok(produk, terkait, padananProduk(terkait), true);
        const grupSumber = calon.find((g) => g.nama === terkait)!;
        const unitSumber = satuan(masterSumber?.satuanDasar) || satuan(grupSumber.baris.find(({ sel }) => teks(sel[kolom.satuanHasil]))?.sel[kolom.satuanHasil])
          || (slug(terkait) === adonan ? "g" : "");
        const takaran = jumlah(sel[kolom.takaran], satuan(sel[kolom.satuanBahan]), unitSumber);
        if (takaran === null) catat(masalah, "takaran-sub-resep-perlu-dilengkapi", nomor, terkait);
        anak.push(tanpaAwalan(terkait));
        sumberProduk.add(tanpaAwalan(terkait));
        catat(subResep, "sub-resep-tertaut", nomor, terkait);
        return [{ jenis: "produk", nama: masterSumber?.nama ?? terkait, sku: masterSumber?.sku ?? null,
          takaran, satuanDasar: unitSumber || null, barisExcel: nomor }];
      }
      if (target) { catat(masalah, "sub-resep-tidak-cocok", nomor, target[1]); return []; }
      if (!item) { catat(masalah, "bahan-tidak-cocok", nomor, sumber); return []; }
      const unitBahan = satuan(item.satuanDasar);
      const takaran = jumlah(sel[kolom.takaran], satuan(sel[kolom.satuanBahan]), unitBahan);
      if (takaran === null) catat(masalah, "takaran-atau-satuan-bahan-perlu-tinjau", nomor, sumber);
      catat(cocokBahan, padan ? "padanan" : !item.sku ? "tanpa-sku" : item.nama !== sumber ? "huruf-atau-spasi" : "persis", nomor, sumber);
      return [{ jenis: "bahan", nama: item.nama, sku: item.sku ?? null, takaran, satuanDasar: unitBahan || null, barisExcel: nomor }];
    });
    if (!resep.length) catat(masalah, "resep-kosong");
    // RPC impor hanya menerima produk yang sudah ada. Pertahankan rujukan awal untuk diperbaiki sebelum aktivasi.
    if (slug(nama) === "dimsumgorengkeju")
      catat(masalah, "sub-resep-tanpa-daun-pre-perlu-dibuat", awal.nomor, "Adonan Wonton tanpa daun Pre");
    graf.set(id, anak);
    return { nama: master?.nama ?? nama, sku: master?.sku ?? null, nomor: 1, status: "Draf", jenis: "Produk",
      satuanDasar: dasar || null, hasilStandar: standar, hasilRealAwal: real,
      biayaTambahanPersen: (persenTeks ? tambah : tambah?.times(Fraction.from(100)))?.decimal() ?? null,
      toleransiWastePersen: "5", baris: resep, kemasanJual: [], perluTinjau: false };
  });

  const ditolak: Masalah[] = [];
  const siap = draf.filter((item, i) => {
    const { nama, baris: [awal] } = calon[i];
    const id = tanpaAwalan(nama);
    const kode = kunciGanda.has(id) ? "Nama produk ambigu." : masalahGraf(id, graf);
    if (kode) { ditolak.push({ kode, produk: nama, barisExcel: awal.nomor }); return false; }
    if (sumberProduk.has(id)) item.jenis = "Sub Produk";
    return true;
  });

  const indukSiap = new Map<string, Draf>();
  for (const [i, grup] of calon.entries()) {
    if (siap.includes(draf[i])) indukSiap.set(grup.nama, draf[i]);
  }
  const usulanAcuanPacking: UsulanPacking[] = [];
  const packingSama = new Map<string, UsulanPacking>();
  let varianTanpaInduk = 0;
  for (const [grup, petunjuk] of varian) {
    const { nama, baris: [awal] } = grup;
    const catat = (kode: string, sumber?: string, barisExcel = awal.nomor) =>
      masalah.push({ kode, produk: nama, barisExcel, ...(sumber ? { sumber } : {}) });
    const bernama = grup.baris.filter(({ sel }) => teks(sel[kolom.bahan]));
    for (const { sel } of bernama) bahanUnik.add(kunci(teks(sel[kolom.bahan])));
    const calonInduk = sumberUntuk(petunjuk.induk, false);
    const rujukan = bernama.map(({ sel }) => {
      const sumber = teks(sel[kolom.bahan]);
      const penunjuk = rujukanResep.exec(sumber);
      return { penunjuk, tujuan: sumberUntuk(penunjuk?.[1] ?? sumber, !!penunjuk) };
    });
    const barisIsi = bernama.filter((_, i) => rujukan[i].tujuan && rujukan[i].tujuan === calonInduk);
    const indukKonflik = rujukan.some(({ penunjuk, tujuan }) => (penunjuk || tujuan) && tujuan !== calonInduk);
    const induk = calonInduk && indukSiap.get(calonInduk);
    if (!induk || indukKonflik || barisIsi.length > 1) {
      const ambigu = indukKonflik || barisIsi.length > 1 ||
        kunciGanda.has(tanpaAwalan(padananProduk(petunjuk.induk)?.ke ?? petunjuk.induk));
      catat(ambigu ? "induk-kemasan-ambigu" : "induk-kemasan-tidak-ditemukan", petunjuk.induk);
      varianTanpaInduk++;
      continue;
    }
    const selIsi = barisIsi[0]?.sel;
    const isi = jumlah(selIsi?.[kolom.takaran], satuan(selIsi?.[kolom.satuanBahan]), induk.satuanDasar ?? "");
    const isiValid = isi !== null && isi !== "0" ? isi : null;
    if (isiValid === null) catat("isi-varian-perlu-tinjau", induk.nama, barisIsi[0]?.nomor);
    if (induk.jenis === "Sub Produk") catat("varian-pada-sub-produk-perlu-tinjau", induk.nama);

    const namaPacking = grup.baris.map(({ sel }) => teks(sel[kolom.kemasan])).find(Boolean) ??
      petunjuk.ukuran ?? nama.replace(/^ck\s*-\s*/i, "");
    const komponen = bernama.filter((_, i) => !rujukan[i].penunjuk && !rujukan[i].tujuan);
    let packing: UsulanPacking | undefined;
    if (komponen.length) {
      const hasil = grup.baris.filter(({ sel }) => teks(sel[kolom.hasil]) && teks(sel[kolom.satuanHasil]));
      const unit = hasil.length === 1 ? satuan(hasil[0].sel[kolom.satuanHasil]) : "";
      const total = satuanHitungKemasan.has(unit) ? angka(hasil[0].sel[kolom.hasil]) : null;
      const jumlahKemasan = total && total.denominator === 1n && total.numerator > 0n ? total : null;
      if (!jumlahKemasan) catat("jumlah-kemasan-per-resep-tidak-jelas");
      const komposisi = komponen.map(({ nomor, sel }): KomposisiPacking => {
        const sumber = teks(sel[kolom.bahan]);
        const padan = padanan.find((p) => p.jenis === "bahan" && kunci(p.dari) === kunci(sumber));
        const item = cocok(bahan, sumber, padan);
        if (!item) {
          catat("bahan-tidak-cocok", sumber, nomor);
          return { nama: sumber, sku: null, satuanDasar: null, takaran: null };
        }
        cocokBahan.push({ kode: padan ? "padanan" : !item.sku ? "tanpa-sku" : item.nama !== sumber ? "huruf-atau-spasi" : "persis",
          produk: nama, sumber, barisExcel: nomor });
        const dasar = satuan(item.satuanDasar);
        const kuantitas = jumlahPecahan(sel[kolom.takaran], satuan(sel[kolom.satuanBahan]), dasar);
        const takaran = jumlahKemasan && kuantitas?.numerator ? teksJumlah(kuantitas.over(jumlahKemasan)) : null;
        if (jumlahKemasan && takaran === null) catat("takaran-packing-perlu-tinjau", sumber, nomor);
        return { nama: item.nama, sku: item.sku ?? null, satuanDasar: dasar || null, takaran };
      });
      const lengkap = komposisi.every((b) => b.takaran !== null);
      const kunciKomposisi = lengkap ? JSON.stringify(komposisi.map((b) =>
        JSON.stringify([kunci(b.nama), b.satuanDasar, b.takaran])).sort()) : null;
      packing = kunciKomposisi ? packingSama.get(kunciKomposisi) : undefined;
      if (!packing) {
        packing = { id: "packing:" + awal.nomor, nama: namaPacking, namaAlternatif: [], satuanKemasan: jumlahKemasan ? unit : null,
          komposisi, perluTinjau: !lengkap };
        usulanAcuanPacking.push(packing);
        if (kunciKomposisi) packingSama.set(kunciKomposisi, packing);
      } else {
        if (namaPacking !== packing.nama && !packing.namaAlternatif.includes(namaPacking)) {
          packing.namaAlternatif.push(namaPacking);
        }
        if (packing.satuanKemasan !== unit) {
          packing.satuanKemasan = null;
          packing.perluTinjau = true;
          catat("satuan-acuan-packing-berbeda", packing.nama);
        }
      }
    } else {
      catat("komposisi-packing-kosong");
    }
    induk.kemasanJual.push({ nama, isi: isiValid, acuanPackingId: packing?.id ?? null,
      barisExcel: awal.nomor, perluTinjau: isiValid === null || !packing || packing.perluTinjau || induk.jenis === "Sub Produk" });
  }
  const perluKemasanJual = siap.filter((item) => item.jenis === "Produk" && !item.kemasanJual.length);
  const packingPerluTinjau = new Set(usulanAcuanPacking.filter((p) => p.perluTinjau).map((p) => p.id));
  for (const [asal, item] of indukSiap) {
    for (const kemasan of item.kemasanJual) {
      if (kemasan.acuanPackingId && packingPerluTinjau.has(kemasan.acuanPackingId)) kemasan.perluTinjau = true;
    }
    item.perluTinjau = perluKemasanJual.includes(item) || item.kemasanJual.some((k) => k.perluTinjau) ||
      [masalah, pertanyaan, hasilSampingan].some((daftar) => daftar.some((m) => m.produk === asal));
  }

  return {
    draf: siap,
    usulanAcuanPacking,
    laporan: { produkTerbaca: produkTerbaca.map(({ nama }) => nama), dilewati, masalah, koreksi, peringatan, pertanyaan,
      hasilSampingan, subResep, cocokBahan, ditolak, perluKemasanJual: perluKemasanJual.map(({ nama }) => nama) },
    ringkasan: { produkCK: ck.length, setelahOldRiset: setelahArsip.length, setelahUsang: setelahUsang.length, draf: siap.length,
      subProduk: siap.filter((item) => item.jenis === "Sub Produk").length, subResepTertaut: subResep.length, bahanUnik: bahanUnik.size,
      bahanUnikSebelumDagang: new Set(bahanSebelumDagang).size,
      penunjukSubResepSebelumDagang: bahanSebelumDagang.filter((nama) => rujukanResep.test(teks(nama))).length,
      penunjukSubResepUnikSebelumDagang: new Set(bahanSebelumDagang.filter((nama) => rujukanResep.test(teks(nama))).map(teks)).size,
      cocokOtomatis: new Set(cocokBahan.filter(({ kode }) => kode !== "padanan").map(({ sumber }) => kunci(sumber!))).size,
      tidakCocok: new Set(masalah.filter(({ kode }) => kode === "bahan-tidak-cocok").map(({ sumber }) => kunci(sumber!))).size,
      varianKemasanUlang: varian.size, usulanKemasanJual: varian.size - varianTanpaInduk, varianTanpaInduk,
      usulanAcuanPacking: usulanAcuanPacking.length,
      usulanKemasanPerluTinjau: siap.flatMap((item) => item.kemasanJual).filter((k) => k.perluTinjau).length,
      usulanPackingPerluTinjau: packingPerluTinjau.size,
      koreksi: koreksi.length },
  };
}
