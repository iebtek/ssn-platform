# DEV BUG-12 · Pemulihan akun lama

Migrasi `20261209001700_hrd_pulihkan_akun_cabut_lama.sql` memakai riwayat **Cabut akses** untuk mengenali kasus lama, lalu memakai Gmail dan peran dari undangan saat ini. Riwayat tanpa kunci peran atau dengan peran lama yang berbeda tetap bisa dipakai jika undangannya memenuhi syarat pemulihan. Undangan harus sudah ada saat pencabutan. Nilai peran kosong yang tercatat secara eksplisit juga menandakan undangan belum ada saat pencabutan.

Aktifkan kembali menyalakan undangan dan Tampil di Web dalam transaksi yang sama. Proses berhenti jika profil undangan tertaut ke karyawan lain, Gmail dipakai karyawan aktif lain, atau Gmail di akun login berbeda dari undangan. Arsip lepas tetap boleh berbagi Gmail. Pemeriksaan Owner terakhir, hak melakukan aksi, dan pencatatan pelaku serta waktu tetap lewat alur P21k. Untuk pengelola, label akun dari database memakai pencocokan Gmail/profil yang sama dengan akses. Komponen Data Karyawan menampilkan status itu. Riwayat pemulihan menampilkan peran pelaku dan waktu di tabel yang sama. Identitas pelaku tersimpan di database.

## Staging

Setelah migrasi terpasang, Owner membuka karyawan uji, menjalankan **Aktifkan kembali** bila masih berstatus resign, lalu masuk dengan akun uji untuk memastikan peran dan labelnya. Bila percobaan sebelumnya sudah menghapus tanggal keluar tetapi akun masih **Nonaktif**, lakukan **Resign / dikeluarkan** lalu **Aktifkan kembali** sekali lagi pada karyawan uji tersebut. Tidak ada pemulihan massal di migrasi.

## Revisi peninjau PM

Undangan pengelola menyimpan waktu pembuatan, tanpa waktu penonaktifan atau identitas sumber pencabutan. Cabut lama hanya mematikan undangan non-Crew bila profil karyawan sudah tertaut. Tautan profil dan riwayat Cabut adalah bukti tidak langsung. Untuk non-Crew tanpa tautan, riwayat Cabut saja tidak cukup untuk membedakan penonaktifan lewat Pengguna yang terpisah. Aktifkan kembali tetap bisa memulihkan status kerja pada kasus tersebut, sementara undangan tetap mati. Perlindungan Gmail yang dipakai karyawan lain tetap berlaku.

Peran pelaku baru disalin ke `sesudah.peran_pelaku` saat aksi berlangsung. Label **Oleh** memakai salinan itu. Baris lama tanpa salinan tetap menampilkan waktu dan aksi.

`public.profil.undangan_id` memiliki batasan unik dari migrasi `20261126000100`. Migrasi `20261204001200` hanya menjadikannya opsional untuk pendaftar. Join ke undangan dan akun Auth juga bertumpu pada kunci unik. Pembacaan `hrd.proyeksi` tetap invoker internal. Skema HRD dan fungsi itu tidak memberi akses langsung pada `authenticated`. Jalur API daftar, detail, persetujuan, perubahan kerja, pemulihan, dan data diri masuk lewat fungsi dengan `security definer`. Pembantu internal `hrd.isi_riwayat` juga dipanggil dari jalur persetujuan tersebut.
