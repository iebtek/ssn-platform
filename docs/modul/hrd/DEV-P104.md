# DEV P104 · Beranda Crew dan Absen

- Beranda dan rute lama memakai alur yang sama dari `_hrd/absensi/depan.tsx`. Tombol kamera mengikuti ikon Absen dari Design hub. Dialog Libur mengikuti DialogKonfirmasi di Jadwal. Dialog pengumuman mengikuti kepala, isi, dan kaki dialog keputusan Pengajuan. Daftar Pilih teman tetap memakai TabelCK.
- Tombol Baca memakai outline kecil dalam kartu PengumumanBeranda. Tombol Absenkan teman / freelance memakai outline 36 px dan Users 14 px. Pemakai PengumumanBeranda hanya Beranda Crew. PengingatWajib tetap terpisah.
- PM memilih untuk mempertahankan Perlu dicek setelah absen lengkap. RPC Hari Absen menampilkan Libur dari jadwal efektif. Riwayat dan Rekap tetap memakai aturan lama.
- Pemeriksaan pulang memakai akun subjek, termasuk ketika kiriman datang dari antrean offline. Data dialog teman hanya memuat jumlah dan judul ringkas. Dialog teman tidak memberi akses ke pengumuman orang lain. Klien memakai `tahan_pulang` khusus subjek. Nilai `pengumuman` yang sebelumnya menahan tombol berdasarkan pelaku dinetralkan di pembaca bersama sehingga formulir lama dan halaman Freelance masih bisa memakai pembaca tersebut. Definisi aktif `hrd_catat_freelance` mengganti blok P51 terakhir dan mengizinkan pulang meski Crew pencatat punya kewajiban konfirmasi. Definisi P51 terdahulu ditimpa oleh migrasi yang sudah ada.
- Tim hari ini hanya membaca outlet dari akun tertaut melalui pemeriksaan P97. Data berisi nama panggilan, status, dan jam. Jika nama panggilan kosong, gunakan kata pertama nama. Telat dihitung dari menit masuk WIB, toleransi outlet, dan izin masuk sebagian yang disetujui.
- Avatar dan garis waktu merupakan pengecualian khusus Beranda dari PM. Keduanya tercatat sebagai **DRAF untuk review** di Design hub. Keadaan kosong memakai IsiTabelKosong. Pengajuan terbaru mengikuti urutan waktu kirim dari RPC dan ditampilkan tiga baris.

## Urutan migrasi

1. `20261221010600_hrd_absen_hari_libur.sql`
2. `20261221010601_hrd_tahan_pulang_subjek.sql`
3. `20261221010602_hrd_tim_hari_ini.sql`

Nomor disesuaikan agar P104 diterapkan setelah P98 dan P105. Isi ketiga berkas SQL identik dengan versi sebelumnya.

## Rujukan menu yang diperiksa

- Pendaftaran layar `/outlet/absen/` tetap dipakai penjaga akses. Daftar sidebar dan pencarian menu memuat Riwayat absen dan Jadwal. Tautan Absen tim membuka Pilih teman dan mendukung dibuka di tab lain.
- Rujukan navigasi aktif diperbarui pada Beranda, Pilih teman, tes akses P97, tes Absen/Freelance P46 dan P51, tes daftar P88, serta Design hub. Tes P15a dan Area memperbarui pemeriksaan tombol Apps Script. Tes bilah P14z memeriksa tombol di dalam kartu di Beranda dan rute lama. Tes kamera tetap membuka alamat langsung. Pencarian rujukan pemberitahuan tidak menemukan tujuan ke menu Absen.
- Tautan balik internal kamera, ringkasan, dan hasil masih menuju alur Absen yang aktif. Halaman lama tetap menampilkan keadaan akun belum tertaut dan Kantor Pusat.

## Sisa untuk PM

- `apps/web/app/outlet/freelance/page.tsx:114` masih berisi Kembali ke Absen. PM juga dapat membersihkan pembacaan angka lama di baris 60 bersama perubahan halaman tersebut.
- `docs/modul/hrd/PRD-M0-M1.md:68` dan `:124` mencatat Apps Script sebagai rute peralihan sampai M4. Rujukan menu pada `docs/modul/hrd/DEV-P88.md:135`, `:147`, dan `docs/modul/hrd/DEV-P97.md:15` mencatat pengujian versi lama.
