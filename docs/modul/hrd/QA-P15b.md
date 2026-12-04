# QA P15b · Hasil sementara

| Pemeriksaan | Hasil |
| --- | --- |
| SQL P15b | Lulus 53 asersi bersama P15a. Cakupan termasuk kirim dan konfirmasi Broadcast, versi Panduan, jadwal, persetujuan lewat RPC P15a, hak centang SPV dan pratinjau SPK milik sendiri. |
| SQL penuh pada dasar P15a `be41d1b` | Gagal pada tes bawaan `p15a_skema` (9) dan `undangan` (1, 16). |
| SQL penuh dengan salinan P15a `23740be` | Lulus 1.294 asersi dalam 34 berkas. Skema dan tes P15a dipakai di salinan lokal untuk verifikasi sementara. |
| Pemeriksaan kode | Typecheck, lint, unit, dan build lulus. |
| Domain | Lulus. Cakupan termasuk sasaran aktif, tiga status konfirmasi, blok Google Docs dan substitusi template SPK. |
| Edge lokal mode contoh | Lulus di jalur 2. Tanpa otorisasi mendapat 403, sinkron pertama membuat 4 versi, lalu sinkron ulang membuat 0 versi. Manager mendapat 403. HRD dan Management mendapat 200. |
| Mockup | Chromium membuka 12 panel acuan dari mockup branch main. Perbandingan tangkapan aplikasi 360/1280 masih menunggu integrasi navigasi. |
| Playwright alur lengkap | Belum dijalankan. Masih menunggu integrasi P15a dan jalur penyimpanan tanda tangan. |
| Google Drive dan cron Staging | Belum diuji dengan folder Google asli maupun eksekusi mingguan di Staging. |
