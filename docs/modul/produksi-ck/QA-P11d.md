# QA P11d · Rencana, Log, dan Gagal QC

Supabase lokal `ssn-ck-jalur-2` dengan data fiktif. Chromium 360 dan 1280 memakai aplikasi hasil build dan transaksi asli ke database lokal.

- Reset database lokal menjalankan ulang semua migrasi. Seluruh pgTAP lulus 767/767 dalam 22 berkas.
- Setelah rebase ke P10i yang sudah memuat P11c, regresi Chromium 360/1280 lulus 30/30 dan skenario inti WebKit 360 lulus 3/3. Putaran sebelumnya lulus 44/44, termasuk matriks input angka dan keseragaman daftar.
- Typecheck, lint, tes unit, dan build lulus. Ada satu peringatan lint lama pada impor yang belum dipakai di P8g3.

| Kriteria | Bukti |
| --- | --- |
| Rencana Draf, Simpan, dan Void sebagian | `p11d-produksi-db.spec.ts` dan P9y. PIC boleh kosong saat Draf serta wajib saat Simpan. Produk yang sudah dimasak tetap aktif. |
| Log dari Rencana, koreksi masak, Selesai dan Void | P11d memeriksa saldo bahan masak, hasil, varian dan bahan packing lewat REST sebelum dan sesudah Void. P9i juga memeriksa hasil sampingan. |
| Gagal QC dan foto | P11d memeriksa bahwa catatan dan foto dibutuhkan, detail membuka foto dari penyimpanan privat, serta Stok Terbuang baca saja dengan tautan balik ke Log dari daftar dan rincian. |
| Koreksi tanggal packing | pgTAP memeriksa balik pada tanggal lama dan catat ulang pada tanggal baru, saldo setelah opname, dokumen QC lama dan penggantinya, foto, dan Void pada tanggal baru. |
| Stok minus dan Telat Input | P11d dan P9i memeriksa peringatan minus masak dan packing. P11d memeriksa pesan Telat Input saat simpan masak dan saldo opname tetap. pgTAP memeriksa perhitungan ulang saat koreksi atau Void. |
| Hak peran | P11d menjalankan alur Inventory di browser serta permintaan nyata dari Owner, Manager, dan HRD. Akses HRD ditolak. |
| Lebih dari standar | P9v memeriksa +875 g terpisah dari Waste di ringkasan dan cetak. P11d memeriksa nilai server pada Log selesai. |

## Regresi prototipe

- P8g1, P9i, P9m, P9v, P9x, P9y, P10a, pemeriksaan keseragaman daftar, dan matriks isian angka Rencana/Log dipindah ke data uji database.
- Kedua skenario P8b terang dan gelap memakai fixture database. Pemeriksaan lama tetap berjalan, termasuk bilah melekat, ukuran lencana dan ringkasan, urutan Tab, warna tabel, aksesibilitas, cetak A4 dan berbagi PDF melalui WhatsApp, dua kejadian packing, Foto QC serta Void. Tes juga memeriksa urutan simpan lewat RPC dan membaca data dari server. Kedua tema lulus di Chromium 360, Chromium 1280, dan WebKit 360 (6/6).
- Regresi setelah penggabungan P10i/P10j menghasilkan 61 lulus, satu kasus PIC WebKit gagal, dan satu tes kartu khusus HP dilewati di 1280. Tes PIC sekarang menunggu penghitung karakter kedua kolom sebelum Simpan. Uji ulang alur tersebut lulus 3/3 di ketiga proyek, sehingga seluruh 62 kasus yang berlaku lolos.
- Pada uji paralel lokal, dua pekerja P8b memilih tanggal kosong yang sama dan `ck_simpan_rencana` menolak tanggal ganda. Setiap pekerja kini punya pasangan tanggal sendiri. Skenario memilih tanggalnya secara eksplisit dan memeriksa respons simpan, pesan berhasil, serta baris rencana pada tanggal tersebut. Pemeriksaan penolakan tanggal ganda tetap berjalan. Skenario juga menunggu daftar selesai dimuat, pemeriksaan patokan opname selesai, dan dialog Void tertutup sebelum langkah berikutnya.
- `p11d-produksi-db.spec.ts` mencari rencana berdasarkan produk sebelum membukanya, sehingga pemeriksaan Void tetap berjalan ketika daftar punya lebih dari satu halaman. Setelah isi Catatan QC, kedua spec menunggu pesan validasi catatan hilang sebelum memeriksa foto wajib. Regresi P11d lulus 9/9 di Chromium 360, Chromium 1280, dan WebKit 360.
- P8b lulus 20/20 dengan `--repeat-each=5`, dua pekerja paralel, dan kedua tema di Chromium 360 serta WebKit 360. Typecheck, lint, dan unit lulus. Peringatan lint lama di P8g3 masih ada.

## Tangkapan terang

| Layar | 360 px | 1280 px |
| --- | --- | --- |
| Rencana | [360](qa-screenshot/p11d/rencana-360.png) | [1280](qa-screenshot/p11d/rencana-1280.png) |
| Packing dengan foto | [360](qa-screenshot/p11d/packing-360.png) | [1280](qa-screenshot/p11d/packing-1280.png) |
| Log selesai | [360](qa-screenshot/p11d/log-selesai-360.png) | [1280](qa-screenshot/p11d/log-selesai-1280.png) |
| Gagal QC di Stok Terbuang | [360](qa-screenshot/p11d/stok-terbuang-360.png) | [1280](qa-screenshot/p11d/stok-terbuang-1280.png) |

Belum diuji di HP fisik, dengan login Google sungguhan, atau di Staging. Tanggal mulai stok hari-H belum disetel.
