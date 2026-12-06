# QA P14z3 — Satuan Faktur dan penyesuaian harga

| Kriteria | Bukti |
| --- | --- |
| Isi sebenarnya dan perkiraan | Unit mendeteksi 10 kg × 16 = 160, dan override 158 menghasilkan rasio 15,8. SQL menolak nol, lebih dari tiga desimal, satuan pokok, dan penerimaan melebihi PO. Draf dengan isian kosong tetap memakai 160. |
| Stok, sisa PO, modal, dan Void | SQL memeriksa penerimaan 158 butir, sisa 2 butir, modal rata-rata dengan stok awal, pembalikan Void, dan status PO kembali Menunggu. Kasus 2.999 ÷ 3 menguji rasio yang tidak dapat disimpan sebagai desimal berhingga. Opname membaca saldo aktual dan Terbuang memakai konversi master. |
| Cek harga dan satuan baru | Unit dan SQL menguji Rp1.000/butir → Rp15.800/kg, Rp7.000/ikat → Rp14.000/kg, dan daftar konversi untuk pembacaan selanjutnya. SQL memeriksa bahwa Pakai Harga PO mengembalikan Rp15.800/kg, serta memastikan Owner, Manager, dan Purchasing boleh menambah satuan, sedangkan Inventory, peran luar CK, dan satuan keempat ditolak. |
| Migrasi bersih | Reset Supabase jalur 1 menerapkan migrasi 20261206000400. Seluruh 1.561 asersi SQL lulus. |

Data uji fiktif dibuat di jalur lokal. Staging, penyedia AI asli, dan iPhone fisik belum diverifikasi. PM menangani CI dan Staging.

Enam skenario P14z3 lulus di Chromium 360, Chromium 1280, dan WebKit 360 dengan satu worker. Tes browser memeriksa sisa PO, harga dan subtotal saat diketik, akhiran `/kg`, total berlabel, penambahan ikat, serta pengisian harga dari foto pada Faktur tanpa PO. Kedua alur memakai fixture nota lokal. Tes Edge berbasis fetch tiruan lulus 11/11. Fixture lintas domain/SQL lulus 80 kasus dengan dua pengecualian bawaan. Typecheck, lint, unit, dan build Webpack lulus.

Tujuh tangkapan banding disimpan di `qa-screenshot/p14z3/`. A memakai tabel Bahan Baku yang sudah ada. B dan C menunjukkan isi aktual saat terima. D menunjukkan unit belum terdaftar. E menunjukkan harga bawaan setelah penambahan. Bingkai aplikasi, kartu dokumen dan foto, serta data fiktif berbeda dari mockup. Tes memeriksa lebar halaman pada 360 dan 1280 px.

Regresi PO, Faktur, Cek harga, dan Void mencakup 66 skenario di tiga proyek. Sebanyak 62 lulus pada putaran pertama. Satu tes WebKit filter Tanpa nota lulus saat diuji ulang bersama dua proyek Chromium dengan aktivasi keyboard dan cek hasil yang sama. Tiga skenario tanpa penyedia dilewati sesuai mode Contoh. Regresi pengisian harga Nota tanpa PO lulus ulang 3/3 pada build akhir.

CI P0g dibiarkan berjalan di runner bersama. Semua data dan tes P14z3 memakai Supabase jalur 1, dan Playwright memakai satu worker. Tindak lanjut tampilan setelah simpan P14z2 diuji terpisah oleh PM pada main.
