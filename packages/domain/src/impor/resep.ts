import { Fraction, milli, nonNegative } from "#domain/decimal";

type Sel = string | number | null | undefined;
type Baris = readonly Sel[];
type Master = { nama: string; sku?: string | null; satuanDasar: string };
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
type Draf = {
  nama: string; sku: string | null; nomor: 1; status: "Draf"; jenis: "Produk" | "Sub Produk";
  satuanDasar: string | null; hasilStandar: string | null; hasilRealAwal: string | null;
  biayaTambahanPersen: string | null; toleransiWastePersen: "5"; baris: SumberResep[];
  kemasanJual: []; perluTinjau: boolean;
};

const kolom = { kategori: 0, produk: 2, bahan: 3, takaran: 4, satuanBahan: 5, tambahan: 9,
  hasil: 12, satuanHasil: 13, labelReal: 27, real: 28, satuanReal: 29 } as const;
const teks = (nilai: Sel) => String(nilai ?? "").trim().replace(/\s+/g, " ");
const kunci = (nama: string) => teks(nama).toLowerCase();
const tanpaAwalan = (nama: string) => kunci(nama).replace(/^ck\s*-\s*/, "");
const slug = (nama: string) => tanpaAwalan(nama).replace(/[^a-z0-9]/g, "");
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

function jumlah(nilai: Sel, asal: string, dasar: string) {
  const n = angka(nilai);
  if (!n || !asal || !dasar) return null;
  let hasil = n;
  if (asal !== dasar) {
    if ((asal === "kg" && dasar === "g") || (asal === "l" && dasar === "ml")) hasil = n.times(Fraction.from(1000));
    else if ((asal === "g" && dasar === "kg") || (asal === "ml" && dasar === "l")) hasil = n.over(Fraction.from(1000));
    else return null;
  }
  try { milli(hasil); } catch { return null; }
  return hasil.decimal(3);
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
  const ck = produkTerbaca.filter(({ nama }) => /^ck\s*-/i.test(nama));
  const setelahArsip = ck.filter((grup) => !grup.arsip);
  const setelahUsang = setelahArsip.filter(({ nama }) => !usang.has(slug(nama)));
  const bahanSebelumDagang = setelahUsang.flatMap((grup) => grup.baris.map(({ sel }) => String(sel[kolom.bahan] ?? "")).filter(teks));
  const namaProdukDikenal = new Set([...produkTerbaca, ...produk].map(({ nama }) => tanpaAwalan(nama)));
  const calon = produkTerbaca.filter((grup) => {
    const { nama, arsip, baris: [awal] } = grup;
    const id = slug(nama);
    const bagian = String(awal.sel[kolom.produk] ?? "").split(/\s+(?:dan|&|\+|\/)\s+|[\r\n;]+/i).map(tanpaAwalan);
    const gabungan = (nama.match(/\bck\s*-/gi)?.length ?? 0) > 1 ||
      (!produk.some((p) => kunci(p.nama) === kunci(nama)) && bagian.length > 1 && bagian.every((p) => namaProdukDikenal.has(p)));
    const kode = id === "bumbukuahcreamykerry" ? "produk-tanpa-awalan-perlu-keputusan"
      : arsip ? "old-riset" : usang.has(id) ? "produk-usang" : dagang.has(id) ? "dagang-prd-164"
      : gabungan ? "dua-produk-satu-baris" : !/^ck\s*-/i.test(nama) ? "produk-tanpa-awalan-perlu-keputusan" : null;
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
    if (slug(nama) === "dimsumgorengkeju") catat(pertanyaan, "adonan-wonton-tanpa-daun-pre");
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
    const perluTinjau = [masalah, pertanyaan, hasilSampingan].some((daftar) => daftar.some((m) => m.produk === nama));
    item.perluTinjau = perluTinjau || item.jenis === "Produk";
    return true;
  });

  return {
    draf: siap,
    laporan: { produkTerbaca: produkTerbaca.map(({ nama }) => nama), dilewati, masalah, koreksi, peringatan, pertanyaan,
      hasilSampingan, subResep, cocokBahan, ditolak, perluKemasanJual: siap.filter((item) => item.jenis === "Produk").map(({ nama }) => nama) },
    ringkasan: { produkCK: ck.length, setelahOldRiset: setelahArsip.length, setelahUsang: setelahUsang.length, draf: siap.length,
      subProduk: siap.filter((item) => item.jenis === "Sub Produk").length, subResepTertaut: subResep.length, bahanUnik: bahanUnik.size,
      bahanUnikSebelumDagang: new Set(bahanSebelumDagang).size,
      penunjukSubResepSebelumDagang: bahanSebelumDagang.filter((nama) => rujukanResep.test(teks(nama))).length,
      penunjukSubResepUnikSebelumDagang: new Set(bahanSebelumDagang.filter((nama) => rujukanResep.test(teks(nama))).map(teks)).size,
      cocokOtomatis: new Set(cocokBahan.filter(({ kode }) => kode !== "padanan").map(({ sumber }) => kunci(sumber!))).size,
      tidakCocok: new Set(masalah.filter(({ kode }) => kode === "bahan-tidak-cocok").map(({ sumber }) => kunci(sumber!))).size,
      koreksi: koreksi.length },
  };
}
