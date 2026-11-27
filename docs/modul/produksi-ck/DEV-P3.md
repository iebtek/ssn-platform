# P3 · Data induk Central Kitchen

Bahan Baku dan Supplier memakai judul persis nama menu. Daftar mengambil data terurut dari view CK per 500 baris, lalu menampilkan 20 baris per halaman setelah pencarian dan filter. Kedua form memakai fungsi simpan dan hapus P2b. Penolakan hapus menampilkan dokumen atau saldo dari rincian database serta tautan menuju layar terkait.

Bahan menyimpan satu sampai tiga satuan. Faktor tiap satuan langsung terhadap satuan dasar. Satuan dasar terkunci setelah simpan. Min memakai satuan dasar. Frekuensi opname mendukung hari, minggu dengan pilihan hari, serta bulan menurut tanggal atau urutan hari. Jadwal lama dipertahankan saat isian lain diubah.

Layar meminta izin harga sebelum memilih kolom. Bila diizinkan, harga modal per satuan memakai saldo saat ini dikalikan faktor satuan. Query tanpa izin mengabaikan kolom harga dan view saldo. Hanya Owner melihat tombol impor. Database tetap memeriksa peran pada setiap operasi.

## Impor

SheetJS CE 0.20.3 membaca XLSX dan CSV dalam browser. Satu dependensi menangani kedua format, nilai hasil perhitungan sel dan tampilan kode SKU. Modul dimuat saat kedua berkas diperiksa. Paket berasal dari tarball resmi dengan hash integritas di lockfile. Versi 0.20.3 sudah mencakup perbaikan dua kerentanan pembaca yang tercatat saat pemeriksaan. [CVE-2023-30533](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6) · [CVE-2024-22363](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9). [Panduan penerbit](https://docs.sheetjs.com/docs/getting-started/installation/frameworks/) · [Keamanan SheetJS](https://docs.sheetjs.com/docs/miscellany/security/)

Dialog memakai dua tab yang ditetapkan P3i, menjaga nomor baris sumber, dan menjalankan parser domain sebelum konfirmasi. Hanya hasil parser dikirim ke fungsi impor. Laporan persiapan menghitung per jenis, sedangkan hasil simpan menghitung master yang dibuat, diperbarui dan dilewati.

## Navigasi bersama

PM mengizinkan C#1 menyunting navigasi bersama di gelombang 1. Perubahan cukup di menu-search.tsx untuk menyembunyikan grup Contoh gaya dari pencarian. Pintu akses tetap mengenali alamat contoh untuk Owner, Manager dan Inventory.
