import { utils, write } from "xlsx";

export type JenisTemplateImport = "data-awal" | "resep";

type Kolom = [posisi: number, judul: string, contoh: string | number | null, petunjuk: string, contohPetunjuk?: string];

const bahan: Kolom[] = [
  [0, "Nama", "Tepung Contoh", "Wajib. Nama bahan, maksimal 30 karakter."],
  [1, "SKU", "CONTOH-TEPUNG", "Opsional. Isi sebagai teks. Bila kosong, sistem membuat kode."],
  [2, "Kategori", "Bahan Kering", "Opsional. Bila kosong, mengikuti kategori terakhir di atasnya."],
  [3, "Satuan #1", "g", "Wajib. Satuan dasar, misalnya g, ml atau pcs."],
  [4, "Satuan #2", "kg(1000g)", "Opsional. Satuan tambahan beserta jumlah dalam satuan dasar."],
  [5, "Satuan #3", null, "Opsional. Format konversi sama seperti Satuan #2.", "sak(25000g)"],
  [6, "Modal Satuan #1", 12, "Opsional. Harga modal per satuan dasar dalam rupiah. Isi angka tanpa Rp."],
];
const supplier: Kolom[] = [
  [0, "Nama", "Supplier Contoh", "Wajib. Nama supplier. Nama kembar dalam satu berkas dilewati."],
  [1, "Keterangan", "Contoh supplier bahan kering", "Opsional. Catatan singkat tentang supplier."],
];
// HPP Database memakai posisi kolom tetap, termasuk kolom kosong di antaranya.
const hpp: Kolom[] = [
  [0, "Kategori", "Produk Contoh", "Opsional. Kategori produk. Untuk resep, hindari kelompok arsip atau riset."],
  [2, "Nama Produk", "CK-Roti Contoh", "Wajib. Maksimal 30 karakter. Awali dengan CK- untuk resep dan cocokkan dengan produk yang sudah ada."],
  [3, "Nama Bahan", "Tepung Contoh", "Wajib untuk resep. Cocokkan dengan nama di daftar Bahan Baku. Ulangi nama produk untuk setiap bahan."],
  [4, "Takaran", 250, "Wajib untuk baris bahan resep. Isi angka dalam satuan di kolom F."],
  [5, "Satuan", "g", "Wajib untuk baris bahan resep. Satuan takaran bahan, misalnya g, kg, ml atau pcs."],
  [9, "% Add Cost", "0%", "Wajib untuk resep. Isi persentase biaya tambahan. Gunakan 0% jika tidak ada."],
  [12, "Hasil Produksi", 200, "Wajib untuk resep. Hasil standar per batch dalam satuan di kolom N."],
  [13, "Satuan", "g", "Wajib. Satuan hasil produksi, misalnya g, ml atau pcs."],
  [20, "Konversi (g/pcs)", null, "Opsional untuk data awal produk. Banyak gram isi per kemasan.", "100"],
  [21, "Kemasan", null, "Opsional. Nama kemasan. Produk tanpa data kemasan perlu ditinjau sebelum resep dipakai.", "Kantong kertas"],
  [27, "Catatan Hasil Real", null, 'Opsional untuk resep. Isi "Hasil Total" atau "Total Produksi" untuk mencatat hasil aktual awal.', "Hasil Total"],
  [28, "Hasil Real", null, "Opsional untuk resep. Angka hasil aktual awal, diisi bersama kolom AB dan AD.", "220"],
  [29, "Satuan Hasil Real", null, "Opsional untuk resep. Satuan hasil aktual awal, misalnya g, ml atau pcs.", "g"],
];

export function buatTemplateImport(jenis: JenisTemplateImport): ArrayBuffer {
  const buku = utils.book_new();
  const dataAwal = jenis === "data-awal";
  const petunjuk = [
    ["Tab", "Kolom", "Cara mengisi", "Contoh"],
    ["Umum", "", "Ganti baris contoh dengan data Anda. Pertahankan nama tab, urutan kolom dan baris judul.", ""],
    ["Umum", "", "Nama bahan dan produk baru maksimal 30 karakter. Baris kosong tidak dipakai.", ""],
    ...(dataAwal ? [
      ["Stock Master-CK", "", "Judul di baris 2. Blok Item Lama, produk CK dari blok awal, bahan tanpa nama atau satuan dasar, dan nama kembar dilewati.", ""],
      ["HPP Database", "", "Judul di baris 2. Produk usang, Old/Riset, produk tanpa nama atau satuan hasil, dan baris lanjutan resep dilewati.", ""],
      ["Supplier", "", "Judul di baris 1. Baris tanpa nama dilewati. Bila mengunggah CSV lama, daftar dari CSV yang dipakai.", ""],
    ] : [
      ["HPP Database", "", "Judul di baris 2. Import data awal atau siapkan produk dan bahan terlebih dahulu.", ""],
      ["HPP Database", "", "Produk arsip/riset, usang, atau resep yang sudah ada dilewati. Nama bahan yang tidak cocok dilaporkan untuk ditinjau.", ""],
    ]),
  ];

  function tambahTab(nama: string, kolom: Kolom[], judulBarisPertama = false) {
    const judul: string[] = [];
    const contoh: (string | number | null)[] = [];
    for (const [posisi, label, nilai, panduan, contohPetunjuk] of kolom) {
      judul[posisi] = label;
      contoh[posisi] = nilai;
      petunjuk.push([nama, utils.encode_col(posisi) + " · " + label, panduan, contohPetunjuk ?? String(nilai ?? "")]);
    }
    const baris = judulBarisPertama ? [judul, contoh] : [[nama], judul, contoh];
    utils.book_append_sheet(buku, utils.aoa_to_sheet(baris), nama);
  }

  if (dataAwal) tambahTab("Stock Master-CK", bahan);
  tambahTab("HPP Database", hpp);
  if (dataAwal) tambahTab("Supplier", supplier, true);
  const panduan = utils.aoa_to_sheet(petunjuk);
  panduan["!cols"] = [{ wch: 19 }, { wch: 25 }, { wch: 137 }, { wch: 26 }];
  utils.book_append_sheet(buku, panduan, "Petunjuk");
  return write(buku, { type: "array", bookType: "xlsx" });
}
