# QA P8h3 — Stabilitas tes Daftar Stok

Jalur 3 dengan Storage lokal aktif untuk tes unggah foto. Reproduksi dan verifikasi memakai `pnpm jalur test --project=webkit-360 --repeat-each=20 --workers=3 tests/p5-stok.spec.ts tests/alur-stok.spec.ts`, tanpa retries.

## Sebelum perbaikan

- WebKit 360 lulus 73 dari 80 tes. Alur stok gagal 3 dari 20 kali. P5 alur stok gagal 4 dari 20 kali. Kedua skenario P5 lainnya lulus 40 dari 40.
- Pada kegagalan sel Terbuang di alur stok, snapshot menunjukkan Daftar Stok dan kolom rincian sudah tampil, tetapi Cari barang kosong. Skenario P5 juga sempat gagal dengan Cari barang atau isian pencarian pemilih kosong. Angka rekap RPC sudah benar sebelum pemeriksaan tabel, sehingga kegagalan ini terjadi sebelum baris yang tepat ditemukan.
- CI 46240899064 percobaan 1 berhenti ketika menunggu heading setelah klik Kembali dari Opname. Dalam satu pengulangan lokal alur stok, halaman masih berada di Opname dengan tautan Kembali setelah menunggu respons kartu stok. Di kode, tautan Kembali tersedia saat kerangka sedang dimuat dan dibuat lagi saat detail siap. Tes sekarang menunggu nomor dokumen sebagai penanda detail sudah dirender.

## Setelah perbaikan

| Putaran | Lulus | Waktu dinding |
| --- | ---: | ---: |
| Sebelum | 73/80 | 5 mnt 17 dtk |
| WebKit 360 pertama | 80/80 | 6 mnt 51 dtk |
| WebKit 360 kedua | 80/80 | 6 mnt 06 dtk |

Dua putaran sukses berlangsung berturut-turut dengan kode dan konfigurasi yang sama. Keduanya memakai tiga worker dan berbagi laptop dengan pekerjaan lain. Median *load average* satu menit pada laptop 8 core adalah 42,14 di putaran pertama dan 17,90 di putaran kedua. Angka ini menghitung antrean kerja sistem, termasuk proses yang menunggu I/O.

Typecheck, lint, unit test, dan build lokal lulus. `test:e2e:cepat` lulus 4/4 dengan pemeriksaan lebar halaman 360 px dan audit aksesibilitas lama.

## Durasi dan batas verifikasi

Versi awal dan revisi juga dijalankan dalam satu gelombang WebKit 360, lima pengulangan masing-masing dengan tiga worker. Revisi lulus 20/20 dan versi awal lulus 19/20. Durasi tipikal per spec dihitung dari jumlah median tiap skenario yang lulus.

| Spec | Awal | Revisi | Perubahan |
| --- | ---: | ---: | ---: |
| `alur-stok.spec.ts` | 8,01 dtk | 20,11 dtk | +151% |
| `p5-stok.spec.ts` | 29,43 dtk | 32,90 dtk | +11,8% |

Batas kenaikan 10% belum terpenuhi. Percobaan yang mengaktifkan tautan Kembali lebih awal belum memberikan bukti stabilitas yang sama, sehingga commit memakai versi yang menunggu respons dokumen dan sudah lulus dua putaran penuh. Safari di perangkat asli dan CI cabang belum diuji.
