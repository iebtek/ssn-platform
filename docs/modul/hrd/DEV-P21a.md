# DEV P21a — Akses dan pendaftaran HRD

- **Hubungkan akun.** Pilihan memuat karyawan aktif pada outlet yang dipilih, termasuk pemilik Gmail lama. Respons memuat nama dan kode pilihan acak. Saat disetujui, server mengunci baris karyawan, memasang Gmail baru, dan mencabut undangan crew Gmail lama atau menandainya dicabut jika belum punya undangan. Undangan pengelola yang berdiri sendiri tetap mengikuti kewenangan akun itu.
- **Daftar baru dan Data diri.** Kartu sukses mengikuti R1 dan memakai pola panel merek dari Hubungkan akun serta penunjuk langkah dari formulir yang sama. Formulir data diri memakai grid isian yang tersedia, dengan tiga kolom di laptop dan satu kolom di HP. Rekening mengikuti dua kolom R1. Validasi domain dan server menerima huruf serta spasi pada nama penyedia, dan angka pada nomor tanpa menghapus nol awal.
- **Foto.** `PratinjauFoto` memakai dialog aplikasi dan dapat menerima `File` atau URL privat. URL objek foto lokal dilepas saat gambar dilepas. Foto formulir tetap lokal sampai Kirim data. Komponen dipush sendiri pada commit pertama `7010d7c` untuk P21b.
- **Team Outlet.** `hrd_team_outlet` memeriksa akun aktif yang tersambung ke karyawan. RPC mandiri mengambil data dari sesi yang sedang masuk. Lingkup penerima pengumuman, dokumen, dan akses SPV tetap diperiksa server. Lonceng memakai popover yang juga digunakan pemilih tanggal di aplikasi, dengan gaya daftar dari kotak masuk Pengumuman. Angka diperbarui setelah pengumuman dibaca, saat panel dibuka, dan saat jendela kembali aktif.
- **Menu.** Pengumuman dibuka dari lonceng. Pengguna hilang dari sidebar dan alamat lamanya mengikuti akses halaman Data Karyawan. P21b menangani pengalihan dari alamat lama.

## Integrasi P21b

Migrasi `20261208000100` juga memperbarui pilihan kandidat `hrd_detail_pengajuan` dan proses persetujuan `hrd_periksa_pengajuan`. Versi ini menyertakan kandidat ber-Gmail lama. Bagian foto persetujuan, izin detail karyawan, dan resign mengikuti wilayah P21b.

PM mengizinkan perubahan dua berkas tes SQL. Untuk penyelarasan dengan C#3, berikut baris yang diubah di `supabase/tests/p15a_akses.test.sql` pada cabang P21a.

- 45–48 menyiapkan karyawan dengan Gmail lama, karyawan yang sudah terhubung, dan kode pilihan yang berasal dari outlet lain.
- 59 dan 97–98 memakai nomor rekening fiktif berupa angka dan menambah kasus penolakan format bank serta nomor rekening.
- 103–118 memeriksa nama dan kode acak, penyaringan kandidat, penolakan kode dari outlet lain, serta pengajuan dengan kode sah.
- 151–152 memeriksa penggantian Gmail setelah persetujuan.
- 231–233 memeriksa penolakan login lama dalam blok tes pemeriksa autentikasi.

Pada `supabase/tests/p15b_komunikasi.test.sql` baris 191, data pendaftaran memakai nomor rekening fiktif berupa angka.
