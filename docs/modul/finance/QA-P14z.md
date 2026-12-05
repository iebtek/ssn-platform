# QA P14z — Cek harga di tabel dan Faktur tanpa nota

| Kriteria | Hasil lokal |
| --- | --- |
| Harga dipakai, selisih rupiah, dan Alasan | Tes unit mencakup harga bawaan, rupiah per baris, dan aturan alasan. Playwright memeriksa input tabel/kartu, perubahan rupiah, dan tanda Cek manual. Putaran akhir P14z, P14b, dan P14y lulus 30 skenario di Chromium 360/1280 dan WebKit 360 dengan satu worker. Tiga skenario tanpa penyedia dilewati di putaran mode Contoh. |
| Keputusan harga dan Siap dibayar | Playwright mencakup Setujui harga PO/Faktur, Simpan harga, Batal, dan edit ulang saat Siap dibayar. Tes SQL memeriksa audit, harga modal, penolakan Lunas, Inventory, dan peran di luar CK. |
| Faktur tanpa nota | SQL dan Playwright memeriksa alasan dan foto barang wajib, Faktur dari PO dengan harga sama langsung Siap dibayar, serta Faktur tanpa PO Perlu cek harga. Playwright memeriksa label, filter dan kartu per supplier. Tes Inventory memeriksa bahwa Harga Beli dan Total terkunci saat Ada nota, bisa diedit saat Tidak ada nota, lalu dikunci kembali dengan harga PO saat jenis bukti dikembalikan. Harga berbeda tanpa nota tersimpan dan memicu Perlu cek harga tanpa panggilan AI. SQL juga menguji Setujui mengembalikan harga PO. |
| Bilah menempel | Penjaga menemukan 23 rute dari impor BilahAksi. Sebanyak 44 pemeriksaan Chromium lulus pada putaran sebelumnya. Kedua pemeriksaan sisa di Pendaftar lulus setelah area gulir diperbaiki. Cek harga diuji di spec fitur. |
| Pemeriksaan proyek | Typecheck, lint dan unit lulus. Build Webpack lulus setelah Turbopack gagal membuka port internal di lingkungan lokal. Database jalur 1 dibuat ulang dengan nomor migrasi baru dan 1.437 asersi SQL lulus di 35 berkas. |
| Tangkapan banding | Sembilan gambar terang di `qa-screenshot/p14z/` mencakup layar 1–7 di 1280 px serta layar 4 dan 5 di 360 px. Layar 5 memakai acuan desktop karena mockup tidak menyediakan versi HP. Bingkai aplikasi, isi fixture, jarak, dan beberapa ikon masih berbeda dari mockup. |

Peran Finance belum tersedia pada dasar cabang ini. Tes penolakan di luar CK memakai HRD. P14z diuji dengan mode Contoh dan respons tiruan. Staging, pembacaan AI sungguhan, dan iPhone fisik belum diuji.

## Uji ulang setelah merge P15e

Database jalur 1 dibuat ulang dari kosong. Log pemasangan mencatat urutan `20261205000900_hrd_validasi_dan_hubungkan.sql`, `20261205001000_ck_nota_penyebab.sql`, lalu `20261205001100_ck_cek_harga_tanpa_nota.sql`. Seluruh 1.461 asersi SQL di 35 berkas lulus.

Typecheck, lint, unit, dan build Webpack lulus. Penjaga P14z lulus 46/46 di Chromium 360 dan 1280, termasuk Detail Data Karyawan, Pendaftar, serta Data Diri saat pengajuan perubahan.

Regresi Finance dan HRD lulus 51 skenario di Chromium 360/1280 dan WebKit 360, dengan tiga skenario tanpa penyedia dilewati karena mode Contoh. Putaran awal lulus 48 skenario. Tiga skenario pendaftaran berhenti di pemeriksaan tautan Absen karena alamat contoh CI belum dipasang pada build lokal. Ketiganya lulus saat diulang dengan konfigurasi CI, termasuk pengukuran bilah pada langkah Data kerja, Data diri, Rekening, dan Foto.

## Revisi tangkapan setelah tinjauan Owner

Isian Harga dipakai di tabel laptop mengikuti mockup dengan lebar 96 px dan rata kanan. Kolom mengikuti lebar isi. Isian HP memenuhi lebar kartu barang. Baris Total menampilkan angka tanpa awalan Rp, dengan Rp tetap dipakai untuk Selisih (Rp) dan ringkasan Total dipakai.

Tangkapan banding layar 1–7 diambil ulang. Layar 6 memakai foto kol fiktif hasil ImageGen dari `tests/fixtures/p14z-foto-barang.jpg`. Playwright menunggu foto barang selesai dimuat sebelum mengambil tangkapan.

Typecheck, lint, unit, dan build Webpack lulus. Playwright Finance lulus 30 skenario di Chromium 360/1280 dan WebKit 360, serta melewati tiga skenario tanpa penyedia di mode Contoh. Penjaga bilah lulus 46/46 di Chromium 360/1280.

### Warna Selisih (Rp)

Nilai turun dan “cocok” mengikuti token sukses, sedangkan nilai naik mengikuti token destruktif. Pemeriksaan browser mencakup nilai negatif di baris dan Total tabel serta kartu HP. Tangkapan banding layar 3 dan 6 diperbarui. Layar 4 menggunakan contoh selisih naik dan cocok, sehingga tidak terpengaruh.

Typecheck, lint, unit, dan build Webpack lulus. Playwright Finance lulus 30 skenario di Chromium 360/1280 dan WebKit 360. Tiga skenario tanpa penyedia dilewati di mode Contoh.

## Uji ulang setelah merge P15f

Database jalur 1 dibuat ulang dari kosong. Log pemasangan dan riwayat migrasi mencatat urutan `00900` HRD P15e, `01000` HRD P15f, `01100` penyebab baca nota, dan `01200` Cek harga tanpa nota. Kedua migrasi Finance identik byte demi byte dengan versi sebelum digeser. Seluruh 1.471 asersi SQL di 36 berkas lulus.

Typecheck, lint, unit, dan build Webpack lulus. Playwright Finance lulus 30 skenario di Chromium 360/1280 dan WebKit 360. Tiga skenario tanpa penyedia dilewati dalam mode Contoh. Penjaga bilah lulus 46/46 di Chromium 360/1280.

## Regresi penjaga Harga Produk

Kondisi CI `47520709357` direproduksi di jalur 1 dengan 60 bahan jual yang terurut sebelum fixture penjaga. Halaman pertama menampilkan 25 bahan, tombol halaman berikutnya aktif, dan input fixture baru terlihat setelah nama lengkapnya dicari. Penjaga sekarang mengisi Cari barang sebelum mengisi Harga Jual dan tetap memakai pengukuran bilah yang sama. Pengulangan `--repeat-each=5` lulus 5/5 di Chromium 360 dan 5/5 di Chromium 1280 pada katalog yang sama.

Dengan data ramai yang sama, seluruh penjaga bilah lulus 46/46 dan regresi Finance lulus 30 skenario di Chromium 360/1280 serta WebKit 360. Tiga skenario tanpa penyedia dilewati dalam mode Contoh. Typecheck, lint, unit, dan build Webpack lulus.
