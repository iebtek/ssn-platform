# DEV BUG-12 · Pemulihan akun lama

Migrasi `20261209001700_hrd_pulihkan_akun_cabut_lama.sql` memakai riwayat **Cabut akses** untuk mengenali kasus lama, lalu memakai Gmail dan peran dari undangan saat ini. Riwayat tanpa kunci peran atau dengan peran lama yang berbeda bisa dipulihkan. Undangan harus sudah ada saat pencabutan. Nilai peran kosong yang tercatat secara eksplisit juga menandakan undangan belum ada saat pencabutan.

Aktifkan kembali menyalakan undangan dan Tampil di Web dalam transaksi yang sama. Proses berhenti jika profil undangan tertaut ke karyawan lain, Gmail dipakai karyawan aktif lain, atau Gmail di akun login berbeda dari undangan. Arsip lepas tetap boleh berbagi Gmail. Pemeriksaan Owner terakhir, hak melakukan aksi, dan pencatatan pelaku serta waktu tetap lewat alur P21k. Untuk pengelola, label akun dari database memakai pencocokan Gmail/profil yang sama dengan akses. Komponen Data Karyawan menampilkan status itu. Riwayat pemulihan menampilkan peran pelaku dan waktu di tabel yang sama. Identitas pelaku tersimpan di database.

## Staging

Setelah migrasi terpasang, Owner membuka karyawan uji, menjalankan **Aktifkan kembali** bila masih berstatus resign, lalu masuk dengan akun uji untuk memastikan peran dan labelnya. Bila percobaan sebelumnya sudah menghapus tanggal keluar tetapi akun masih **Nonaktif**, lakukan **Resign / dikeluarkan** lalu **Aktifkan kembali** sekali lagi pada karyawan uji tersebut. Tidak ada pemulihan massal di migrasi.
