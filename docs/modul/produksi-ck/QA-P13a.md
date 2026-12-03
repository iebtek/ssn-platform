# QA P13a — Jadwal opname produk dan Beranda

- Kontrak untuk C#2 dipush lebih awal pada `905a8cb` setelah 23 cek SQL dan 2 tes domain lulus.
- Supabase jalur 1, 27 cek SQL lulus. Termasuk hak Owner/Manager/Inventory, penolakan akun di luar CK dan varian/Sub Produk, hapus jadwal, jadwal tidak sah, perubahan jenis Draf pertama, versi resep tetap, jadwal aktif bahan/produk, fisik nol, Draf terkini, serta Beranda membaca kontrak yang sama persis.
- Typecheck, lint, unit, dan build lulus. Unit jadwal meliputi harian, Senin–Kamis, bulanan, urutan status/nama, produk, Draf, dan hilangnya jadwal terlewat saat jadwal berikutnya tiba.
- Playwright Chromium 360/1280 dan WebKit 360 membuktikan Owner menyimpan dan menghapus jadwal dari Acuan Aktif, versi tidak berubah, lalu Inventory melihat jadwal tanpa tombol. Beranda menghitung bahan dan produk yang fisik Belum dikemas-nya nol, dan tautannya membuka Stok Opname.
- Regresi P9d dan P9o pada ketiga proyek menghasilkan 24 lulus. Tiga pengukuran 4G khusus pengujian manual dilewati oleh konfigurasi tes.
- Tangkapan terang membandingkan potongan mockup yang dibuka di Playwright dengan aplikasi pada lebar 360 dan 1280. Nama dan angka aplikasi memakai data uji. Baris jadwal berada di kartu abu Acuan yang sudah ada. Pemilih Periode memakai komponen Pilihan CK.
- Revisi Beranda diuji dengan data Supabase lokal: 3/8 sudah, 5 belum diopname, +2 terlewat · 6 bahan, 2 produk. Satu produk dihitung selesai dengan fisik nol dan satu produk berstatus Draf dengan nomor SO. Tes juga memeriksa akhiran “Belum dikemas”, keterangan daftar, serta tautan ke Stok Opname.
- Pengujian ulang revisi menjalankan P13a dan P9d di Chromium 360/1280 serta WebKit 360. Pengukuran manual 4G tetap di luar putaran ini.
- Tangkapan banding Beranda 360/1280 terang memakai angka yang sama dengan mockup. Lebar kartu mengikuti kisi Beranda. Tinggi kaki mengikuti kartu di sebelahnya agar garis tetap sejajar.
- Safari di iPhone fisik dan integrasi dengan layar P13b di Staging belum diuji pada cabang ini.
