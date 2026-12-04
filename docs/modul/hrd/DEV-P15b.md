# DEV P15b · Broadcast, Dokumen dan Onboarding

Cabang memakai fondasi skema karyawan P15a di `be41d1b`. Skema awal P15b sudah dipush di `e2d8fc2`. Penyesuaian terhadap ujung P15a menunggu aba-aba PM.

- Broadcast mengambil daftar penerima aktif saat dikirim. Baca, konfirmasi dan pengingat tercatat per penerima. Akses lampiran memakai URL sementara dari bucket privat.
- Dokumen memakai data terstruktur dari Google Docs. Server menyalin gambar ke bucket privat, menyimpan versi berdasarkan SHA-256, dan mempertahankan versi publik terakhir sampai HRD memutuskan perubahan dokumen wajib.
- Onboarding membuat tujuh langkah saat pengajuan baru disetujui. Tes SQL mencakup SPV outlet yang sama dan yang berbeda. Pratinjau SPK mengambil data karyawan dari akun aktif dan memerlukan satu template terbit.
- Layar daftar memakai `TabelCK`, `BilahFilter` dan pola pagination CK. Form memakai `kartuIsian` dan `BilahAksi`. Kartu progres mengambil gaya gradien dari Beranda CK.

## Sisa untuk PM

- Konfirmasi kontrak `hrd.ada_wajib_belum_konfirmasi`. Brief menulis parameter UUID, sedangkan ID karyawan dari P15a bertipe teks.
- Konfirmasi jalur implementasi tanda tangan SPK dan izin folder Edge tambahan. Penyimpanan hasil final, sidik isi bersama gambar, cetak, dan salinan di Data diri masih menunggu.
- Beri aba-aba integrasi P15a dan putuskan pemilik penghubung menu, slot Beranda dan data diri. Karena skema P15b sudah dipush, rebase yang diminta memerlukan keputusan tentang cara memperbarui cabang remote.
- Management membuat service account Google Cloud, mengaktifkan Drive API dan Docs API, lalu membagikan folder sumber sebagai **Pelihat** kepada akun tersebut. Susun subfolder Peraturan SN, SOP Outlet, SOP CK, Panduan aplikasi, dan Template. Simpan konfigurasi akun dan folder di rahasia Edge `DOKUMEN_AKUN_ROBOT_JSON` dan `DOKUMEN_FOLDER_ID`. Setelah sumber siap, ubah variabel workflow `DOKUMEN_MODE` dari `contoh`.
- Jadwal `pg_cron` berjalan Minggu 23.00 UTC atau Senin 06.00 WIB. Isi Vault Staging `dokumen_project_url` dan `dokumen_cron_secret`, serta rahasia Edge `DOKUMEN_CRON_SECRET` dengan nilai yang sama seperti rahasia jadwal di Vault. Jadwal tidak mengirim permintaan sebelum kedua setelan Vault ada. Workflow deploy hanya berjalan setelah pemeriksaan tujuan Staging.
