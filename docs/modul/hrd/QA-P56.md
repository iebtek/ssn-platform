# QA P56 · Seblak Berkah

Pengujian memakai data fiktif di Supabase lokal jalur 3. Tes layar memasang balasan RPC contoh. Tes SQL menjalankan fungsi dan pembatasan akses yang dipakai aplikasi.

| Kriteria | Hasil dan bukti |
|---|---|
| Kelayakan per voucher dan lintas bulan | Lulus. Tujuh tes domain dan SQL mencakup jendela, batas 14 hari, dua alpa, izin dan banding sah, serta cakupan pengganti. SQL memakai roster terbit dan shift freelance P51. |
| Koreksi dan akses per peran | Lulus. Keempat peran membuka menu, mengubah pengaturan, dan mencatat review. Server menjaga perubahan review beserta akun dan waktu. Pembatalan alpa khusus HRD dan memerlukan alasan. Review Belum memblokir voucher berikutnya. Browser memeriksa satu pesan per aksi. |
| Privasi tujuan dan kandidat pembayaran | Lulus di SQL. Finance hanya mendapat metadata yang terbatas. Kandidat yang memenuhi syarat terbaca dari kontrak privat dengan ID voucher tetap. Kandidat Perlu dicek tertahan walau tujuan pembayaran tersedia dan muncul setelah keputusan HRD memulihkan kelayakan. |
| Salin bulan depan | Lulus di SQL dan browser. Asal salinan tampak, edit bertahan saat dibuka ulang, dan Bonus checkpoint terkunci ketika Dapat dimatikan. |
| Bulan pertama dan bulan yang belum dibuka | Lulus. SQL memastikan voucher menunggu pengaturan Outlet, termasuk saat kedua tanggal lewat. Penyimpanan pertama memproses voucher jatuh tempo dengan nominal yang dipilih. Semua saklar boleh mati. Job bulanan menyalin pengaturan untuk bulan yang belum dibuka dan aman dijalankan ulang. Browser memeriksa pesan belum diatur serta penyimpanan pertama. |
| Jadwal tetap dan kuota | Lulus. Layar menyediakan jumlah 1 atau 2 dan menampilkan Jumat ke-2 atau Jumat ke-2 dan ke-4. SQL menolak kuota ketiga dan pilihan Jumat lain dari RPC lama. Uji migrasi dengan konfigurasi lama fiktif membuktikan jumlah voucher dan tanggal terkunci tetap tersimpan. |
| Riwayat hanya baca | Lulus di SQL dan browser. Pengaturan atau koreksi bulan lalu ditolak server. Tab Penerima menampilkan audit. Tab Status outlet hanya menampilkan filter Outlet dan saklar terkunci. |
| Daftar dan ukuran layar | Lulus di tiga proyek Playwright. Di 360 dan 1280 px, judul, pencarian dan tabel sejajar di tepi kiri seperti Supplier. Kotak cari sama lebar dan pagination menempel pada dasar kartu. Ringkasan tanggal serta nominal berada di bawah judul Seblak Berkah. Tabel HP dapat digeser mendatar, status ada di kolom kedua, dan viewport tidak melebar. |

## Hasil pemeriksaan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build dengan konfigurasi lokal jalur 3 lulus. Lint mencatat dua peringatan di skrip mockup lama. Suite Vitest mencatat 394 lulus dan 2 dilewati. Suite uji bawaan Node juga lulus.
- `supabase/tests/p56_seblak_berkah.test.sql` mencatat 63 dari 63 pemeriksaan lulus. Jadwal penguncian tercatat aktif secara lokal. Tes memanggil fungsi penguncian langsung dengan tanggal terkontrol.
- `tests/p56-seblak-berkah.spec.ts` mencatat 21 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Keadaan Finance di browser memakai balasan peran tiruan sesuai pola repo. SQL menguji izin keempat peran pada fungsi P56 dan memastikan tabel pengaturan serta review terlindung RLS.
- `tests/keseragaman-daftar.spec.ts` lulus 2 dari 2 di Chromium 360 dan 1280 setelah Storage lokal dinyalakan untuk contoh foto nota.
- Tangkapan mode terang di [qa-screenshot/p56](qa-screenshot/p56/) berisi enam layar acuan dan daftar Finance, masing-masing 360 dan 1280 px.

