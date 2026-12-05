# DEV P15f — Pembaca judul master karyawan

- Judul baris 4 dicocokkan utuh setelah spasi dan pemisah garis miring dirapikan serta keterangan mulai dari kurung atau tanda tanya dipotong. Sinonim diambil dari judul workbook yang diberikan PM. Judul yang mirip tetap dipetakan secara terpisah, termasuk ID, ID Head Office, Nama, Nama Lengkap, Nama di Majoo, serta kolom keluar dan resign HO.
- Tgl masuk (I) diutamakan sebagai Tanggal bergabung (`tanggal_tercatat`). Tgl tercatat di web (Q) menjadi cadangan jika I kosong atau judul I absen. Tgl masuk terisi dengan format salah tetap ditandai sebagai temuan fatal.
- Jika judul wajib kurang, CLI mencetak nama judul baku yang hilang. Nilai sel dan judul yang tidak dikenali tetap di luar keluaran CLI.
- Migrasi `20261205001000_hrd_tautan_foto_impor.sql` menampung tautan AW dan AX di `hrd.impor_foto_lama` berdasarkan ID karyawan dan jenis foto. Data impor dan tautan tersimpan dalam satu transaksi. Peran web tidak bisa membaca penampung atau memanggil fungsi impor. Tautan dari teks URL, hyperlink Excel, atau rumus `HYPERLINK` dengan URL literal disimpan sebagai referensi. Unggahan aktif tetap memakai jalur Storage privat. Impor ulang mengganti tautan yang diisi dan mempertahankan tautan sebelumnya jika sel kosong.
- Cara menjalankan CLI tetap seperti di [DEV-P15e](DEV-P15e.md). Sebelum SQL baru dijalankan di Studio, migrasi P15f perlu sudah terpasang di proyek tujuan.

## Sisa untuk PM

- N (Tunj. jabatan) dan O (Tunj. loyalitas tetap per bulan) belum punya kolom di skema HRD dan dilewati. No. KK tetap dibuang.
- Pemindahan berkas foto dari Google Drive ke Storage privat dikerjakan berikutnya. Sumber untuk pemindahan tersedia di `hrd.impor_foto_lama`.

## Tambahan P15g — Kode Head Office

- Impor membaca `09` dan `09-Head Office` sebagai outlet `HO` yang sudah ada. Tes workbook tiruan memastikan ringkasan dan SQL memakai `HO`.
- Pemeriksaan pemakai lain menemukan pendaftar mengambil ID dari daftar outlet aktif dan server memvalidasinya terhadap tabel outlet. Pola angka yang sama di SQL dipakai untuk membentuk ID karyawan. Alias `09` cukup diterapkan di parser impor.
