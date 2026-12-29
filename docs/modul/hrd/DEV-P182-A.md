# DEV P182-A · Audit HRD tanpa database

## Periode gaji dan Periksa foto

Tautan Temuan memakai tanggal awal dan akhir periode kalender. Bulan berjalan berakhir pada hari ini WIB sesuai keputusan PM. Contoh November 2026 membuka 1–30 November, Oktober membuka 1–31 Oktober, dan Februari memakai tanggal terakhir sesuai tahunnya. Periksa foto memeriksa keabsahan dua tanggal dan batas layanan 31 hari. Tautan Beranda yang membawa `sejak` saja memakai rentang bergulir lama. Akses langsung tanpa tanggal memakai awal bulan sampai hari ini.

Temuan “Foto belum dicek” pada Periode gaji menghitung pasangan orang–tanggal untuk Crew yang masih memiliki bukti menunggu. Periksa foto mengelompokkan bukti Masuk/Pulang ke satu baris per sumber, orang, dan tanggal. Daftar juga memuat Freelance dan memakai status gabungan satu baris. Beranda menghitung setiap bukti Crew yang menunggu pada periode terbuka. Untuk membandingkan angka, samakan dulu periode, sumber, status, dan satuan. [Periode gaji](../../../supabase/migrations/20261221009200_hrd_baca_periode_gaji.sql), [Periksa foto](../../../supabase/migrations/20261215004800_hrd_pemeriksaan_absen.sql), [Beranda HRD](../../../supabase/migrations/20261221009002_hrd_rincian_beranda.sql).

Filter Penanda memakai `ProductFilter` yang sudah dipakai filter Outlet dan Status di Periksa foto. Pilihan mencocokkan satu atau lebih penanda pada baris, termasuk bukti Masuk dan Pulang. Filter bekerja bersama tanggal, Outlet, Status, dan pencarian nama. Perubahan filter mengulang halaman dari awal dan membersihkan centang. Hapus pencarian dan filter juga menghapus pilihan Penanda. Lima pilihan berasal dari daftar label yang sama dengan kolom. Telat ditunda sesuai keputusan PM.

## Jadwal dan mockup

Urutan tampilan berangkat dari **Berlaku mulai**. Setiap tanggal membawa indeks hari Senin–Minggu yang dipakai untuk membaca pola, menyimpan perubahan, menampilkan Terjadwal dan Kebutuhan, serta memasangkan peringatan ke tanggalnya. Analisa memakai tanggal yang sama dengan kepala tabel. Tata letak memakai tabel Jadwal dan kartu Analisa yang sudah ada. Format pola tersimpan tetap tujuh posisi Senin–Minggu.

Mockup v15 mengikuti kepala tabel Jadwal dan CK, termasuk saat tanggal mulai diubah. Rekap absen pada mockup mengikuti bilah pencarian, periode, Outlet, dan Kolom dari aplikasi. Periksa foto mengikuti urutan kolom aplikasi dan dialog foto tanpa atribut.

## Sisa untuk PM

Penanda Telat ditunda sesuai keputusan PM. Perbedaan satuan dan cakupan hitungan dicatat di atas. Angka pada Staging belum diverifikasi.
