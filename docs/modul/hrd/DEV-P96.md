# DEV P96 · Sisa tinjauan Checkpoint dan P92

## 1. BUG-66 · Dokumen P94

DEV memakai istilah Orchestrator. QA membedakan cacat yang bisa dipicu di WebKit lokal dari urutan kegagalan asli di runner GitHub yang belum terverifikasi.

## 2. BUG-67 · Pembanding P92

P92 membuat proyek Postgres Supabase sementara dengan migrasi repo dan konfigurasi tanpa seed. Jumlah baris pembanding dibaca dari proyek baru itu. Jumlah di proyek uji harus sama, termasuk untuk tabel yang kosong atau hilang. Perhitungan baris Berkah tetap mengecualikan bulan kosong buatan penjadwal. Proyek pembanding dihentikan dan berkas sementaranya dibersihkan sebelum P92 melanjutkan uji. Pemeriksaan proyek tujuan, label, soket Docker lokal, pemulihan cron, dan pembersihan fixture tetap berjalan.

Di basis gabungan migrasi hingga `20261221009200`, menghapus satu baris Checkpoint bawaan dalam transaksi yang dibatalkan membuat tes lama gagal dengan `Missing expected exception`. P92 yang diperbarui menolak jumlah nol dan satu Crew tambahan. P92 penuh serta uji pembersihan saat gagal dini lulus. Target uji lokal memakai proyek sintetis khusus C#3 dengan pemuat sementara yang hanya menambahkan nama proyek P96 ke daftar proyek lokal. Pemuat itu berada di luar repo. Pemeriksaan soket dan label tetap aktif.

## 3. BUG-65 · Penyegaran sesudah sinkron Checkpoint

Efek pemilik kiriman membatalkan penyegaran saat layar dilepas atau akun layar berganti. Efek penjadwal mengganti timer saat koneksi berubah. Jawaban kiriman yang sudah berjalan tetap menyegarkan Checkpoint bila sesi yang membukanya masih aktif. Sesi aktual diperiksa ulang sebelum penyegaran.

Tes menahan jawaban antrean, berpindah layar atau mengganti akun pada penyimpanan sesi browser, lalu membuktikan penolakan sudah tersimpan untuk akun asal dan tidak ada pembacaan hari tambahan. Tes P94 untuk perubahan koneksi tetap memeriksa catatan resmi tampil tanpa memuat ulang halaman.

## 4. BUG-62 · Giliran tulis antrean Checkpoint

Pengambilan dan pelepasan giliran kirim sekaligus memperbarui keadaan tombol antrean. Hapus, ubah dan simpan keterangan, serta pengiriman manual dinonaktifkan selama kiriman lain memegang giliran. Penjaga sinkron tetap mencegah dua operasi mendapat giliran pada saat yang sama. Formulir Catat tiba tetap mempertahankan isian dan pesan P91 saat pengguna mencoba mengirim di tengah sinkron antrean.

Tes menahan kiriman kedua ketika dialog keterangan catatan pertama masih terbuka. Tes lama gagal karena Simpan tetap aktif. Dengan perbaikan, Simpan dan Buang nonaktif sampai respons tiba, lalu keterangan pertama tersimpan dan terkirim satu kali sesuai urutan.

## 5. BUG-64 · Detik jadwal lama hilang saat simpan ulang

Direproduksi lewat Chromium 360 di Supabase C#3. Satu Jadwal Khusus sintetis disimpan dengan jam `18:05:32`. Editor Atur rute menampilkan `18:05`. Menekan Simpan tanpa mengubah isian mengirim `18:05`, menampilkan pesan sukses, dan menyimpan `18:05:00` di database. Data sintetis dibersihkan setelah tes.

`barisRute` di `apps/web/app/head-office/atur-rute/layar.tsx` memotong detik saat mengisi editor. Aturan P91 butir E menetapkan penolakan masukan berdetik dan pembandingan per menit. Aturan itu belum menentukan apakah simpan ulang tanpa mengubah jam boleh memotong detik lama. Orchestrator meneruskan keputusan itu ke Owner. BUG-64 ditunda di P96 dan layar Atur rute tetap seperti sekarang. Keputusan Owner masih menunggu.

## 6. BUG-63 · Hak panggil fungsi bantu menit rute

Pemeriksaan dijalankan lagi di Supabase C#3 setelah migrasi `20261221009200` terpasang. `pg_proc` menunjukkan `prosecdef = false` dan `proacl = NULL` untuk `hrd.menit_rute(time[])`. `aclexplode` atas hak bawaan fungsi menghasilkan `EXECUTE` untuk `postgres` dan `PUBLIC`. `pg_default_acl` tidak memiliki entri fungsi global atau pada skema `hrd`. Sebagai pembanding, `hrd.rute_logistik(date)` memberi `EXECUTE` hanya kepada `postgres`.

| Peran | `USAGE` pada `hrd` | `EXECUTE` pada `hrd.menit_rute` |
| --- | --- | --- |
| `anon` | Tidak | Ya, dari `PUBLIC` |
| `authenticated` | Tidak | Ya, dari `PUBLIC` |

Konfigurasi repo dan PostgREST aktif sama-sama mengekspos `public,graphql_public`. Tidak ada pengaturan database `pgrst.db_schemas` yang menambahkan `hrd`. Hak `EXECUTE` bawaan tidak cukup untuk memanggil fungsi secara langsung tanpa `USAGE` pada skemanya. RPC `public.hrd_simpan_rute` tetap bisa memakai fungsi sebagai pemilik dan tetap memeriksa peran Owner/Manager. Berdasarkan hasil itu, BUG-63 ditutup tanpa migrasi dan kartu BUG-63 dikoreksi. Dua tes pgTAP P91 untuk rute lulus 22/22.

Cabang menyusul `origin/main` yang memuat P93. Migrasi terakhir pada basis itu tetap `20261221009200`.

## Sisa untuk PM

- Tombol Kirim antrean masih memanggil `hasil.segarkan()` sesudah menunggu kiriman sebagai perilaku lama, tanpa penjaga siklus hidup layar.
- Bila `getSession()` mengembalikan sesi `null`, alur sinkron otomatis melewati penyegaran.
- Cron pada database pembanding P92 bisa berjalan saat jumlah baris bawaan dibaca.
- Galat saat menghentikan database pembanding P92 di blok `finally` bisa menutupi galat yang lebih dulu terjadi.
