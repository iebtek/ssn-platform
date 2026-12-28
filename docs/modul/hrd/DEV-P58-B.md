# DEV P58-B · Slip gaji sesuai mockup

Brief: `docs/brief/P58-B-slip-sesuai-mockup.md`. Acuan: `referensi-mockup/mockup-hrd-v4-m4.html` (`payslip`, `payslip-ck`, `payslip-saya`, `payslip-saya-kosong`). Aturan hitung, waktu terbit, isi beku, revisi, RLS, dan Kirim ke WA tidak diubah. Satu migrasi: `20261228020100_p58b_catatan_slip.sql` (catatan slip).

## Yang berubah

- `FormatPayslip` disusun ulang mengikuti mockup. Layar, Payslip saya, dan PDF memakai komponen yang sama. Susunan kolom mengikuti lebar kartu (container query), jadi PDF dari HP sama dengan dari laptop.
- Keterangan tarif (`258 jam × Rp4.000`) diturunkan dari angka yang sudah beku di slip, hanya bila habis dibagi. Tarif dan pengaturan sekarang tidak dibaca, sehingga slip lama juga aman.
- PDF: huruf besar judul bagian diterapkan ke teks saat ekspor karena pencetak menggambar teks asli.
- Kartu Transfer: status dan nominal dalam satu label. Kartu Payslip: periode, Status, Terbit, keterangan.
- Payslip saya: kalimat bawah judul dan tombol Unduh PDF untuk slip terpilih.
- Perbaikan bug: bila baris sedikit, tabel bersama bisa tergencet sampai tinggi 0 oleh slip di bawahnya (layar pendek). Selama ada slip, tabel kini setinggi isinya. Diubah di halaman, komponen tabel tidak disentuh.

## Dihapus dibanding aplikasi lama

Baris "Gaji pokok bersih" (sekarang keterangan di Total transfer 1 bila berbeda), baris "Tanggal transfer" (pindah ke judul bagian), tulisan "Nominal resmi".

## Data tambahan slip (jawaban PM 1 A)

`rincianSlip` (jam kerja, aturan berlipat, daftar telat) ditambahkan di `rekap-gaji.ts` dan ikut dibekukan oleh `payslip.ts`. Hanya untuk tampilan: komponen dan nominal tidak berubah, dan field ini tidak memicu revisi. Denda per baris memakai rumus resmi untuk satu hari tanpa pengali. Manager tidak menerimanya.

Yang memakainya: Jam kerja di identitas, rincian denda telat dan keterangan ×2, kolom Status, Jam masuk, Denda, baris "Dibatalkan banding", dan catatan judul tabel.

Tidak punya data ini (tampil seperti semula, tidak dihitung ulang): slip yang sudah terbit, dan slip dari periode yang sudah ditutup sebelum Edge `periode-gaji` versi ini terpasang, karena rekapnya sudah beku.

Catatan Bonus / Potongan lain kini tampil di bawah barisnya, dan keterangan "dibagi tim outlet sesuai hari masuk" tampil di bawah Potongan selisih stok bila pembagian Outlet tersimpan dan nominal karyawan itu tidak ditimpa manual. Keduanya dibekukan di `rincianSlip`; slip lama tetap tidak mengambil catatan dari data sekarang.

## Edge function

Hak akses: `p54_masukan` dan `p54_masukan_hitung` hanya bisa dijalankan pemilik database. ACL lama ikut pindah saat rename; migrasi menegaskannya ulang dan pgTAP P55 menguncinya. Pemanggil resmi tetap lewat `public.hrd_p54_sumber` (security definer).

`periode-gaji` perlu dipasang ulang karena membundel kedua berkas domain. Tidak ada yang dipasang manual.

- Staging: `.github/workflows/staging.yml` memasangnya saat digabung ke `main`.
- Prod: `.github/workflows/prod.yml` hanya memasang `nota-baca` dan `dokumen-sinkron`. `periode-gaji` tidak ikut otomatis.

## CI merah #52285485860

`p88-pagination` "Payslip saya": perbaikan sebelumnya membuat tabel setinggi isinya, sehingga pada 26 baris pagination terdorong ke bawah layar. Sekarang tabel setinggi isi hanya bila ada slip dan baris tidak lebih dari `ukuranHalamanAwal`; selebihnya satu layar penuh seperti menu daftar lain. Tes tidak diubah.

## CI merah #52308518146

Fixture pembanding P92 (`p92_sumber_main.inc`) mendefinisikan ulang `p54_masukan` sehingga menimpa bungkus catatan P58-B; sisi "main" kehilangan catatan. Fixture kini mendefinisikan ulang `p54_masukan_hitung`, jadi kedua sisi lewat bungkus yang sama. Asersi lama tidak diubah; pgTAP P92 menambah satu cek bahwa sumber pembanding memuat `catatan` dan `selisihDibagi`. Nomor migrasi digeser dari `20261228020000` (bentrok dengan P181-A).

## Beda lain dengan mockup

- Baris bernilai nol disembunyikan, termasuk "Uang makan" pada CK (aturan brief).
- Payslip saya tetap tabel bersama di atas slip (P58 butir 3), tanpa kartu "Slip saya" di samping dan tanpa keterangan baris kedua (U21).
- Judul Rincian gaji, breadcrumb, dan menu samping mengikuti aplikasi.
- Garis putus-putus antar baris tampil utuh di PDF.

## Ditambah dibanding mockup

Jam terbit dan tanda Revisi (keputusan 121 B), pilihan Versi payslip, keterangan TF 1 beku, tombol Kolom pada tabel.

## Sisa untuk PM

- Cara memasang `periode-gaji` ke Prod saat rilis.
- Tidak ada pertanyaan bisnis tersisa untuk butir catatan HRD.
