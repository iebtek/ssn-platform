# BUG-91–93 · Bilah galat dan foto Faktur Outlet

**Tujuan:** menyamakan bilah galat dan kontrol foto Faktur Outlet dengan acuan yang sudah disetujui, tanpa mengubah aturan simpan, penyimpanan foto, atau hak akses.

## Lingkup per kartu
- **BUG-91:** satu pesan galat per aksi pada bilah bawah; pesan panjang terbaca di HP 360 px dan laptop; gagal simpan mempertahankan isian; coba ulang tidak membuat faktur ganda.
- **BUG-92:** keadaan foto kosong mengikuti acuan; label tombol pendek terbaca; Batal tidak mengubah keadaan; gagal unggah bisa dicoba ulang tanpa duplikasi.
- **BUG-93:** keadaan foto terisi mengikuti acuan; tambah/ganti/hapus tetap mengikuti hak; gagal ganti mempertahankan foto lama dan bisa dicoba ulang.

## Bacaan dan batas
- Baca mockup acuan yang sudah disetujui untuk temuan 4–6, brief P176-D2, Design Hub, serta `apps/web/app/outlet/faktur-pembelian/formulir.tsx` dan `apps/web/app/outlet/faktur-pembelian/nota.tsx`.
- Telusuri komponen pesan dan foto yang dipakai pemanggil lain sebelum mengubahnya. Batasi perubahan aplikasi ke Faktur Outlet. Jika komponen bersama dipakai modul lain, pertahankan perilaku pemakai lain dan laporkan benturan sebelum menulis.
- Jangan mengubah aturan faktur, hak akses, penyimpanan foto, migrasi, biaya, atau teks bisnis di luar acuan.

## Bukti wajib
- Data sintetis, HP 360 px dan laptop 1280 px, terang/gelap.
- BUG-91: galat validasi dan simpan, pesan panjang, klik ulang, pemulihan isian.
- BUG-92/93: kosong→terisi→kosong, Batal pemilih, tambah/ganti/hapus sesuai hak, gagal unggah/ganti lalu retry; foto lama tetap ada.
- Jalankan tes regresi Faktur Outlet yang relevan dan tes terarah tiap kartu. Catat hasil, bukti visual, dan yang belum diuji di DEV/QA.
- Commit dan push cabang tugas. Jangan mengubah Production, data asli, atau hak akses.
