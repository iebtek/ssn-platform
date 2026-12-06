# QA P14c-3 — Pengiriman Wallet

Pengujian memakai Supabase jalur 3, data fiktif, dan Wallet tiruan di loopback.

| Kriteria | Bukti |
| --- | --- |
| Kiriman Wallet | Tes HTTP memeriksa satu item Transfer unpaired, akun contoh bertipe kartu kredit, kategori Supplier, IDR negatif, waktu UTC, dan catatan lengkap. Payload tidak memuat label, penerima, atau lampiran. |
| Balapan dan respons putus | `node scripts/ck/uji-bersamaan.mjs supabase_db_ssn-ck-jalur-3` lulus. Dua koneksi database memperebutkan satu klaim. Wallet tiruan menyimpan record lalu memutus respons. Pekerja berikutnya menemukan ID melalui GET dan jumlah record tetap satu untuk pembayaran itu. Uji Faktur bersamaan yang sudah ada tetap lulus. pgTAP memeriksa pemasangan cron dan permintaan antrean saat token disimpan. |
| Penundaan dan sambungan | Klon uji membuktikan 401 menghentikan antrean, token baru melanjutkan pembayaran sesuai urutan tanggal, dan 429/500 berakhir setelah batas retry. Tes HTTP memeriksa timeout, kategori hilang, header batas, respons ambigu, dan kegagalan pencocokan. |
| Keamanan token dan aksi | 1.679 pgTAP lulus. Akses baca token dan hasil mutasi pekerja ditolak untuk browser. Finance dapat Coba lagi. Purchasing dan Inventory ditolak. Coba lagi menyimpan penanda pencocokan sebelum POST. Tes Edge memakai HTTP Wallet tiruan dan RPC server tiruan. Route menolak pemicu tanpa otorisasi dan hanya mengembalikan jumlah pekerjaan. |
| Laporan | Tes peran Owner dan Manager memeriksa tombol dan penjadwalan ulang. Purchasing melihat pembayaran tanpa tombol. Tautan bernomor membuka pembayaran yang tepat, termasuk tanggal di luar bulan ini. |
| Faktur Lunas | Status yang tampil berubah mengikuti hasil pembacaan Wallet. |
| Pembayaran Supplier dan Pengaturan Wallet | Tampilan Terputus memuat tanggal, penjelasan, serta jalur penyambungan ulang. |
| Supplier | Tes regresi form metode dan termin. Daftar kategori memakai nama yang tersedia dari database, dengan pilihan bawaan. |

Reset lokal menerapkan seluruh migrasi. Seed CK opsional sesudah reset berhenti karena fixture lama memakai Inventory untuk PO. Tes Finance memakai fixture sendiri. CI cabang dan Staging ditangani PM. Fungsi teruji melalui handler lokal dengan jaringan tiruan, klon PostgreSQL, dan browser. Deployment Edge di Supabase terkelola serta perilaku Wallet asli belum diverifikasi.

## Bukti layar

| Layar | HP 360 | Laptop 1280 |
| --- | --- | --- |
| 6 · Detail Faktur Lunas | [360](qa-screenshot/p14c-3/06-faktur-lunas-360.png) | [1280](qa-screenshot/p14c-3/06-faktur-lunas-1280.png) |
| 11 · Laporan Pembayaran | [360](qa-screenshot/p14c-3/11-laporan-360.png) | [1280](qa-screenshot/p14c-3/11-laporan-1280.png) |
| 12 · Kategori Wallet Supplier | [360](qa-screenshot/p14c-3/12-kategori-supplier-360.png) | [1280](qa-screenshot/p14c-3/12-kategori-supplier-1280.png) |
| 13 · Pengaturan Wallet | [360](qa-screenshot/p14c-3/13-pengaturan-360.png) | [1280](qa-screenshot/p14c-3/13-pengaturan-1280.png) |
| Pembayaran Supplier · peringatan Wallet | [360](qa-screenshot/p14c-3/pembayaran-supplier-360.png) | [1280](qa-screenshot/p14c-3/pembayaran-supplier-1280.png) |

Typecheck, lint, unit, dan build lulus. Playwright memakai satu worker di Chromium 360, Chromium 1280, dan WebKit 360. Tes HTTP/Edge dijalankan sekali. Regresi P14c-1 lulus 15/15. P14c-2 dan P14c-3 lulus 40 pemeriksaan pada hasil akhir tiap kasus. Tes kategori diulang setelah pemilih teks awal ikut membaca ikon dropdown. Intersep Faktur kini hanya menangkap data dokumen dan ditutup setelah permintaan yang masih berjalan selesai.
