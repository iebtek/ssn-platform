# QA P11a — Konsolidasi database

| Pemeriksaan | Hasil |
| --- | --- |
| Migrasi baru | Reset Supabase lokal dari nol menyelesaikan keenam stempel sesudah migrasi fase 1. |
| pgTAP | 659 cek di 21 berkas lulus untuk fase 1, P10a/P10b, serta database Acuan, Rencana, dan Log. Fixture SQL memeriksa hasil lebih 875 g tanpa waste, koreksi masak lewat selisih, rujukan QC dan nama barang, jejak Void tiap baris, serta cut-off kosong. |
| Upgrade berisi data | Reset sampai `20261129000600`, impor data produk fiktif melalui RPC P3i, simpan Opname, lalu terapkan P11a. Pemetaan Produk, Sub Produk, Varian, Dagang dan jenis kosong sesuai DEV-P9f. ID, relasi induk, saldo, modal, tanda jual bahan, serta 213 kolom view lama tetap tersedia. Setelah upgrade, Draf Opname satuan lama berhasil difinalkan dan Draf Terbuang dapat disimpan ulang dalam g. Rincian Opname yang sudah final tetap dalam satuan aslinya. |
| Regresi fase 1 | 44 skenario lulus di Chromium 360 dan 1280. Spec P3 data induk, P5 stok, alur stok, P9r Inventori, serta P10a, P10b, dan P10c. |
| Cek kode | Typecheck, lint, unit, dan build lulus. Lint melaporkan satu peringatan impor tak terpakai yang sudah ada di P8g3. |

Salinan data Staging belum tersedia di jalur lokal. Upgrade diverifikasi memakai data uji fase 1. Modal Bumbu Kencur Rp817,0495 per porsi belum diverifikasi karena fixture P9c tersimpan di repo tidak memuat data hitung lengkap. CI dan Staging belum diperiksa. Brief ini hanya mengubah database dan tipe, sehingga tidak ada layar baru untuk ditangkap.
