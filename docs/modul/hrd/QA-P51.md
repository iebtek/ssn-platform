# QA P51 · Freelance

## Kriteria brief

| Kriteria | Hasil |
|---|---|
| Registri dan pengiriman shift | Lulus. Dua transaksi registri fiktif tumpang tindih di jalur 2. Satu berhasil dan satu ditolak. Kiriman shift dengan UUID sama mengembalikan kejadian yang sama. Shift yang selesai dapat diikuti shift baru. |
| Hak Crew dan bukti foto | Lulus. Crew mencari lintas Outlet, dengan status dan jam shift dari Outlet kerja sendiri. Nomor pembayaran dan daftar Finance tertutup untuk Crew. Bukti dapat dibaca HRD dan akun pengunggah yang sah. |
| Nominal dan peringatan | Lulus. 07.55–16.00 menghasilkan Rp44.500. Tes mencakup pembulatan di titik tengah, kurang dari 1 jam, lewat 12 jam, dan jam pulang kosong. |
| Kamera, hasil, dan offline | Lulus di browser dengan kamera/GPS tiruan. Pendaftaran menuju selfie subjek. Masuk dan pulang menghasilkan satu konfirmasi tanpa baris Pulang. Dua selfie offline tersinkron berurutan dan shift menjadi Menunggu HRD. |
| Putusan HRD dan P57 | Lulus di SQL dengan hasil pemeriksaan P48 fiktif. Jam pulang kosong, foto belum OK, dan data bayar belum lengkap menahan persetujuan. Penolakan menyimpan catatan dan identitas pemeriksa. Satu shift disetujui muncul sekali di daftar Finance dengan nominal dan Outlet kerja yang sama. Pada browser, HRD menyaring hasil, tertahan sebelum foto OK, dan bisa menolak dengan alasan. |
| Tampilan 360 dan 1280 | Lulus. Tabel Crew dan HRD memakai TabelCK, status di kolom kedua dan aksi di kanan. Nama Crew tetap beku saat tabel digeser. Pagination muncul pada 26 hasil dan hilang pada satu hasil. Posisi kiri judul, pencarian dan tabel, lebar pencarian, serta jarak pagination ke dasar kartu Crew berbeda maksimal 2 px dari Supplier. Tautan Kembali menambah satu baris di atas judul. |

## Bukti layar

- Daftar Crew `fl1` [360 px](qa-screenshot/p51/fl1-360.png) · [1280 px](qa-screenshot/p51/fl1-1280.png)
- Formulir `fl1b` [360 px](qa-screenshot/p51/fl1b-360.png) · [1280 px](qa-screenshot/p51/fl1b-1280.png)
- Hasil absen `fl2` [360 px](qa-screenshot/p51/fl2-360.png) · [1280 px](qa-screenshot/p51/fl2-1280.png)
- Daftar HRD `freelance` [360 px](qa-screenshot/p51/freelance-360.png) · [1280 px](qa-screenshot/p51/freelance-1280.png)

## Tes lokal

- 13 tes SQL registri dan 35 tes SQL shift lulus. Migrasi baru diterapkan langsung ke Supabase lokal jalur 2. Cadangan lokal menyimpan nomor migrasi P46 lama, sehingga rangkaian migrasi dari database kosong belum diuji lokal.
- 92 uji Playwright lulus di Chromium 360, Chromium 1280, dan WebKit 360. Termasuk 15 skenario P51 dan tes penjaga bilah serta keseragaman tabel. Ada 34 tes penjaga yang memang dilewati di WebKit.
- Typecheck, lint, tes repo, dan build lulus. Vitest 375 lulus dan 2 dilewati. Lint memberi dua peringatan lama pada skrip mockup.
- Persetujuan dari awal melalui layar Periksa foto menunggu P48. Bukti transfer, status dibayar lewat transaksi, dan Wallet menunggu P57. Retensi menunggu P54. Kamera, GPS dan mode offline di HP fisik, data Sheet asli, serta Staging belum diuji.

## Cara uji Owner

1. Di HP sebagai Crew, buka **Absen → Freelance**, daftar dengan data fiktif, lalu coba masukkan nomor yang sama dengan format berbeda. Pesan **Nomor sudah terdaftar** muncul pada isian terkait.
2. Cari subjek yang terdaftar. Ambil selfie subjek saat masuk dan pulang. Periksa hasil **Menunggu HRD** setelah pulang.
3. Di laptop sebagai HRD, buka **Freelance**. Saring Outlet dan status. Coba Setujui sebelum kedua foto OK. Setelah P48 tersambung, periksa kedua foto di sana, lalu kembali dan cek status **Menunggu pembayaran** beserta nominal.
