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

- Build, TypeScript, dan lint lulus. Unit domain mencatat 313 lulus dan dua dilewati, dengan satu worker. Cakupan baris domain 93,41%. Tes impor CK tetap memeriksa ambang 90% dan memakai batas eksplisit 30 detik.
- Suite SQL lengkap lulus 1.241 cek dari 33 berkas, termasuk 73 cek P15a dan matriks Crew dan pendaftar pada tes undangan.
- Playwright diuji dengan satu worker di Chromium 360, Chromium 1280, dan WebKit 360. Putaran delapan spes mencatat 124 lulus. Tiga cek Pengguna awal gagal karena token sudah dimusnahkan browser saat logout. Ketiganya lulus setelah tes memakai token sesi terpisah, dengan respons `AKSES_DICABUT` dan pesan pencabutan di browser tetap diperiksa. Uji ulang Absen dengan alamat build juga lulus di ketiga proyek.
- Build tanpa alamat Apps Script juga lulus. Ketiga proyek memastikan tombol Absen nonaktif dan tidak membuka tautan.
- Tersedia 18 tangkapan banding dari Chromium. Jarak dan kontrol daftar mengikuti komponen CK dan masih terlihat berbeda dari mockup pada beberapa layar, termasuk lebar bilah cari HP dan posisi tombol di dialog.
- Suite Playwright seluruh repo dijalankan melalui CI cabang sesuai arahan PM. Penyesuaian regresi yang langsung berasal dari M0–M1 tercatat di DEV.
- Kebijakan foto privat diuji dengan objek fiktif di SQL. Pengunggahan berkas ke layanan penyimpanan dan login Google sungguhan belum diuji di Staging.
