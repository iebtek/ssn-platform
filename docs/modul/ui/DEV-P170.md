# DEV-P170 · Gerak halus dan dropdown resep

## Hasil perubahan

- Menu desktop memakai transisi 280 ms dengan kurva `cubic-bezier(.4,0,.2,1)` pada lebar panel, logo, pemilih workspace, label kelompok, dan baris menu. Pohon menu lebar dan ciut sekarang dirender sebagai dua tampilan silang dengan hanya tampilan aktif yang dapat menerima fokus. Laci menu HP tetap memakai jalur Sheet yang sudah ada.
- Logo penuh dan logo simbol sekarang tetap berada di struktur DOM yang sama selama perpindahan, sehingga peralihan bentuk dapat memudar dan mengecil.
- Kolom rincian pada Tabel Inventori Stok CK dan Outlet tetap berada di tabel, lalu menyusut ke lebar nol dan memudar saat grup ditutup. Urutan kolom, kolom beku, dan pemilihan kolom tetap memakai alur lama.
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

## Catatan

Tidak ada paket baru. Build dan pengukuran browser belum dapat dijalankan di sandbox ini karena `pnpm` tidak tersedia dan perintah alternatif membutuhkan pembuatan cache/output yang ditolak filesystem read-only.
