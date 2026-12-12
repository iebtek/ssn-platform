# DEV P49 · Jadwal Outlet dan Central Kitchen

## Lingkup

- Head Office › HRD › Jadwal memakai satu tab per Outlet. HRD dan Owner dapat mengubah hari, mengeluarkan atau menambah anggota, memakai pola contoh, dan menerbitkan versi dengan tanggal berlaku dan alasan. CK memulai draf dengan pola Sen–Sab Masuk dan Minggu Libur. Draf CK pertama mengambil karyawan aktif CK. Jadwal terbit baru berubah setelah disimpan.
- Team Outlet › Absensi › Jadwal membaca jadwal terbit efektif hari ini dan jam kerja Outlet milik akun. Jam kerja berasal dari P46. Crew menerima nama, jabatan, dan pola dari jadwal Outlet aktif.
- Analisa memakai omzet, tanggal merah, tangga dan saklar libur berurutan dari P50. Tabel mingguan menampilkan kebutuhan awal untuk tujuh hari mulai tanggal efektif draf, dikelompokkan Sen–Min. Hari merah memakai hasil P50 dan diberi label di Analisa. Perbandingan berubah saat draf diubah. Bila sebagian hari belum punya omzet, nilai hari tersebut dan angka ideal menunggu data lengkap. Kebutuhan tambahan saat tanggal merah tetap diajukan lewat Lembur.
- Pola 3–9 orang diambil dari kolom Senin–Minggu tab Template_Pola pada `SN-Sistem/src/config/Spec Jadwal.js`. Jabatan khusus memakai slot yang sesuai. Staff dan Kasir tanpa slot Kasir mengikuti slot Crew menurut urutan nama. Nama serta posisi roster tetap. Anggota di luar jumlah slot mempertahankan polanya.
- Peringatan ID, akhir pekan SPV/Wakil, tujuh hari, libur berurutan, dan kekurangan anggota tampil di draf. Jumat tanpa perempuan diperiksa bila roster aktif memuat perempuan. Info memuat status Tidak tampil, jenis kelamin kosong, Outlet asal, dan enam hari. Penugasan lintas Outlet diperingatkan jika pola draf bertemu hari Masuk pada versi aktif atau versi mendatang di Outlet lain. Cek Kasir tetap mati. CK menjalankan cek orang dan lintas Outlet.

## Database dan pemakai jadwal

- `20261214004900_hrd_jadwal_outlet.sql` menyimpan versi dan roster per Outlet dalam dua tabel privat dengan RLS. Satu transaksi mencatat pola, urutan, waktu server, akun dan peran penyimpan, alasan, serta perubahan per ID. Kunci per Outlet dan nomor revisi melindungi draf lama dari penyimpanan bersamaan.
- Versi efektif dipilih dengan tanggal terbaru sampai tanggal kejadian. Jika tanggal sama, ID versi terbesar yang berlaku. Versi sebelumnya tetap bisa dibaca di Riwayat. Tanggal mundur ditolak menurut tanggal WIB server.
- `hrd.jadwal_efektif_karyawan(p_karyawan, p_outlet, p_tanggal)` menyediakan hasil `masuk`, `libur`, atau null sesuai versi dan penugasan yang ada. P46/P47/P48 dapat memakai pembaca ini bila Outlet kejadian diketahui. Jalur P47 untuk kasus lintas Outlet menunggu aturan di bawah.
- RPC pengelola menerapkan akses baca untuk Owner, Manager, dan HRD. RPC Crew memakai identitas sesi untuk mengikat Outlet. Calon lintas Outlet diambil dari Data Karyawan aktif. Penyimpanan roster tidak memindahkan Outlet asal.

## Pola layar

- Tab garis bawah dan filter terinspirasi Pengaturan jadwal P50. Bilah simpan mengikuti Pengaturan gaji dan memakai `BilahAksi`, pemilih tanggal bersama, serta konfirmasi Buang perubahan.
- Kartu Analisa mengikuti Riwayat absen dan contoh panduan kartu ringkasan, memakai `KartuRingkasHariIni` dan `TabelKartuRingkas`. Crew, pilih karyawan, dan riwayat memakai `TabelCK`. Matriks yang dapat diedit memakai komponen dasar tabel isian seperti pengaturan Kebutuhan orang. Pemilih pola memakai pilihan bersegmen dalam dialog formulir. Pratinjau versi mengikuti pola ikon mata dari daftar Dokumen.
- Tabel dapat digeser di HP dengan kolom pertama tetap terlihat. Tabel daftar mengikuti pagination bersama. Satu aksi simpan menampilkan satu pesan.

## Sisa untuk PM

2. Pilih nasib versi mendatang jika HRD menyimpan dengan tanggal yang lebih awal. Server sementara menahan simpan pada situasi tersebut.
3. Pilih Outlet yang menjadi acuan Riwayat absen untuk penugasan lintas Outlet. Fungsi P47 `hrd.riwayat_jadwal(karyawan, tanggal)` masih memakai pengganti yang menghasilkan null.
5. Tetapkan pola awal anggota baru pada Outlet biasa. Draf sementara meminta HRD menetapkan Masuk atau Libur per hari, atau menerapkan pola contoh yang cocok.
6. Tetapkan izin simpan Manager. Edisi ini memberi baca pada Manager. Simpan tersedia untuk Owner dan HRD sambil menunggu keputusan.
