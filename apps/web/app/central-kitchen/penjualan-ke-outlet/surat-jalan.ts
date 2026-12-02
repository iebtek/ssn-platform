export const mmKePt = 72 / 25.4;
export const lebarSJ = 100 * mmKePt;
export const tinggiSJ = 150 * mmKePt;
const kiri = 5 * mmKePt;
const kanan = lebarSJ - kiri;
const kolomBarang = 36;
const batasJumlah = 90;
const awalPertama = 149;
const awalLanjut = 93;
const batasSambung = 388;
const batasIsiAkhir = 356;

export type DataSuratJalan = {
  nomor: string;
  tanggal: string;
  pembeli: string;
  pencatat: string;
  catatan: string;
  barang: { nama: string; varian?: string; jumlah: number; satuan: string }[];
};

type Tulisan = { jenis: "teks"; nilai: string; x: number; y: number; ukuran: number; tebal: boolean; kanan: boolean };
type Garis = { jenis: "garis"; x: number; sampai: number; y: number; tebal: number };
type Logo = { jenis: "logo"; x: number; y: number; lebar: number };
export type IsiLembarSJ = Tulisan | Garis | Logo;
export type LembarSJ = { barang: number[]; isi: IsiLembarSJ[] };
export type UkurTeksSJ = (teks: string, ukuran: number, tebal: boolean) => number;

const tanggalPanjang = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });
const angka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });
const grafem = new Intl.Segmenter("id");
const logoTinggi = (lebar: number) => lebar * 268 / 720;
export { logoTinggi };

function bungkus(teks: string, lebar: number, ukuran: number, tebal: boolean, ukur: UkurTeksSJ) {
  if (!teks.trim()) return [];
  return teks.trim().split(/\r?\n/).flatMap((paragraf) => {
    const hasil: string[] = [];
    let baris = "";
    for (const kata of paragraf.trim().split(/\s+/)) {
      const gabung = baris ? baris + " " + kata : kata;
      if (ukur(gabung, ukuran, tebal) <= lebar) {
        baris = gabung;
        continue;
      }
      if (baris) hasil.push(baris);
      baris = "";
      for (const { segment } of grafem.segment(kata)) {
        if (baris && ukur(baris + segment, ukuran, tebal) > lebar) {
          hasil.push(baris);
          baris = "";
        }
        baris += segment;
      }
    }
    return [...hasil, baris];
  });
}

