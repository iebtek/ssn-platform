# QA P14b — Foto nota dan cek harga Faktur

| Kriteria | Bukti lokal |
|---|---|
| Final wajib memuat foto, maksimum lima | Matriks SQL menolak Final tanpa foto, foto tak tersedia, serta daftar enam foto. Playwright membuktikan Inventory tidak bisa memakai foto dari sesi lain. |
| Harga PO terkunci, Tanpa PO dapat diisi | SQL menunjukkan harga kiriman klien tidak mengubah harga PO. Playwright memeriksa harga PO baca saja dan tiga baris Tanpa PO terisi dari contoh. |
| Baca nota, cek selisih dan hak peran | Chromium 360/1280 dan WebKit 360 meluluskan empat skenario P14b pada tiap proyek. Faktur cocok langsung Siap dibayar. Inventory tidak melihat tab dan ditolak saat membuka rute pemeriksa. Purchasing melihat label Contoh serta dapat mengoreksi dengan alasan. |
| Tanpa mode Contoh dan tanpa konfigurasi penyedia | Chromium 360 lulus. Faktur masuk Perlu cek harga dengan catatan Nota belum terbaca. Purchasing dapat meminta Baca ulang. |
| Harga modal dan audit | SQL membuktikan harga modal Kencur Rp40.000 menjadi Rp45.000 dengan saldo tetap. Browser membuktikan koreksi Rp46.000 tersimpan dengan saldo lima. Audit SQL memeriksa catatan harga tetap untuk Setujui dan harga lama/baru untuk Ubah harga. |
| SQL penuh dan transaksi serentak | Setelah rebase, SQL penuh lulus 1.033 cek di 32 berkas pada database baru di port jalur 1. Database lokal yang sudah berisi fixture lama memicu benturan data uji dan disimpan tanpa reset. Dua Faktur yang disimpan bersamaan menghasilkan saldo 75 dari 70 dan pembelian 2 + 3. |
| Tangkapan banding | [qa-screenshot/p14b](qa-screenshot/p14b/) memuat perbandingan layar 1, 2, 3d, 4, dan 5. Layar 0 merupakan diagram alur. Perpindahan status dan stok diuji lewat browser dan SQL. Bingkai aplikasi, kontrol unggah tambahan, label Contoh, dan posisi pemicu lipat kartu terlihat berbeda dari mockup. Bilah Cek harga memakai ikon serta menampilkan total di HP sesuai pola BilahAksi. |
| Regresi PO, Faktur, Bahan Baku, dan Stok | Regresi terpilih di Chromium 360/1280 dan WebKit 360. Ulang terarah meluluskan Cetak A4 Faktur, perpindahan pilihan PO tanpa pergeseran kartu, alur stok, Detail Stok, dan jarak kolom angka. Dua skenario form Bahan Baku yang tersendat pada database lokal lama lulus enam kali di database bersih. |
| Regresi setelah rebase | P14b, P14t, P14a, P4, P5, kedua alur, P11l, dan P7f di tiga proyek. Hasil awal 66 lulus, 1 gagal, 5 dilewati sesuai pengaturan tes. P5 Chromium 1280 gagal saat tabel Stok masih memuat filter tanggal, lalu lulus pada pengulangan terpisah dengan asersi yang sama. Dua kasus P11o hanya dijalankan pada viewport 360. Kasus tanpa penyedia dijalankan terpisah dari mode Contoh. |
| BilahAksi P14t | Penjaga sticky, form PO/Faktur, dan bilah Cek harga lulus di tiga proyek. Pada 360 px, Setujui dan Harga nota tampil berdampingan, tanpa menu Lainnya dan tanpa gulir horizontal halaman. |
| Typecheck, lint, unit, build | Typecheck, lint, dan unit lulus setelah rebase. Build Turbopack gagal membuka port internal di lingkungan ini. Build ekspor dengan Webpack lulus dan dipakai oleh Playwright. |

Login Google asli, iPhone fisik, nota asli, panggilan Claude, deploy Staging, dan hasil CI GitHub belum diverifikasi.
