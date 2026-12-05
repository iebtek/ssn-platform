# DEV P15e — Pendaftaran dan impor HRD

## Pendaftaran dan data lama

- Hubungkan akunmu mengikuti kartu Masuk login-04. Logo dan isian berada di kiri. Panel maskot hanya tampil di laptop. Status pengajuan memakai kartu yang berisi Segarkan status dan Keluar.
- Nama diambil setelah Outlet dipilih. RPC hanya untuk pendaftar dan hanya mengembalikan ID serta nama dari outlet aktif. Karyawan harus aktif, Tampil di Web, tanpa akun terhubung dan tanpa Gmail yang sah. Memilih outlet lain mereset pilihan. HRD menyetujui ID yang dikirim pendaftar. RPC memeriksa target lagi ketika disetujui.
- Pengajuan Hubungkan akun lama yang tersimpan tanpa ID tetap bisa ditolak dengan catatan untuk meminta pendaftar mengirim ulang. HRD dapat menyetujui setelah pendaftar memilih nama di alur baru.
- Daftar baru memakai penunjuk empat langkah dari mockup. Kartu login tetap dipakai sepanjang alur sesuai brief. Tanggal bergabung memakai pemilih tanggal fase 1. Pemilih tahun yang opsional hanya diaktifkan untuk Tanggal lahir di HRD. Bilah bawah pendaftaran dan salinan SPK memakai `BilahAksi` seperti Ajukan perubahan.
- Aturan format diperiksa di domain dan server. Pesan server untuk kolom tertentu muncul di bawah kolom itu. NIK baru dicek lagi saat persetujuan, dengan kunci per NIK agar dua persetujuan serentak tidak menyimpan NIK yang sama. Ajukan perubahan hanya memvalidasi kolom yang diubah serta pasangan provinsi/kota bila salah satunya berubah. HP bertipe teks agar nol awal tetap tersimpan.
- Migrasi `20261205000900_hrd_validasi_dan_hubungkan.sql` menghapus No. KK beserta entri di riwayat dan pengajuan. Onboarding masih memeriksa NIK dan data diri lainnya. Datanya diperiksa ketika diajukan. Nilai arsip yang tidak memenuhi format baru dan nilai impor tetap tersimpan.
- Provinsi dan kabupaten/kota dibundel secara statis. Domain dan database memakai pasangan yang sama, 38 provinsi dan 514 kabupaten/kota. Nama berasal dari CSV turunan Kepmendagri 300.2.2-2138 Tahun 2025. [Rujukan Kemendagri](https://ppid.kemendagri.go.id/storage/dokumen/usDpFamYMsDjVTzjG8mN97e7U3F3QEScgEc75Wsb.pdf#page=199), [CSV wilayah](https://github.com/prodhokter/dataset-wilayah-indonesia/tree/master/clean), [lisensi MIT](../../../packages/domain/src/karyawan-wilayah.LICENSE.txt).

## Cara PM menjalankan impor

1. Setelah migrasi P15e terpasang di proyek tujuan, siapkan salinan kerja workbook di direktori privat di luar repo. Tab bernama `Master_Karyawan` dengan judul kolom pada baris 4. Simpan nilai panjang seperti NIK dan rekening sebagai teks di Excel agar pembulatan Excel tidak mengubahnya. ID-Nama adalah kolom tampilan yang dibentuk dari ID dan nama.
2. Dari repo, buat SQL di direktori privat tersebut. Pakai SheetJS yang sudah tersedia di workspace web.

   ```sh
   node scripts/hrd/impor-karyawan.mjs /jalur-privat/master.xlsx /jalur-privat/hasil.impor-karyawan.sql
   ```

3. Cocokkan jumlah baris serta jumlah per outlet. Ringkasan juga memuat hitungan format gagal, NIK ganda di workbook, calon undangan menurut pemetaan, dan kesalahan pemetaan fatal. Kesalahan fatal menghentikan pembuatan SQL. Format lama yang gagal aturan baru hanya dihitung. Workbook dan SQL berisi data pribadi. Simpan keduanya di direktori privat, jauh dari chat, log, dan Git. SQL dibuat dengan izin berkas privat. Muatan Base64 adalah format angkut yang dapat dibaca ulang.
4. Di Studio proyek **Staging**, jalankan SQL melalui **SQL Editor** sebagai `postgres`. SQL berjalan dalam satu transaksi dan mengembalikan jumlah karyawan, undangan siap, dan akun yang perlu diperiksa. Browser tidak punya izin menjalankan impor. SQL biasa menolak tabel karyawan yang sudah berisi.
5. Untuk menyiapkan ulang **Staging** yang sudah berisi, tambahkan `--ganti` saat membuat berkas keluaran dengan nama baru. Opsi ini memperbarui ID yang sama dan menambah ID baru, mempertahankan ID absen dari workbook beserta relasinya. Bila workbook mengganti Gmail akun yang sudah terhubung, transaksi ditolak. Pemilihan proyek Staging dilakukan oleh PM di Studio. Saat rilis Prod yang disetujui, gunakan perintah biasa tanpa `--ganti` dan cek ulang proyek tujuan.
6. Periksa ringkasan SQL dan status akun pada Data Karyawan. Jika transaksi gagal, periksa secara privat karena pesan database dapat menyebut nilai workbook. Hapus salinan keluaran sesuai prosedur penyimpanan yang berlaku.

## Sisa untuk PM

- Migrasi foto lama menunggu keputusan owner.
- Semantik `--ganti` dipilih non-destruktif supaya ID yang absen tidak menghapus riwayat atau hubungan akun.
- Mockup `#baru` menampilkan bagian Data kerja dan potongan Data diri di dalam contoh workspace. Alur aktual mengikuti kewajiban kartu login dan menampilkan satu tahap per langkah. Rekening dan Foto mempertahankan isian P15d.
