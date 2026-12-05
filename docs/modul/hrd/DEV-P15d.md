# DEV P15d — Panel Masuk dan kelengkapan Daftar baru

Panel Masuk memakai token warna merek `primary` dan `primary-foreground`. Bulatan dekoratif, posisi maskot, dan teks kiri bawah mengikuti layar Masuk pada mockup HRD. Breakpoint panel mengikuti versi sebelumnya.

Form menampilkan tanda wajib dan pesan di bawah isian, mengikuti pola validasi Bahan Baku. Saat validasi gagal, fokus pindah ke isian pertama yang perlu dilengkapi. Pilihan Bank dan E-wallet memakai tiga kolom pembayaran untuk jenis yang dipilih. Jenis rekening disimpan di kolom baru yang boleh kosong untuk data lama. Kedua foto wajib saat mendaftar dan memakai unggahan privat yang sudah ada.

Migrasi `20261205000700_hrd_pengajuan_wajib.sql` memvalidasi kelengkapan di RPC. Kode `P15D1` menandai isian belum lengkap atau pilihan rekening/foto yang belum valid. Ajukan perubahan tetap menerima isian parsial, sehingga data lama yang belum lengkap tetap bisa diperbarui. Perubahan yang dikirim harus berisi nilai. Pergantian jenis rekening wajib disertai nama penyedia, nomor, dan nama pemilik. Nomor yang disamarkan di Data diri tetap tidak dipakai sebagai input perubahan.

Fixture SQL P15a/P15b sekarang mengirim data lengkap untuk menguji alur persetujuan yang sama. Spes P15a mengisi keempat langkah, termasuk unggah dua gambar fiktif, sebelum melanjutkan uji persetujuan dan akses.
