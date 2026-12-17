export const mmKePt = 72 / 25.4;
export const lebarSJ = 80 * mmKePt;
const kiri = 1 * mmKePt;
const kanan = lebarSJ - kiri;
const batasJumlah = 25 * mmKePt;
const jarakKolom = 6;

export type DataSuratJalan = {
  nomor: string;
  tanggal: string;
  pembeli: string;
  pencatat: string;
  catatan: string;
  barang: { nama: string; varian?: string; jumlah: number; satuan: string }[];
};
type Tulisan = { jenis: "teks"; nilai: string; x: number; y: number; ukuran: number; tebal: boolean; kanan: boolean };
type Garis = { jenis: "garis"; x: number; sampai: number; y: number; tebal: number; putus?: boolean };
type Logo = { jenis: "logo"; x: number; y: number; lebar: number };
export type IsiLembarSJ = Tulisan | Garis | Logo;
export type LembarSJ = { barang: number[]; isi: IsiLembarSJ[]; tinggi: number };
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
  const lebarNama = kanan - kiri - batasJumlah - jarakKolom;
  const baris = data.barang.map(({ nama, varian, jumlah, satuan }, i) => {
    const namaBaris = bungkus(nama, lebarNama, 10.7, true, ukur);
    const varianBaris = bungkus(varian ?? "", lebarNama, 9, false, ukur);
    const jumlahBaris = bungkus(angka.format(jumlah) + " " + satuan, batasJumlah, 10.7, true, ukur);
    const barisTeks = Math.max(namaBaris.length + varianBaris.length, jumlahBaris.length, 1);
    return { no: i + 1, namaBaris, varianBaris, jumlahBaris, barisTeks };
  });
  const catatan = bungkus(data.catatan, kanan - kiri, 10.8, false, ukur);
  const isi: IsiLembarSJ[] = [];
  const teks = (nilai: string, x: number, y: number, ukuran: number, tebal = false, kananTeks = false) => {
    if (nilai) isi.push({ jenis: "teks", nilai, x, y, ukuran, tebal, kanan: kananTeks });
  };
  const garis = (x: number, sampai: number, y: number, tebal = 0.65, putus = false) =>
    isi.push({ jenis: "garis", x, sampai, y, tebal, putus });
  isi.push({ jenis: "logo", x: kiri, y: 8.5, lebar: 22 * mmKePt });
  teks("CENTRAL KITCHEN", kanan, 22, 9, true, true);
  teks("Surat Jalan", kiri, 51, 18, true);
  let posisi = 84;
  const tengah = lebarSJ / 2;
  const lebarIdentitas = tengah - kiri - jarakKolom;
  function identitas(labelKiri: string, nilaiKiri: string, labelKanan: string, nilaiKanan: string) {
    const kolom = [bungkus(nilaiKiri, lebarIdentitas, 10.8, true, ukur), bungkus(nilaiKanan, lebarIdentitas, 10.8, true, ukur)];
    teks(labelKiri, kiri, posisi, 10);
    teks(labelKanan, tengah + jarakKolom, posisi, 10);
    kolom.forEach((baris, i) => baris.forEach((nilai, j) => teks(nilai, i ? tengah + jarakKolom : kiri, posisi + 14 * (j + 1), 10.8, true)));
    posisi += 14 * Math.max(1, ...kolom.map((baris) => baris.length)) + 15;
  }
  identitas("Nomor", data.nomor, "Tanggal", tanggalPanjang.format(new Date(data.tanggal + "T00:00:00Z")));
  identitas("Pembeli", data.pembeli, "Dibuat oleh", data.pencatat);
  const awalBarang = posisi + 14;
  garis(kiri, kanan, awalBarang - 21);
  teks("Barang", kiri, awalBarang - 7, 10.8, true);
  teks("Jumlah", kanan, awalBarang - 7, 10.8, true, true);
  garis(kiri, kanan, awalBarang);
  posisi = awalBarang;
  for (const item of baris) {
    const tinggiBaris = 22 + (item.barisTeks - 1) * 14;
    item.namaBaris.forEach((nilai, i) => teks(nilai, kiri, posisi + 15 + i * 14, 10.7, true));
    item.varianBaris.forEach((nilai, i) => teks(nilai, kiri, posisi + 15 + (item.namaBaris.length + i) * 14, 9));
    item.jumlahBaris.forEach((nilai, i) => teks(nilai, kanan, posisi + 15 + i * 14, 10.7, true, true));
    posisi += tinggiBaris;
    garis(kiri, kanan, posisi);
  }
  if (catatan.length) {
    posisi += 23;
    teks("Catatan pengiriman", kiri, posisi, 10.8, true);
    catatan.forEach((nilai, i) => teks(nilai, kiri, posisi + (i + 1) * 14, 10.8));
    posisi += catatan.length * 14;
  }
  posisi += 58;
  garis(kiri, tengah - 8, posisi);
  garis(tengah + 8, kanan, posisi);
  teks("Diserahkan", kiri, posisi + 14, 10.8);
  teks("Diterima", tengah + 8, posisi + 14, 10.8);
  posisi += 33;
  const labelPotong = "Garis potong";
  const lebarPotong = ukur(labelPotong, 10, false);
  garis(kiri, tengah - lebarPotong / 2 - 5, posisi - 3, 0.65, true);
  garis(tengah + lebarPotong / 2 + 5, kanan, posisi - 3, 0.65, true);
  teks(labelPotong, tengah - lebarPotong / 2, posisi, 10);
  const tinggi = Math.ceil((posisi + 25) / mmKePt) * mmKePt;
  return [{ barang: baris.map((item) => item.no), isi, tinggi }];
}
