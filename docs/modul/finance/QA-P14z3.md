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

## Integrasi dengan f223068

| Skenario | Bukti lokal |
| --- | --- |
| Konversi dan simpan | Dari 10 kg = 158 butir, harga PO Rp15.800/kg tetap tampil. Setelah tambah ikat, harga Serai Rp14.000/kg dan total Rp280.000. Simpan menghapus pesan tambah satuan, menampilkan satu pesan Siap dibayar, dan membuka aksi Lihat Faktur. |
| Ubah, Batal, simpan ulang | Edit harga menjadi Rp26.000/kg menaikkan total ke Rp288.000 dan menghapus pesan simpan lama. Lanjut mengubah mempertahankan isian. Buang memulihkan Rp280.000 dan alasan tersimpan. Simpan ulang menampilkan satu pesan perubahan dan Lihat Faktur membawa ke Faktur yang sama. Membuka kembali Cek harga menampilkan Rp288.000. |
| Menunggu Inventory | PO butir diterima sebagai 3 kg dengan isi aktual 24 butir. Simpan menampilkan satu pesan menunggu dan total Rp24.000, dengan aksi cek harga tetap tersedia. Setelah Inventory mengonfirmasi 2 kg tambahan, Owner membuka kembali Cek harga dan melihat Rp84.000 serta aksi Lihat Faktur. |

Tangkapan terang 360 dan 1280 px ada di `qa-screenshot/p14z3/` dengan nama `sesudah-simpan-*`, `sesudah-simpan-ulang-*`, dan `menunggu-inventory-*`. Cara menjalankan uji Owner di browser lokal ada di DEV-P14z3. CI dan Staging tetap ditangani PM.

Playwright lulus **36/36** pada Chromium 360, Chromium 1280, dan WebKit 360 dengan satu worker. Cakupan mencakup seluruh spec P14z, P14z2, dan P14z3. Typecheck, lint, unit, dan build Webpack hasil merge lulus.

Seluruh **1.561 asersi SQL** lulus di database bersih jalur 1. Putaran awal pada database yang dipakai berulang menemukan satu hitungan P13e terpengaruh dokumen fixture lama. Pengulangan memakai stack lokal baru pada port yang sama untuk menjaga data uji Owner. Kedua stack sudah dimatikan.

## Diagnosis WebKit CI 47623583746

| Pengujian jalur 1 | Hasil |
| --- | --- |
| P14z3 sebelum revisi, WebKit 360, tiga ulangan | 6/6 lulus tanpa penundaan. |
| Build main `f223068`, WebKit 360, DB jalur 1 yang sama | 2/2 lulus tanpa penundaan. |
| Build main, satu permintaan ditahan 6 detik per skenario | 0/2. Kedua tes mereproduksi “Memuat dokumen…” dengan locator yang sama seperti CI. Permintaan yang ditahan adalah baris PO untuk P11o dan saldo bahan saat buka Ubah untuk P3. |
| Build P14z3 dengan tes yang menunggu layar siap, penundaan yang sama | 2/2 lulus, termasuk alur Inventori setelah penjualan. |

Penundaan hanya dipakai pada salinan sementara untuk diagnosis. Temuan mengonfirmasi bahwa asersi awal dapat habis waktu sebelum dua layar siap, termasuk pada kode main. Semula tidak ada trace CI untuk menentukan aksi persis yang tertunda pada retry P11o. Uji lokal terpisah memang melihat pencarian Inventori kosong setelah pengisian lama, sehingga skenario yang sama memakai helper pengetikan yang sudah ada.

Hasil akhir tanpa penundaan lulus **6/6** di WebKit 360 (tiga ulangan per skenario, satu worker) dan **2/2** di Chromium 360. Typecheck, lint, unit, dan build Webpack lulus. Putaran diagnosis ini mengubah tes dan catatan saja, jadi bukti memakai log dan snapshot kegagalan. CI setelah push, Staging, dan iPhone fisik belum diverifikasi.
