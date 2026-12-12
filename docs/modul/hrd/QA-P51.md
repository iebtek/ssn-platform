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

## Revisi Owner 12 Des

- HRD mengisi jam pulang manual melalui dialog Freelance. SQL dan browser menguji jam sebelum masuk, jam melewati waktu server, alasan, penanda manual, nominal, dan audit. Tes browser dijalankan di Chromium 360, Chromium 1280, dan WebKit 360. Tes SQL juga memastikan Crew ditolak dan persetujuan tetap perlu dua foto.
- HRD menolak shift yang masih terbuka dengan alasan. Browser menunjukkan status Ditolak HRD. SQL membuktikan jam pulang tetap kosong, catatan tersimpan, dan Crew dapat membuka shift berikutnya.
- SQL menguji mulai dan pulang offline yang beririsan dengan shift yang telah selesai, termasuk lintas Outlet. Jam yang bertemu tepat di batas diterima. Pulang manual menjalani pemeriksaan irisan yang sama.
- SQL dan tes domain membuktikan awalan 62 dan 08 menghasilkan kunci duplikat yang sama untuk e-wallet. Tes rekening bank membuktikan nomor berawalan berbeda tetap dibedakan.
- Tes paralel membuka tiga koneksi PostgreSQL lokal. Dua koneksi terpantau menunggu transaksi pertama. Sesudah transaksi pertama selesai, RPC kedua ditolak dan penyisipan langsung ditolak indeks. Hasilnya tetap satu shift terbuka. Tes pembanding SQL dan TypeScript memeriksa 1.799, 1.800, 43.200, dan 43.201 detik serta shift 07.55–16.00.

## Bukti layar

- Daftar Crew `fl1` [360 px](qa-screenshot/p51/fl1-360.png) · [1280 px](qa-screenshot/p51/fl1-1280.png)
- Formulir `fl1b` [360 px](qa-screenshot/p51/fl1b-360.png) · [1280 px](qa-screenshot/p51/fl1b-1280.png)
- Hasil absen `fl2` [360 px](qa-screenshot/p51/fl2-360.png) · [1280 px](qa-screenshot/p51/fl2-1280.png)
- Daftar HRD `freelance` [360 px](qa-screenshot/p51/freelance-360.png) · [1280 px](qa-screenshot/p51/freelance-1280.png)

- Penanda pulang manual [360 px](qa-screenshot/p51/freelance-manual-360.png) · [1280 px](qa-screenshot/p51/freelance-manual-1280.png)

## Tes lokal

- 18 tes SQL registri dan 58 tes SQL shift lulus. Migrasi baru diterapkan langsung ke Supabase lokal jalur 2. Cadangan lokal menyimpan nomor migrasi P46 lama, sehingga rangkaian migrasi dari database kosong belum diuji lokal.
- Regresi 97 lulus di Chromium 360, Chromium 1280, dan WebKit 360, termasuk penjaga bilah dan keseragaman tabel. Sebanyak 38 cek dilewati sesuai profil. Lima cek terarah lulus ulang setelah penanda pulang manual ditambahkan di kolom Nama pada HP. Tes PostgreSQL lintas koneksi dan perbandingan nominal dijalankan sekali dari profil Chromium 360.
- Typecheck, lint, tes repo, dan build lulus. Vitest 376 lulus dan 2 dilewati. Lint memberi dua peringatan lama pada skrip mockup.
- Koreksi rekening lama dan penelusuran irisan pada data lama belum dikerjakan.
- Persetujuan dari awal melalui layar Periksa foto menunggu P48. Bukti transfer, status dibayar lewat transaksi, dan Wallet menunggu P57. Retensi menunggu P54. Kamera, GPS dan mode offline di HP fisik, data Sheet asli, serta Staging belum diuji.

## Cara uji Owner

1. Di HP sebagai Crew, buka **Absen → Freelance**, daftar dengan data fiktif, lalu coba masukkan nomor yang sama dengan format berbeda. Pesan **Nomor sudah terdaftar** muncul pada isian terkait.
2. Cari subjek yang terdaftar. Ambil selfie subjek saat masuk dan pulang. Periksa hasil **Menunggu HRD** setelah pulang.
3. Di laptop sebagai HRD, buka **Freelance**. Di shift fiktif yang masih berjalan, pilih **Isi jam pulang** atau **Tolak**, lalu isi alasan. Cek penanda **Manual** atau status **Ditolak HRD**.
4. Di daftar Freelance HRD, saring Outlet dan status. Coba Setujui sebelum kedua foto OK. Setelah P48 tersambung, periksa kedua foto di sana, lalu kembali dan cek status **Menunggu pembayaran** beserta nominal.
