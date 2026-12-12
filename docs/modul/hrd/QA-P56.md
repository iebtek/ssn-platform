# QA P56 · Seblak Berkah

Pengujian memakai data fiktif di Supabase lokal jalur 3. Tes layar memasang balasan RPC contoh. Tes SQL menjalankan fungsi dan pembatasan akses yang dipakai aplikasi.

| Kriteria | Hasil dan bukti |
|---|---|
| Kelayakan per voucher dan lintas bulan | Lulus. Enam tes domain dan SQL mencakup jendela, batas 14 hari, dua alpa, izin dan banding sah, serta cakupan pengganti. SQL memakai roster terbit dan shift freelance P51. |
| Koreksi dan akses per peran | Lulus. SQL menolak Finance dan alasan kosong. HRD dapat membatalkan alpa dan memulihkan kelayakan setelah alpa terakhir. Review Belum tetap memblokir voucher berikutnya. Browser memeriksa formulir wajib, pergeseran status, dan satu pesan hasil. |
| Privasi tujuan dan kandidat pembayaran | Lulus di SQL. Finance hanya mendapat metadata yang terbatas. Kandidat yang memenuhi syarat terbaca dari kontrak privat dengan ID voucher tetap. |
| Salin bulan depan | Lulus di SQL dan browser. Asal salinan tampak, edit bertahan saat dibuka ulang, dan Bonus checkpoint terkunci ketika Dapat dimatikan. Jumlah hari Jumat yang dipilih masih menunggu keputusan Jumat ke-5. |
| Riwayat hanya baca | Lulus di SQL dan browser. Pengaturan atau koreksi bulan lalu ditolak server. Tab Penerima menampilkan audit. Tab Status outlet hanya menampilkan filter Outlet dan saklar terkunci. |
| Daftar dan ukuran layar | Lulus di tiga proyek Playwright. Di 360 dan 1280 px, judul, pencarian dan tabel sejajar di tepi kiri seperti Supplier. Kotak cari sama lebar dan pagination menempel pada dasar kartu. Ringkasan tanggal serta nominal berada di bawah judul Seblak Berkah. Tabel HP dapat digeser mendatar, status ada di kolom kedua, dan viewport tidak melebar. |

## Hasil pemeriksaan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build dengan konfigurasi lokal jalur 3 lulus. Lint mencatat dua peringatan di skrip mockup lama. Suite Vitest mencatat 393 lulus dan 2 dilewati. Suite uji bawaan Node juga lulus.
- `supabase/tests/p56_seblak_berkah.test.sql` mencatat 34 dari 34 pemeriksaan lulus. Jadwal penguncian tercatat aktif secara lokal. Tes memanggil fungsi penguncian langsung dengan tanggal terkontrol.
- `tests/p56-seblak-berkah.spec.ts` mencatat 15 lulus di Chromium 360, Chromium 1280, dan WebKit 360. Keadaan Finance di browser memakai balasan peran tiruan sesuai pola repo. SQL menguji izin Finance pada fungsi P56.
- `tests/keseragaman-daftar.spec.ts` lulus 2 dari 2 di Chromium 360 dan 1280 setelah Storage lokal dinyalakan untuk contoh foto nota.
- Tangkapan mode terang di [qa-screenshot/p56](qa-screenshot/p56/) berisi enam layar, masing-masing 360 dan 1280 px.

## Belum terbukti

- Jumat ke-5, pilihan salinan ketika bulan tujuan hanya punya empat Jumat, dan tiga kebijakan Owner yang ditandai di DEV.
- Penguncian di waktu nyata dan perilaku Staging. Pengujian tanggal voucher memakai waktu terkontrol.
- Uji Owner di HP fisik, login Google sungguhan, integrasi P48 dan P57, serta rekonsiliasi dengan data Sheet asli.

## Uji Owner

Di HP, buka Pengaturan bulan berjalan dan matikan Dapat Seblak Berkah untuk Outlet fiktif. Periksa Bonus checkpoint terkunci. Ubah salinan bulan depan lalu cek hasilnya saat dibuka kembali. Pindah ke bulan lalu dan cek tab riwayat. Kembali sebagai HRD dan batalkan alpa fiktif dengan alasan.
