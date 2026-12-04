# QA P15a — Akun Team Outlet dan Data Karyawan

Pengujian memakai Supabase lokal jalur 3 dan data fiktif.

| Lingkup | Bukti |
| --- | --- |
| Skema, bucket, serta larangan akses langsung | `p15a_skema.test.sql` |
| Pendaftar, kandidat, Manager baca saja, akun Crew, audit rahasia, riwayat dan token setelah resign | `p15a_akses.test.sql` |
| Parser judul baris keempat, tanggal Sheet, ID dan email bermasalah | `karyawan-impor.test.ts` |
| Alur masuk dan pendaftaran, persetujuan dan hubungkan akun, pindah outlet, Data diri, blokir menu lain, resign dan pratinjau impor | `p15a-hrd.spec.ts` |
| Impor server sekali dan aktivasi akun | `p15a_akses.test.sql`. Tes browser mencegat hasil impor agar penguncian global tidak berbenturan antarproyek. |

Google sungguhan, deployment Staging, iPhone fisik, dan tautan Absen Apps Script sungguhan belum diuji. Alur masuk browser memakai token yang diterbitkan Auth lokal. Layar pendaftar hanya memakai lokasi dan data pengajuan fiktif.

## Tangkapan banding

Mockup owner berada di kiri, aplikasi lokal di kanan. Keduanya memakai data contoh. Pilihan nama diganti isian nama lengkap sesuai keputusan PM. Export dan Tambah karyawan ditunda. Bilah pencarian, pagination, dan lencana mengikuti komponen CK. Kartu Beranda mengikuti lingkup M1, dengan slot P15b masih kosong.

| Layar | 360 | 1280 |
| --- | --- | --- |
| Masuk | [Banding](qa-screenshot/p15a/banding-masuk-360-terang.png) | [Banding](qa-screenshot/p15a/banding-masuk-1280-terang.png) |
| Hubungkan akun | [Banding](qa-screenshot/p15a/banding-hubung-360-terang.png) | [Banding](qa-screenshot/p15a/banding-hubung-1280-terang.png) |
| Daftar karyawan baru | [Banding](qa-screenshot/p15a/banding-baru-360-terang.png) | [Banding](qa-screenshot/p15a/banding-baru-1280-terang.png) |
| Beranda Team Outlet | [Banding](qa-screenshot/p15a/banding-berandaA-360-terang.png) | [Banding](qa-screenshot/p15a/banding-berandaA-1280-terang.png) |
| Data diri | [Banding](qa-screenshot/p15a/banding-diri-360-terang.png) | [Banding](qa-screenshot/p15a/banding-diri-1280-terang.png) |
| Data Karyawan | [Banding](qa-screenshot/p15a/banding-daftarkar-360-terang.png) | [Banding](qa-screenshot/p15a/banding-daftarkar-1280-terang.png) |
| Detail karyawan | [Banding](qa-screenshot/p15a/banding-detkar-360-terang.png) | [Banding](qa-screenshot/p15a/banding-detkar-1280-terang.png) |
| Persetujuan | [Banding](qa-screenshot/p15a/banding-setuju-360-terang.png) | [Banding](qa-screenshot/p15a/banding-setuju-1280-terang.png) |
| Resign | [Banding](qa-screenshot/p15a/banding-resign-360-terang.png) | [Banding](qa-screenshot/p15a/banding-resign-1280-terang.png) |

## Hasil dan batas verifikasi

- Build, TypeScript, dan lint lulus. Tes domain lulus dengan satu worker, beserta pemeriksaan cakupan. Putaran unit paralel sempat kehabisan waktu pada tes impor CK lama saat laptop sedang berat.
- Spec P15a mencatat 12 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Tersedia 18 tangkapan banding. Jarak dan kontrol daftar mengikuti komponen CK yang terpasang dan masih terlihat berbeda dari mockup pada beberapa layar, termasuk lebar bilah cari HP dan posisi tombol di dialog.
- Kedua berkas SQL P15a lulus, total 73 cek. Suite SQL lengkap memuat 1.069 cek dengan empat kegagalan yang tersisa di `supabase/tests/undangan.test.sql`. Fixture itu menambah semua peran tanpa data karyawan dan mengharapkan akun crew tanpa relasi karyawan memperoleh peran serta dapat membaca profil. Dua asersi lain masih menetapkan jumlah enam peran.
- Suite Playwright repo belum dijalankan. Spes lama `area`, `akses`, `gaya`, `p1d`, dan `p9b-aktivitas-sesi` masih memuat ekspektasi pintu masuk, nama Team Outlet, atau judul login lama. Penyesuaiannya menunggu izin wilayah PM.
- Kebijakan foto privat diuji dengan objek fiktif di SQL. Pengunggahan berkas ke layanan penyimpanan dan login Google sungguhan belum diuji di Staging.
