# DEV P48 · Pemeriksaan dan rekap absen HRD

## Alur

- Dashboard HRD mengikuti kartu angka Beranda Central Kitchen. Empat kartu membuka Rekap dengan filter Belum absen, Periksa foto, Verifikasi pengajuan, dan tab Perlu pengganti di Data Karyawan. Dashboard dan Rekap memakai kalender harian yang sama. Belum absen mencakup Crew terjadwal yang belum punya jam masuk atau izin sehari yang disetujui, termasuk sakit. Jadwal lintas Outlet tetap dihitung sekali di Outlet pada kalender. Kartu Perlu pengganti membaca `perluPengganti()`.
- Periksa foto memakai daftar bersama seperti Supplier, pratinjau Foto Nota Faktur Pembelian, dan dialog alasan seperti Verifikasi pengajuan. Crew dipasangkan per orang/tanggal. Untuk Freelance, pembaca P51 memasangkan foto berdasarkan ID shift. Ini keputusan sementara PM. Pengelompokan ada di sumber daftar foto, yang dapat diubah bila keputusan Owner berbeda.
- Rekap per orang dan Perlu dicek memakai susunan tab Atur rute dan tabel Supplier. Sesuai keputusan PM, Status selalu ke-2 dalam susunan awal. Sebab tampil di bawah Nama dan teks lengkap bisa diketuk. Rincian terbuka lewat tautan mata dari rute Rekap dan memakai kartu bersama seperti Riwayat absen Crew. Ringkasan menerima semua hari pada periode/filter yang sama, sebelum tabel membagi halaman.
- Kartu foto Dashboard dan rentang yang dibuka dari kartu mencakup maksimal 31 tanggal WIB, termasuk hari ini dan 30 hari sebelumnya. Foto yang lebih lama bisa dicari dengan memilih tanggalnya di Periksa foto. Simpan massal menghitung jumlah foto Masuk/Pulang yang akan diputuskan dan berhenti pada 60 foto. Kolom Atribut bawaan Lengkap. HRD dapat mencatat atribut lewat pratinjau saat memberi keputusan foto.

## Data dan audit

- `hrd.p48_putusan` mencatat tindakan foto dan kelayakan hari secara terpisah, bersama akun, waktu, alasan, bukti yang diperiksa, atribut, dan sebab. Tampilan riwayat audit menyebut peran HRD. Revisi dan bukti yang dikirim diperiksa kembali setelah server mengunci target. Perubahan pada satu target yang sudah basi membatalkan aksi massal itu. Indeks keputusan terakhir membedakan jenis foto dan hari.
- HRD dapat memutuskan. Owner dan Manager dapat membaca. Crew hanya mengikuti kebijakan foto P46/P51 untuk bukti yang sudah tertaut pada sesi mereka. Antrean HRD dan jejak audit hanya dibuka lewat RPC yang memeriksa peran. URL sementara untuk gambar berlaku 120 detik.
- `hrd.riwayat_periksa` mengirim penolakan aktif ke Riwayat/Banding P47. Banding yang disetujui cocok dengan waktu penolakan yang diacu. Penolakan lain dan temuan yang belum divalidasi tetap berlaku. Jam kosong dan Alpa memakai alur Banding P47. Ambang jam, radius/GPS, jadwal efektif, dan lembur yang disetujui diperiksa di server. Ringkasan memakai `hitungJamAbsen` dari P47 dan menghitung tiap tanggal sekali.
- Untuk P51, fungsi P48 mengunci shift terlebih dahulu, menolak perubahan bila keputusan shift sudah final, lalu mengisi status dan jejak pemeriksaan pada kedua bukti yang tersedia. Pemberitahuan P48 ditujukan ke akun Crew yang menjadi subjek keputusan.
- Untuk P54, `hrd.p48_temuan_periode(p_bulan, p_sampai)` mengembalikan satu baris per orang/hari yang memiliki temuan atau hasil pemeriksaan, bersama sebab, indikator pemeriksaan tertunda, penolakan aktif, waktu, dan atribut. Tanggal masukan dinormalkan ke tanggal 1 bulan yang sama. Ambil `hrd.p48_kunci_periode(p_bulan)` di transaksi yang membekukan data. P48 mengecek status tertutup lewat `hrd.riwayat_periode_tertutup`. P54 mengisi sumber status dan mengoordinasikan kunci bulan dengan M2 sebelum tutup periode.
- `hrd.buat_pemberitahuan` dipanggil sekali untuk setiap keputusan Tolak Crew yang tersimpan. Pesannya membawa alasan dan membuka bulan terkait di Riwayat. Perubahan foto dan status kelayakan tetap bisa diaudit secara terpisah.

## Konvensi kode

- Impor fungsi khusus HRD di Rekap mengikuti jalur relatif yang dipakai Riwayat absen P47, Pengaturan jadwal P50, dan Freelance P51. Fungsi umum seperti format angka tetap dari ekspor publik `@ssn/domain`.

## Sisa untuk PM

- Rentang P48 mulai `20261215004800` sesuai arahan PM. Cabang P56 kemudian memakai `20261215005600`. Urutan migrasi Staging tetap aman apabila P48 digabung sebelum P56.
- Owner masih meninjau susunan baris Freelance. P54 menyambungkan status periode, membekukan temuan, serta menangani retensi foto.
- Uji Owner di HP sebagai HRD. Dari Dashboard, buka Periksa foto, ketuk foto Masuk/Pulang dan simpan atribut dengan OK. Tolak satu absen uji. Di Rekap › Perlu dicek, sahkan satu hari dan tolak hari lain. Cek kartu serta Jejak keputusan. Sebagai Crew, buka lonceng, ketuk alasan, dan pastikan Riwayat menyediakan Banding.
