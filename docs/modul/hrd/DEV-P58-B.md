# DEV P58-B · Slip gaji sesuai mockup

Brief: `docs/brief/P58-B-slip-sesuai-mockup.md`. Acuan: `referensi-mockup/mockup-hrd-v4-m4.html` (`payslip`, `payslip-ck`, `payslip-saya`, `payslip-saya-kosong`). Aturan hitung, waktu terbit, isi beku, revisi, RLS, dan Kirim ke WA tidak diubah. Tanpa migrasi.

## Yang berubah

- `FormatPayslip` disusun ulang mengikuti mockup. Layar, Payslip saya, dan PDF memakai komponen yang sama. Susunan kolom mengikuti lebar kartu (container query), jadi PDF dari HP sama dengan dari laptop.
- Keterangan tarif (`258 jam × Rp4.000`) diturunkan dari angka yang sudah beku di slip, hanya bila habis dibagi. Tarif dan pengaturan sekarang tidak dibaca, sehingga slip lama juga aman.
- PDF: huruf besar judul bagian diterapkan ke teks saat ekspor karena pencetak menggambar teks asli.
- Kartu Transfer: status dan nominal dalam satu label. Kartu Payslip: periode, Status, Terbit, keterangan.
- Payslip saya: kalimat bawah judul dan tombol Unduh PDF untuk slip terpilih.
- Perbaikan bug: bila baris sedikit, tabel bersama bisa tergencet sampai tinggi 0 oleh slip di bawahnya (layar pendek). Selama ada slip, tabel kini setinggi isinya. Diubah di halaman, komponen tabel tidak disentuh.

## Dihapus dibanding aplikasi lama

Baris "Gaji pokok bersih" (sekarang keterangan di Total transfer 1 bila berbeda), baris "Tanggal transfer" (pindah ke judul bagian), tulisan "Nominal resmi".

## Belum bisa tampil (slip lama maupun baru)

Data ini tidak tersimpan di isi slip. Menyimpannya perlu mengubah `packages/domain/src/hrd/{rekap-gaji,payslip}.ts`, di luar wilayah brief.

- Jam kerja di identitas.
- Rincian denda telat per kejadian dan keterangan ×2.
- Kolom Status, Jam masuk, Denda pada tabel keterlambatan, termasuk baris "Dibatalkan banding", serta catatan di judul tabel.
- Catatan Bonus / Potongan lain dan keterangan pembagian selisih stok.

## Beda lain dengan mockup

- Baris bernilai nol disembunyikan, termasuk "Uang makan" pada CK (aturan brief).
- Payslip saya tetap tabel bersama di atas slip (P58 butir 3), tanpa kartu "Slip saya" di samping dan tanpa keterangan baris kedua (U21).
- Judul Rincian gaji, breadcrumb, dan menu samping mengikuti aplikasi.
- Garis putus-putus antar baris tampil utuh di PDF.

## Ditambah dibanding mockup

Jam terbit dan tanda Revisi (keputusan 121 B), pilihan Versi payslip, keterangan TF 1 beku, tombol Kolom pada tabel.

## Sisa untuk PM

- Keputusan wilayah domain untuk data di "Belum bisa tampil".
