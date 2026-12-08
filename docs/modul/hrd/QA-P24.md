# QA P24 — Sumber Dokumen fleksibel

Uji memakai data fiktif di Supabase lokal jalur 1. Mockup Sumber Dokumen dan Dokumen Karyawan dibuka di Playwright sebelum implementasi.

| Kriteria | Bukti lokal |
|---|---|
| Migrasi kategori, arsip, bawaan dan konfirmasi | Reset dari database kosong, 1.971 asersi SQL dalam 48 berkas. Enam kategori awal, FK, arsip, pindah kategori, publikasi bawaan, pengecualian, konfirmasi ulang dan batas listing diuji. |
| Akses per peran | SQL memeriksa Owner, Manager, HRD, penolakan Inventory, dan penolakan Crew membaca SPK karyawan lain. Edge lokal menguji tiga peran yang diizinkan, penolakan Inventory, link salah, dan sinkron lima Google Docs contoh. |
| Validasi Drive | Empat tes dengan fetch tiruan. Link umum, empat lapis, hitungan non-Docs, kategori melebihi 200, listing tak lengkap, jenis link, 403 dan 404. Browser menguji ringkasan berbasis kategori dan kategori nonaktif dilewati. |
| Template dan SPK | Tes unit sepuluh kolom dan kolom tak dikenal. SQL menguji kegagalan bila NIK kosong, tanggal Indonesia, larangan 16 digit di template, versi sah tetap aktif, identitas klien diabaikan dan isi tanda tangan terisi oleh server. |
| Daftar dan pratinjau | Playwright memakai TabelCK, filter bersama, ikon mata, pagination bersyarat, Uji link, satu dialog hasil sinkron, serta pengaturan kategori dan dokumen. |

## Regresi dan tampilan

- Typecheck, lint, unit, dan build ekspor statis Webpack lulus. Pemeriksaan tipe Edge terpisah juga lulus.
- P24 lulus di Chromium 360, Chromium 1280 dan WebKit 360. Regresi P15b dan P22 serta akses/area lulus di Chromium 360 dan 1280. Dua kasus untuk konfigurasi URL aplikasi lama kosong dilewati karena build memakai URL contoh.
- Sumber dokumen dibuka berdampingan dengan Supplier di dua lebar. Tepi judul, pencarian, dan tabel sejajar dalam toleransi 2 px pada kedua menu. Pagination berasal dari tabel bersama dan disembunyikan pada fixture di bawah batas.

## Tangkapan layar terang

- Sumber dokumen [360](qa-screenshot/p24/sumber-dokumen-360.png) · [1280](qa-screenshot/p24/sumber-dokumen-1280.png)
- Uji link [360](qa-screenshot/p24/uji-link-360.png) · [1280](qa-screenshot/p24/uji-link-1280.png)
- Hasil sinkron [360](qa-screenshot/p24/hasil-sinkron-360.png) · [1280](qa-screenshot/p24/hasil-sinkron-1280.png)
- Dokumen [360](qa-screenshot/p24/dokumen-360.png) · [1280](qa-screenshot/p24/dokumen-1280.png)
- Pratinjau [360](qa-screenshot/p24/pratinjau-360.png) · [1280](qa-screenshot/p24/pratinjau-1280.png)

- Pratinjau Template [360](qa-screenshot/p24/template-360.png) · [1280](qa-screenshot/p24/template-1280.png)
- Beranda karyawan [360](qa-screenshot/p24/beranda-360.png) · [1280](qa-screenshot/p24/beranda-1280.png)
- Panduan [360](qa-screenshot/p24/panduan-360.png) · [1280](qa-screenshot/p24/panduan-1280.png)
- Tanda tangan SPK [360](qa-screenshot/p24/spk-360.png) · [1280](qa-screenshot/p24/spk-1280.png)

Mockup memakai lebih banyak baris contoh. Tangkapan aplikasi mempertahankan kerangka Head Office, kartu tabel HRD pada HP, dan kontrol design system yang sama dengan daftar lain.

## Belum terbukti

Drive sungguhan dengan akun robot, lingkungan Staging, iPhone fisik dan pencetakan dengan printer fisik. Tampilan dan catatan pembukaan KTP pada salinan SPK Head Office dicatat sebagai pekerjaan terpisah sesuai keputusan lingkup PM.
