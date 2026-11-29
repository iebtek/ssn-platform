# DEV P9c · Pembaca resep Excel

`bacaResepImpor` dari `@ssn/domain/impor` menerima `{ baris, bahan, produk, padanan? }`. `baris` adalah matriks sel HPP Database dengan judul di baris 2 dan posisi kolom asli. Daftar master memakai `{ nama, sku?, satuanDasar }`. Padanan opsional memakai `{ jenis: "bahan" | "produk", dari, ke }`. Nama bahan dicocokkan dengan huruf kecil dan spasi yang dirapikan. SKU opsional. Padanan eksplisit mengganti nama pencarian. Nama master yang ambigu memerlukan peninjauan.

## Kontrak untuk RPC integrasi

Contoh JSON berikut memakai data buatan.

```json
{
  "nama": "CK-Uji Adonan",
  "sku": null,
  "nomor": 1,
  "status": "Draf",
  "jenis": "Sub Produk",
  "satuanDasar": "g",
  "hasilStandar": "100",
  "hasilRealAwal": null,
  "biayaTambahanPersen": "5",
  "toleransiWastePersen": "5",
  "baris": [
    {
      "jenis": "bahan",
      "nama": "Tepung Uji",
      "sku": "SKU-UJI",
      "takaran": "80",
      "satuanDasar": "g",
      "barisExcel": 3
    }
  ],
  "kemasanJual": [],
  "perluTinjau": false
}
```

- Hasil, takaran, dan persen berupa teks desimal bertitik atau `null` bila belum diketahui. Angka Excel di kolom J berupa pecahan persen. Takaran dan hasil harus tepat sampai tiga desimal. Konversi metrik g/kg dan ml/l didukung. Satuan bungkus yang belum punya padanan tetap perlu koreksi.
- Selesaikan nama/SKU ke ID master sebelum menulis. Identitas impor adalah ID produk + versi 1. Jalankan ulang dengan hasil yang sama dan pertahankan koreksi Owner pada Draf yang sudah ada. Parser sendiri deterministik dan tanpa akses tulis.
- Pencocokan bahan yang gagal hanya masuk `laporan.masalah`. Sumber yang tertaut tetapi takarannya belum diketahui memakai `takaran: null`. `perluTinjau` menandai hasil yang harus direkonsiliasi sebelum aktivasi. RPC harus menjaga agar baris yang belum sah tidak diperlakukan sebagai BOM final.
- `baris[].jenis` juga menerima `"produk"` untuk sub-resep dan `"hasil_sampingan"` untuk usulan sumber hasil sampingan. Usulan kulit sisa Minyak Bawang perlu penautan master Sub Produk sesuai PRD 163 saat integrasi. Posisi baris Excel hanya untuk pelacakan.
- Draf memakai `kemasanJual: []` untuk diisi Owner. Laporan menyebut Produk yang memerlukannya; Sub Produk tidak memerlukan kemasan. Varian ukuran yang ada di daftar lama tetap terbaca sebagai calon Draf. Rekonsiliasi masing-masing dengan Kemasan jual induk sebelum menulis ke database sesuai PRD 170. Excel belum menyediakan Acuan Packing.
- Pemeriksaan graf memakai batas yang sama dengan P9a1. Graf impor berisi calon Draf sehingga pemeriksaan biaya dan syarat versi Aktif di P9a1 berlaku pada tahap aktivasi. Siklus dan rantai lebih dari tiga tingkat ditolak sebelum membentuk Draf.

## Peninjauan Owner

1. Lengkapi takaran sub-resep yang kosong dan konfirmasi padanan satuan atau presisi untuk baris bahan yang ditandai. Angka hasil produksi di kolom M dipakai sebagai hasil, termasuk pada penunjuk sub-resep, sehingga tidak dipakai sebagai takaran.
2. Putuskan apakah Dimsum Goreng Keju perlu resep sendiri karena Adonan Wonton tanpa daun Pre. Tautan usulan mengarah ke Adonan Wonton dan wajib ditinjau.
3. Putuskan apakah Bumbu Kuah Creamy Kerry akan masuk serta lengkapi Kemasan jual yang dibutuhkan. Kulit sisa Minyak Bawang diusulkan sebagai hasil sampingan.
4. Koreksi CK-Adonan Wonton hanya mengisi hasil standar yang kosong. Bila Excel menyediakan hasil standar berbeda, angka Excel menang dan laporan terstruktur menyimpan selisih.

`python3 scripts/ck/cek-impor-resep.py` membaca sumber di laptop dan mencetak jumlah. Tambahkan `--masalah` untuk melihat nama pada laporan masalah. Skrip memakai hasil parser P3i sebagai pengganti daftar master database lokal dan membaca workbook secara baca-saja.
