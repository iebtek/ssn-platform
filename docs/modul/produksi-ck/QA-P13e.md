# QA P13e — PO belum difakturkan

- Acuan dibuka di Chromium 360/1280. Tombol ⌄ membuka dan menutup kartu. Mode Terang dan Gelap diperiksa sebelum implementasi.
- SQL pada stack bersih di port jalur 1 lulus 905 cek di 30 berkas. Cakupan P13e mencakup hari ke-10/11, PO masa depan, status PO, jumlah baris terpenuhi dari Faktur Diterima, Draf terbaru, jumlah PO di luar jendela, dan penolakan akses non-CK.
- `node --test tests/p13e-segmen.test.mjs` lulus. PO yang masuk beberapa kategori tetap hanya dihitung sekali.
- Typecheck, lint, unit, dan build lulus.
- Playwright P13b–P13e di Chromium 360/1280 dan WebKit 360: 55 lulus. Konfigurasi melewati 14 tes khusus proyek atau pengambilan tangkapan P13b/P13c.
- P13e membuktikan alur Buat faktur, Lanjutkan Draf, penyegaran setelah Simpan Final, filter dari tautan Lihat, dan kartu hanya di Faktur. Saat kedua pembacaan gagal, satu kotak muncul dan satu klik Coba lagi memulihkan keduanya.
- Uji tampilan membuktikan format “N PO”, ikon centang saat kosong, kontras terang/gelap, kepala satu baris pada 1280 px, batas 4/5 baris, dan latar netral tabel. Sepuluh tangkapan berdampingan di `qa-screenshot/p13e/` mencakup tertutup/dibuka di 360 dan 1280, serta kosong di 360, masing-masing terang/gelap. Baris HP dibuat lebih rapat agar empat baris utuh terlihat sesuai PRD 210. Tautan dan lencana merah gelap memakai warna dengan kontras yang lulus audit.
- Safari pada iPhone fisik dan pratinjau Staging belum diuji.
