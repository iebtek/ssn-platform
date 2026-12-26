# DEV-P170 · Gerak halus dan dropdown resep

## Hasil perubahan

- Lebar panel dan tinggi logo menu desktop bergerak dalam 280 ms dengan kurva `cubic-bezier(.4,0,.2,1)`. Daftar lebar dan ciut saling memudar. Daftar aktif berada di urutan pertama untuk pengukuran dan gulir ke menu aktif. Laci HP memakai jalur Sheet dan satu daftar.
- Logo penuh dan logo simbol sekarang tetap berada di struktur DOM yang sama selama perpindahan, sehingga peralihan bentuk dapat memudar dan mengecil.
- Kolom rincian CK dan Outlet tetap dirender agar lebarnya bisa bertransisi saat grup berubah. Aturan lebar dan jarak berlaku di tabel stok bersama.
- Select kosong pada `Pilihan` sekarang memiliki satu item pesan nonaktif agar popup tetap dapat dibuka. Produk Utama, Produk Ekstra, dan Master Resep memakai `PenyuntingResep` dan menerima pesan kosong sesuai brief. Pemeriksaan kode menunjukkan Produk Paket tidak memakai pemilih resep ini.
- Design Hub tidak lagi menyebut gerak menu sebagai "menunggu dipasang".
- `prefers-reduced-motion: reduce` mematikan transisi P170.

## Berkas dan pola yang ditiru

- Animasi menu mengikuti `docs/panduan/design-system/menu-samping-gerak.html` dan `animasi-transisi.html`.
- Animasi kolom diterapkan di `central-kitchen/inventori-stok/tampilan.tsx`, yaitu komponen tabel bersama yang dipakai halaman Inventori Stok CK dan Outlet.
- Penantian animasi pada tes menu mengikuti pola `getAnimations().map((animasi) => animasi.finished)` yang sudah ada di tes P137/P165/P166.

## Commit

- `9db7bf50` fix(P170): tampilkan dropdown resep kosong
- `bcd649da` feat(P170): gerakkan kolom rincian stok
- `bfae14e7` feat(P170): haluskan gerak menu samping
- `2727d873` docs(P170): perbarui status animasi design hub
- `1112e972` test(P170): tunggu transisi menu selesai
- `e47c0793` fix(P170): silang menu desktop saat menciut

## Catatan

Build dan Playwright memakai Supabase lokal `SSN_JALUR=6` dan pintasan `pnpm` sementara di `/tmp/p170-bin` yang menjalankan binari repo. Data produk diambil dari fixture Playwright. Lihat QA untuk hasil reproduksi dan batas pengujiannya.
