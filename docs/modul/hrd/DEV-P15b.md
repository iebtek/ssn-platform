# DEV P15b · Broadcast, Dokumen dan Onboarding

P15a `23740be` digabung ke `codex/p15b`. Skema awal P15b dipush di `e2d8fc2`. Keputusan PM tentang ID dan penyimpanan SPK diwujudkan di migrasi `20261205000600_hrd_spk_dan_bacaan_wajib.sql`.

- Broadcast mengambil daftar penerima aktif saat dikirim. Waktu baca, konfirmasi dan pengingat tercatat per penerima. Crew membuka pengingat berurutan di Team Outlet. Lampiran diakses lewat URL sementara dari bucket privat.
- `hrd.ada_wajib_belum_konfirmasi(karyawan text)` memakai ID lama P15a. Broadcast wajib dan versi konfirmasi Panduan yang berlaku diperiksa di database. Fungsi internal ini disiapkan untuk Absensi M4.
- Sinkron membaca blok terstruktur dari Google Docs, menyimpan gambar di bucket privat, dan membuat versi berdasarkan SHA-256. Perubahan kecil mempertahankan jejak konfirmasi. Perubahan penting meminta konfirmasi lagi. Saat deploy, workflow menyalin modul domain yang dipakai bersama ke direktori Edge karena runtime hanya memuat direktori fungsi.
- Onboarding membuat tujuh langkah saat pengajuan baru disetujui. Menu Onboarding pribadi muncul selama masih ada langkah yang belum selesai. SPV atau Wakil SPV mendapat Onboarding Tim sesuai outletnya. Beranda mengisi slot P15a dengan pengumuman wajib terbaru dan kartu progres.
- SPK memakai satu Template SPK terbit. RPC memeriksa centang baca, versi dan data yang ditampilkan, serta header, batas dimensi, penutup dan ukuran PNG. PNG hingga 200 KB disimpan dalam kolom `bytea` di baris SPK sehingga gambar, isi final, jam, akun, informasi perangkat, dan sidik tercatat dalam satu transaksi. Sidik dihitung server atas JSON final dan byte PNG. RPC salinan memakai identitas sesi dan penyimpanan langsung ditutup untuk pengguna. Karyawan dapat membuka salinan di Data diri dan memilih Cetak SPK untuk menyimpan PDF lewat dialog cetak.
- Komunikasi tersedia di menu Head Office. Dashboard mempertahankan susunan kartu P15a.
- Daftar Head Office memakai `TabelCK`, `BilahFilter` dan pagination CK. Kartu daftar HP mengikuti Data Karyawan P15a. Kotak masuk Pengumuman dan daftar kategori Panduan memakai pola mockup. Form memakai `kartuIsian` dan `BilahAksi`. Kartu progres mengambil gradien dari Beranda CK. SPK memakai `LembarCetak` dengan kepala HRD.

## K19 · Nama peran menurut konteks

Masuk mengarahkan pengguna ke HRD. Kebijakan Privasi menyebut Management sebagai pengelola undangan dan kontak perusahaan. Pada kotak masuk dan detail Pengumuman, pengirim dengan peran internal `owner` tampil sebagai Management. Daftar Broadcast dan Dokumen Head Office memakai kolom penerima atau sasaran, sehingga tidak menampilkan nama peran pengirim. Label peran global, Pengguna, cetakan, Penjualan, dan pesan database tetap memakai Owner. K19 tidak memerlukan migrasi.

## Sisa untuk PM

- Management membuat service account Google Cloud, mengaktifkan Drive API dan Docs API, lalu membagikan folder sumber sebagai **Pelihat** kepada akun tersebut. Susun subfolder Peraturan SN, SOP Outlet, SOP CK, Panduan aplikasi, dan Template. Terbitkan satu dokumen Template SPK dengan lima kolom isian dan tanda tangan HRD yang sudah tercetak.
- Simpan konfigurasi akun dan folder di rahasia Edge `DOKUMEN_AKUN_ROBOT_JSON` dan `DOKUMEN_FOLDER_ID`. Workflow Staging memakai `DOKUMEN_MODE=contoh` sampai Management menyiapkan folder.
- Jadwal `pg_cron` berjalan Minggu 23.00 UTC atau Senin 06.00 WIB. Isi Vault Staging `dokumen_project_url` dan `dokumen_cron_secret`, serta rahasia Edge `DOKUMEN_CRON_SECRET` dengan nilai yang sama seperti rahasia jadwal di Vault. Jadwal menunggu kedua setelan Vault sebelum mengirim permintaan. Workflow deploy berjalan setelah pemeriksaan tujuan Staging.
- Mockup menyediakan tautan Buka folder Drive. Sumber Drive pada implementasi dikonfigurasi di server dan Staging memakai fixture contoh. Layar menampilkan jadwal dan tombol Sinkron sekarang.
