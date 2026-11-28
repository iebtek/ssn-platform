# P8a · Acuan Produksi

- Rute Acuan Produksi memakai menu dan kerangka Central Kitchen yang sudah ada. Daftar, detail, status, dan aksi memakai pola fase 1.
- Bahan, produk, dan harga contoh ada di `contoh.ts`. Halaman menghitung dan menyimpan perubahan di memori tab. Supabase lokal hanya dipakai untuk menguji sesi dan peran.
- Pensil membuka draf yang ada atau menyalin versi Aktif sekali. Aktivasi menyimpan HPP dan memindahkan versi sebelumnya ke riwayat Diganti. Tanggal riwayat memakai tanggal aktivasi di tab.
- Inventory dapat menyunting dan menyimpan draf. Owner dan Manager dapat melihat biaya, membuat acuan baru, serta mengaktifkan draf. Keputusan 160 menetapkan Inventory sebagai pengisi Rencana dan Log di lingkup P8b.
- Takaran bahan memakai satuan dasar bahan contoh. Sub-resep memakai satuan hasil resepnya. Owner menandai bahan dan mengisi berat sebelum, berat sesudah, serta tanggal pengukuran. Faktor hasil bersih dihitung terpisah dari HPP. Plastik Vakum 250 g sengaja belum berharga agar penolakan aktivasi bisa dicoba.
- Uji rumus memakai angka lengkap dari data uji. Untuk hasil standar 25.000 g, biaya bahan Rp1.500.000, Add cost 5%, porsi 10 g dan 25 porsi per kemasan, hasilnya Rp1.575.000 per batch, Rp630 per porsi, dan Rp15.750 per kemasan. Angka contoh PRD belum cukup untuk merekonsiliasi HPP terhadap Excel.

## Pertanyaan untuk PM

1. Kontrak layar lama menyebut produk kemasan ulang bisa dibaca dari Acuan. P8a mengikuti brief terbaru yang menyembunyikan kemasan ulang dan dagang dari daftar. Apakah akses baca khusus kemasan ulang masih diperlukan saat sambungan data asli dikerjakan?
2. Saat angka Excel lengkap tersedia, resep dan versi mana yang menjadi pembanding resmi untuk HPP Bumbu Kencur?
