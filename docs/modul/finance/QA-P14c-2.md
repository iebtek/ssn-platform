# QA P14c-2

Supabase lokal `ssn-ck-jalur-3`, satu worker Playwright. Data pembayaran, supplier, dan foto uji fiktif. Typecheck, lint, unit, dan build lulus. Keenam tes P14c-2 lulus di tiga proyek (18/18, tanpa retry): Chromium 360, Chromium 1280, dan WebKit 360.

| Kriteria | Bukti |
| --- | --- |
| Termin dan jatuh tempo | Tes domain mencakup Tunai, lintas bulan, dan jumlah/total sampai besok. pgTAP memeriksa termin bawaan, Faktur draf dan final, serta perubahan termin setelah final. |
| Kartu Jatuh tempo | Playwright memakai empat Faktur siap bayar dan memeriksa satu lewat, satu hari ini, satu besok, serta mengecualikan lusa dari total. |
| Supplier | Playwright mengubah Tunai ke 3 hari, memfilter metode kosong, menolak Transfer tanpa isian dan QRIS tanpa foto, mengunggah dan membuka foto contoh, serta membaca riwayat. pgTAP menguji validasi serta izin. |
| Daftar Faktur | Playwright memastikan kolom Jatuh tempo tersembunyi pada awal dan menampilkan Hari ini setelah dipilih. |
| Izin Laporan | pgTAP membuktikan empat peran membaca, Purchasing dapat membaca bukti yang sudah terpakai dan ditolak saat bayar/unggah, Inventory ditolak RPC dan tabel. Izin bukti dari detail Faktur tetap mengikuti P14c-1. |
| Laporan | Playwright memeriksa metode aktual, filter, tombol ulang nonaktif, tautan bukti, dan tampilan baca saja untuk Purchasing. |
| Pengaturan Wallet | Playwright memeriksa tiga status dan simpan centang akun memakai respons uji. pgTAP membuktikan izin Owner, isi disimpan melalui Vault, nilai tidak keluar lewat RPC baca, serta putus sambungan. |
| Seluruh database | `SSN_JALUR=3 pnpm jalur test-db` lulus 1.648 pemeriksaan. Reset menerapkan seluruh migrasi. Seed CK opsional sesudah reset berhenti pada PO karena fixture lama memakai peran Inventory. Tes memakai fixture sendiri. |

Tangkapan memakai mockup v5 dan aplikasi asli pada 360 dan 1280 px di mode terang dan gelap. Tinjauan visual Owner di Staging, akses dari perangkat fisik, dan sambungan Wallet sungguhan belum diuji. P14c-3 menangani sambungan dan pengiriman nyata.

## Tangkapan per layar

Setiap berkas memasangkan mockup Owner di kiri dan aplikasi di kanan. Pada form panjang, kanvas diperpanjang dengan lebar perangkat yang sama agar bagian yang biasanya perlu digulir ikut terlihat.

| Layar mockup | 360 px | 1280 px |
| --- | --- | --- |
| 1/2 · Kartu Jatuh tempo | [Terang](qa-screenshot/p14c-2/banding-2-360-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-2-360-gelap.png) | [Terang](qa-screenshot/p14c-2/banding-1-1280-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-1-1280-gelap.png) |
| 10 · Kolom Jatuh tempo | [Terang](qa-screenshot/p14c-2/banding-10-360-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-10-360-gelap.png) | [Terang](qa-screenshot/p14c-2/banding-10-1280-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-10-1280-gelap.png) |
| 11 · Laporan Pembayaran | [Terang](qa-screenshot/p14c-2/banding-11-360-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-11-360-gelap.png) | [Terang](qa-screenshot/p14c-2/banding-11-1280-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-11-1280-gelap.png) |
| 12 · Supplier | [Terang](qa-screenshot/p14c-2/banding-12-360-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-12-360-gelap.png) | [Terang](qa-screenshot/p14c-2/banding-12-1280-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-12-1280-gelap.png) |
| 13 · Pengaturan Wallet | [Terang](qa-screenshot/p14c-2/banding-13-360-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-13-360-gelap.png) | [Terang](qa-screenshot/p14c-2/banding-13-1280-terang.png) · [Gelap](qa-screenshot/p14c-2/banding-13-1280-gelap.png) |

Perbandingan memperlihatkan perbedaan pada bingkai aplikasi dan isi demo. Supplier tetap memakai form CK dengan kolom telepon, alamat, dan keterangan. Foto QRIS dibuka dari tombol lampiran. Di HP, tabel Laporan mengikuti pola gulir mendatar di dalam kartu. Layar 1/2 dinilai pada kartu Jatuh tempo. Tampilan di sekelilingnya mengikuti halaman P14c-1.

## Perbaikan Vault untuk CI

- GitHub Actions run [47697168652](https://github.com/iebtek/ssn-platform/actions/runs/47697168652) gagal di `uji-bersamaan.mjs`. Reproduksi lokal pada jalur 3 memberi galat yang sama. Skrip membuat database dari `template0` dan hanya menyalin skema dasar Auth dan Storage. Migrasi Wallet kini membuat skema `vault` bila belum ada sebelum memasang ekstensi `supabase_vault`. Kedua perintah melewati objek yang sudah ada.
- `node scripts/ck/uji-bersamaan.mjs supabase_db_ssn-ck-jalur-3` lulus setelah perbaikan. Dua Faktur yang ditulis bersamaan menaikkan saldo dari 70 ke 75. Skrip dan asersi CI tetap sama.
- Seluruh 1.648 pgTAP lulus. Pengujian tambahan menjalankan 13 asersi Wallet yang sama di klon `template0` dengan Vault yang baru dipasang. Token uji tersimpan terenkripsi, akses baca Vault ditolak, RPC baca Owner hanya mengembalikan status dan pengaturan akun, dan Putuskan menghapus token.
- Verifikasi perbaikan ini dilakukan lokal. CI ulang, Staging, dan Prod belum dijalankan.