export function tataSuratJalan(data: DataSuratJalan, ukur: UkurTeksSJ): LembarSJ[] {
  const pembeli = bungkus(data.pembeli, 148, 10.5, true, ukur);
  const pencatat = bungkus(data.pencatat, 95, 10.5, true, ukur);
  const tambahanKop = Math.max(0, pembeli.length - 1, pencatat.length - 1) * 12;
  const catatan = bungkus(data.catatan, kanan - kiri, 8.25, false, ukur);
  const baris = data.barang.map(({ nama, varian, jumlah, satuan }, i) => {
    const namaBaris = bungkus(nama, kanan - batasJumlah - kolomBarang, 10.7, true, ukur);
    const varianBaris = bungkus(varian ?? "", kanan - batasJumlah - kolomBarang, 9, false, ukur);
    const jumlahBaris = bungkus(angka.format(jumlah) + " " + satuan, batasJumlah - 8, 10.7, true, ukur);
    const tinggi = Math.max(18.5 + 12 * (namaBaris.length - 1) + 10.75 * varianBaris.length, 18.5 + 12 * (jumlahBaris.length - 1));
    return { no: i + 1, namaBaris, varianBaris, jumlahBaris, tinggi };
  });

  const sisa = Array<number>(baris.length + 1).fill(0);
  for (let i = baris.length - 1; i >= 0; i--) sisa[i] = sisa[i + 1] + baris[i].tinggi;
  const tanggal = new Date(data.tanggal + "T00:00:00Z");
  const halaman: LembarSJ[] = [];
  let indeks = 0;
  let awalCatatan = 0;
  let tuntas = false;
  do {
    const pertama = halaman.length === 0;
    const atas = pertama ? awalPertama + tambahanKop : awalLanjut;
    const isi: IsiLembarSJ[] = [];
    const barang: number[] = [];
    const teks = (nilai: string, x: number, y: number, ukuran: number, tebal = false, kanan = false) => {
      if (nilai) isi.push({ jenis: "teks", nilai, x, y, ukuran, tebal, kanan });
    };
    const garis = (x: number, sampai: number, y: number, tebal = 0.65) => isi.push({ jenis: "garis", x, sampai, y, tebal });
    isi.push({ jenis: "logo", x: kiri, y: kiri, lebar: (pertama ? 26 : 22) * mmKePt });
    if (pertama) {
      teks("CENTRAL KITCHEN", kanan, 30, 9, true, true);
      teks("Surat Jalan", kiri, 67, 18, true);
      teks(data.nomor, kiri, 86, 10.5, true);
      teks(tanggalPanjang.format(tanggal), kanan, 86, 9, false, true);
      garis(kiri, kanan, 94, 1.2);
      teks("Pembeli", kiri, 109, 8.25);
      teks("Dibuat oleh", kanan, 109, 8.25, false, true);
      pembeli.forEach((b, i) => teks(b, kiri, 124 + i * 12, 10.5, true));
      pencatat.forEach((b, i) => teks(b, kanan, 124 + i * 12, 10.5, true, true));
    } else {
      teks("Surat Jalan", kanan, 30, 13, true, true);
      teks(data.nomor, kiri, 54, 10.5, true);
      teks(tanggalPanjang.format(tanggal), kanan, 54, 9, false, true);
      garis(kiri, kanan, 64, 1.2);
    }

    if (indeks < baris.length) {
      teks("NO", kiri, atas - 6, 8.5, true);
      teks("BARANG", kolomBarang, atas - 6, 8.5, true);
      teks("JUMLAH", kanan, atas - 6, 8.5, true, true);
      garis(kiri, kanan, atas);
    }

    const sisaCatatan = catatan.length - awalCatatan;
    const tinggiKopCatatan = sisaCatatan && !awalCatatan ? 18 : 0;
    const jarakCatatan = sisaCatatan && indeks < baris.length ? 5 : 0;
    const batasAkhir = batasIsiAkhir - sisaCatatan * 10 - tinggiKopCatatan - jarakCatatan;
    const muatAkhir = atas + sisa[indeks] <= batasAkhir;
    let posisi = atas;
    while (indeks < baris.length) {
      const r = baris[indeks];
      // Jika tanda tangan belum muat, sisakan satu barang untuk halaman terakhir bila masih ada ruang.
      if (barang.length && (posisi + r.tinggi > batasSambung || (!muatAkhir && indeks === baris.length - 1))) break;
      const skala = Math.min(1, (batasSambung - posisi) / r.tinggi);
      teks(String(r.no).padStart(2, "0"), kiri, posisi + 13 * skala, 9 * skala);
      r.namaBaris.forEach((b, i) => teks(b, kolomBarang, posisi + (13 + i * 12) * skala, 10.7 * skala, true));
      r.varianBaris.forEach((b, i) => teks(b, kolomBarang, posisi + (13 + r.namaBaris.length * 12 + i * 10.75) * skala, 9 * skala));
      r.jumlahBaris.forEach((b, i) => teks(b, kanan, posisi + (13 + i * 12) * skala, 10.7 * skala, true, true));
      posisi += r.tinggi * skala;
      barang.push(r.no);
      indeks++;
    }

    const awal = posisi + jarakCatatan;
    const ruangCatatanAkhir = Math.max(0, Math.floor((batasIsiAkhir - awal - tinggiKopCatatan) / 10));
    tuntas = indeks === baris.length && (sisaCatatan === 0 ? posisi <= batasIsiAkhir : sisaCatatan <= ruangCatatanAkhir);
    if (indeks === baris.length && sisaCatatan > 0) {
      const muat = tuntas ? sisaCatatan : Math.max(0, Math.floor((batasSambung - awal - tinggiKopCatatan - 1) / 10));
      if (muat && tinggiKopCatatan) {
        garis(kiri, kanan, awal);
        teks("Catatan pengiriman", kiri, awal + 13, 8.25, true);
      }
      for (let i = 0; i < Math.min(muat, sisaCatatan); i++) teks(catatan[awalCatatan++], kiri, awal + tinggiKopCatatan + 9 + i * 10, 8.25);
    }
    if (tuntas) {
      const tengah = lebarSJ / 2;
      garis(kiri, tengah - 20, 383);
      garis(tengah + 20, kanan, 383);
      teks("Diserahkan", kiri, 396, 8.5);
      teks("Diterima", tengah + 20, 396, 8.5);
    } else {
      garis(kiri, kanan, batasSambung);
      teks("Bersambung ke halaman " + (halaman.length + 2), kiri, 401, 8);
    }
    halaman.push({ barang, isi });
  } while (!tuntas);

  halaman.forEach((h, i) => h.isi.push({
    jenis: "teks", nilai: "Halaman " + (i + 1) + " dari " + halaman.length,
    x: kanan, y: 414, ukuran: 8, tebal: true, kanan: true,
  }));
  return halaman;
}