## Tindak lanjut CI 48997415163

- CI lulus migrasi, tes SQL, typecheck, lint, tes unit, dan build. Pemeriksaan browser gagal karena daftar Finance yang diharapkan tes masih memakai menu sebelum P56 dan tes bilah aksi Seblak Berkah masih memakai tombol bawaan Buat dokumen.
- Tes area memeriksa Seblak Berkah pada kartu Finance Owner, Manager, dan HRD. Kartu HRD berisi Seblak Berkah saja. Tes bilah membuka Pengaturan terlebih dahulu dan mengukur posisi bilah seperti rute lain. Pengujian lokal menemukan jarak sekitar 14 px di 1280 px. Pengaturan sekarang memakai wadah formulir bersama seperti Pengaturan gaji.
- Uji ulang lokal mencatat 33 lulus dan 1 dilewati sesuai cakupan tes. Ini mencakup area di Chromium 360 dan 1280 serta WebKit 360, bilah Pengaturan di kedua ukuran Chromium, dan regresi P56. Kasus Void Rencana Produksi lulus saat CI mencoba ulang dan pada pengujian lokal terarah.

## Tindak lanjut peninjau kedua

- Typecheck, lint, tes unit, dan build lulus. SQL lokal lulus 79 pemeriksaan. Browser lulus 24 skenario P56 dan dua pengukuran bilah Pengaturan. Tugas terjadwal lokal menunjuk ke fungsi yang menyiapkan bulan dan mengunci voucher. Tes memakai tanggal terkontrol.
- Empat tangkapan memperlihatkan daftar dan Pengaturan pada bulan pertama yang belum diatur dalam lebar 360 dan 1280 px.
- Pengukuran untuk 33 karyawan aktif berada di bawah 2 detik. Data pengukuran fiktif dan rincian waktu dicatat di DEV-P56.

## Uji keputusan Owner tentang kehadiran dan review

- SQL lokal lulus 94 dari 94. GPS gagal, masuk setelah pukul 20.00, dan rentang kerja lebih dari 12 jam tetap bertanda Perlu dicek di riwayat. Dengan absen lengkap, ketiga kasus tidak menjadi kandidat alpa dan voucher tetap Layak serta siap bayar. Lima pemeriksaan regresi ini gagal pada aturan sebelumnya.
- Foto ditolak, absen ditolak HRD, absen tanpa masuk atau pulang, dan cakupan pengganti lulus dengan hasil sebelumnya. Server tetap menolak review voucher bulan lewat.
- Tiga tes domain baru lulus untuk kehadiran lengkap yang bertanda Perlu dicek. Paket browser P56 lulus 24 skenario di Chromium 360, Chromium 1280, dan WebKit 360.

## Uji urutan migrasi setelah reset

- Dua migrasi P56 memakai nomor `20261215005603` dan `20261215005604`, keduanya sebelum P76 `20261216007600` sesuai urutan gabung P56, P76, lalu P54. Pemeriksaan berkas mengonfirmasi isi SQL sama persis.
- Database Supabase jalur 3 dibuat ulang dari kosong. Kedua nomor baru tercatat sebagai migrasi terpasang. Seluruh 3.095 pemeriksaan SQL dalam 82 berkas lulus, termasuk 94 pemeriksaan P56.

- Typecheck, lint, tes unit, build, dan 24 tes browser P56 lulus setelah reset.

## Belum terbukti

- Penguncian di waktu nyata dan perilaku Staging. Pengujian tanggal voucher memakai waktu terkontrol.
- Uji Owner di HP fisik, login Google sungguhan, integrasi P48 dan P57, serta rekonsiliasi dengan data Sheet asli.

## Uji Owner

Di HP, buka Pengaturan bulan berjalan dan matikan Dapat Seblak Berkah untuk Outlet fiktif. Periksa Bonus checkpoint terkunci. Pilih satu voucher pada salinan bulan depan. Cek keterangan Jumat ke-2, simpan, lalu buka kembali untuk memastikan kuotanya tersimpan. Pindah ke bulan lalu dan cek tab riwayat. Kembali sebagai HRD dan batalkan alpa fiktif dengan alasan.
