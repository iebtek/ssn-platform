# QA P15e — Pendaftaran dan impor HRD

| Kriteria | Bukti |
| --- | --- |
| Hubungkan akunmu | Kartu login dua kolom dan panel maskot di 1280, satu kolom di 360. Memilih outlet lain menghapus pilihan nama. Pendaftar mengirim nama yang dipilih, melihat status menunggu, lalu mendapat akses Crew setelah HRD menyetujui. pgTAP memastikan hanya ID dan nama yang dikirim ke pendaftar, dengan batas outlet, status dan Gmail. |
| Daftar baru | Urutan Data kerja, Data diri, Rekening, Foto. Bulatan, garis, tanda selesai, dan Gmail tersamar diperiksa di layar. Tes mengisi tanggal bergabung dan mengukur bilah pada dasar viewport serta kesamaan lebar dokumen dan viewport di Data kerja dan Data diri. Alur mencakup unggah dua foto, persetujuan HRD dan pemeriksaan data sendiri. |
| Validasi | Unit menguji semua format dan batas tanggal. Browser memeriksa tanggal bergabung wajib, pesan NIK, HP, kode pos dan umur, daftar kota berubah mengikuti provinsi, serta validasi HP di Ajukan perubahan. pgTAP memeriksa format, NIK yang telah dipakai, penyimpanan tanggal bergabung, normalisasi nomor HP, dan nilai arsip yang tetap tersimpan. |
| No. KK dan impor | pgTAP memeriksa kolom sudah hilang dan peran web ditolak untuk impor. Browser memeriksa Management tidak melihat tombol Impor. Unit alat impor membuat workbook tiruan pada saat tes, memeriksa bahwa No. KK dilewati, nol awal tetap ada, dan ringkasan hanya memuat hitungan. |
| Tombol bawah | Salinan SPK memakai BilahAksi. Regresi komunikasi menguji salinan, alur SPK dan onboarding. Status menunggu menempatkan Segarkan status dan Keluar di dalam kartu. |

## Tangkapan banding

| Layar | HP terang | Laptop terang |
| --- | --- | --- |
| Hubungkan akunmu | [360](qa-screenshot/p15e/banding-hubung-360-terang.png) | [1280](qa-screenshot/p15e/banding-hubung-1280-terang.png) |
| Data kerja | [360](qa-screenshot/p15e/banding-baru-kerja-360-terang.png) | [1280](qa-screenshot/p15e/banding-baru-kerja-1280-terang.png) |
| Data diri | [360](qa-screenshot/p15e/banding-baru-diri-360-terang.png) | [1280](qa-screenshot/p15e/banding-baru-diri-1280-terang.png) |
| Rekening | [360](qa-screenshot/p15e/banding-baru-rekening-360-terang.png) | [1280](qa-screenshot/p15e/banding-baru-rekening-1280-terang.png) |
| Foto | [360](qa-screenshot/p15e/banding-baru-foto-360-terang.png) | [1280](qa-screenshot/p15e/banding-baru-foto-1280-terang.png) |

Panel mockup `#baru` memperlihatkan workspace, Data kerja, dan potongan Data diri. Aplikasi memakai kartu login karena pendaftar belum punya akses menu. Pada Rekening dan Foto, gambar kiri menjadi acuan penunjuk langkah, sedangkan aplikasi memakai isian P15d. Semua isian aplikasi dalam tangkapan memakai data fiktif. Cuplikan panjang diambil dengan viewport yang cukup tinggi untuk memperlihatkan semua isian. Posisi bilah diuji terpisah pada viewport 900 px. Tangkapan Chromium bisa dibuat kembali dengan `P15E_GAMBAR=1` pada spes P15a.

## Cakupan verifikasi

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, build via `pnpm jalur build`, dan tes CLI workbook tiruan.
- Uji database lokal lewat `pnpm jalur test-db` setelah migrasi dari awal. pgTAP lulus 1.435 pemeriksaan dalam 35 berkas. Seed CK tambahan berhenti pada izin peran pembelian. Tes HRD memasang data uji sendiri.
- Chromium 360/1280 dan WebKit 360, satu worker. 24 tes lulus pada spes `p15a-hrd`, `p15b-hrd-komunikasi`, dan `bersama-komponen`. Enam kasus pendaftaran juga lulus saat diulang sesudah penyesuaian penunjuk langkah.
- Login Google sungguhan, perangkat iPhone fisik, dan impor master asli di Staging/Prod belum diuji.
