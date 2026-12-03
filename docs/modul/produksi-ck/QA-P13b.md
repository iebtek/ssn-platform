# QA P13b — Opname hari ini

| Cakupan | Bukti |
| --- | --- |
| Kartu dan penyimpanan perangkat | P13b memeriksa kartu tertutup bawaan, kontrol judul dan chevron, proporsi segmen, bayangan, tinggi laptop ≤84 px, buka ulang tersimpan, dan lipat tetap jalan saat penyimpanan melempar galat. |
| Kartu di Stok Opname | P13b memeriksa barang, status, referensi nomor SO di laptop, keadaan kosong, serta kartu absen di Stok Terbuang. |
| Opname sekarang dan Lanjutkan | P13b memakai Supabase lokal untuk menambahkan bahan terlewat dan produk Belum dikemas, membiarkan varian kosong, memeriksa chip/tanda, dan mempertahankan nilai Draf. Hitungan kartu diperiksa lagi setelah Simpan Final dan Void. |
| Regresi serta kontrak data | P12c mengecek ulang alur bahan, produk, dan varian. SQL P13a lulus 23/23. Typecheck, lint, unit, dan build lulus. |

## Banding mockup

16 gambar di `qa-screenshot/p13b/`. Aplikasi di kiri, potongan mockup revisi 3 di kanan. Ada kartu tertutup dan dibuka di 1280/360, Draf dan kosong di 360, serta rincian form di 1280/360. Semua ada di Terang dan Gelap.

Mockup dirapikan hanya saat mengambil gambar agar atribut `hidden` sungguh menutup panel. Lebar kartu mengikuti area isi aplikasi. Urutan nama mengikuti PRD 206 di dalam tiap status. Label produk di HP memakai lencana kecil Belum dikemas. Form memakai isian asli Stok Opname, jadi kolom stok, Catatan, tombol hapus dan susunan varian mengikuti form yang sudah ada. Potongan form menyorot chip dan tanda jadwal. Nama barang uji form memakai akhiran unik.

CI penuh, Staging, HP fisik dan layar monitor dapur belum diuji.

Playwright lulus 17 cek di Chromium 360/1280 dan WebKit 360. Satu skenario tangkapan dilewati di WebKit karena gambar dibuat di Chromium.

## Perbaikan CI 47030263443

Regresi terkait lulus 34 cek di Chromium 360/1280 dan WebKit 360. Lima cek dilewati sesuai batas proyek untuk pengukuran timeout aktual dan tangkapan. Tes `memuat-ck` tetap utuh, termasuk dua percobaan 15 detik. Tes baru memeriksa satu kotak saat daftar gagal, galat jadwal setelah daftar pulih, dan Coba lagi yang memuat ulang keduanya. Typecheck, lint, unit, dan build lulus.
