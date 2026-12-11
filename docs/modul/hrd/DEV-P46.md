# DEV P46 · Absen

## Kontrak untuk P50

- `hrd.jam_kerja_outlet` memakai kunci `(outlet_id, berlaku_mulai)`. Kolom aturan `jam_masuk`, `jam_pulang` (jam WIB, presisi menit), `toleransi_telat_menit`, `batas_pulang_cepat_menit`, `mode_lembur` (`per_hari` atau `per_jam`) dan `nominal_lembur` (rupiah per satuan). Kolom audit `diubah_oleh` dan `diubah_pada`. Jam pulang berada di hari kerja yang sama dan sesudah jam masuk. Nominal `per_jam` dihitung proporsional per menit oleh paket perhitungan.
- Panggil `public.hrd_jam_kerja_efektif(outlet_id, tanggal)`. RPC mengambil versi terakhir yang berlaku pada tanggal itu. Tanggal kosong berarti hari ini di WIB. Respons berisi kunci dan keenam kolom aturan, atau null jika jam belum tersedia. Crew hanya membaca Outlet sendiri. Owner, Manager, dan HRD dapat membaca semua Outlet. P47/P49/P53 dapat memakai fungsi internal `hrd.jam_kerja_efektif(outlet, tanggal)` dari RPC server yang berizin.
- P50 membuat RPC ubah dengan akses sesuai keputusan PM/Owner. Gunakan tabel yang sama, validasi seluruh isian dan izin di server, dan simpan versi bertanggal beserta pelaku dan waktu server secara atomik. Untuk revisi dengan tanggal efektif sama, tangani pasangan kunci yang sama dan simpan jejak audit di P50. Tentukan tanggal efektif di RPC P50. Tanggal yang lebih awal tetap membaca versi sebelumnya. P50 mengisi baris jam Outlet baru sebelum fitur absennya dipakai.
- P46 menyediakan nilai awal untuk 00–05. Outlet biasa 09.45–21.45, Kaliombo 10.15–22.15, CK 07.00–15.00. Toleransi telat 5 menit, batas pulang cepat 30 menit untuk Outlet dan 0 menit untuk CK. Lembur Rp10.000 per hari untuk Outlet dan Rp6.500 per jam untuk CK. Outlet kerja adalah Outlet karyawan, termasuk 00 (CK). Rujukan radius berasal dari `hrd.titik_logistik`. Outlet dengan jam kerja dan tanpa titik tetap dapat absen, dengan alasan lokasi dan penanda untuk HRD.

## Kontrak kejadian untuk P47, P48, dan P54

`hrd.absen_kejadian` menyimpan satu baris per subjek, tanggal WIB, dan jenis. Kolom `waktu` adalah waktu kejadian yang dipakai menghitung durasi. `diterima_pada` adalah jam server saat menerima kiriman, sementara `waktu_hp` menyimpan jam asli hanya untuk absen offline. `foto` adalah jalur objek di bucket privat `hrd-absensi`. Akses foto lewat kebijakan Storage dan tautan berumur pendek. P54 dapat menyaring foto lewat `tanggal` dan `foto` setelah periode gaji ditutup. P48 dapat memakai `perlu_dicek` dan alasan yang disimpan untuk pemeriksaan.

## Alur dan acuan layar

- **Absen** memakai kartu gradasi Beranda CK dan pola kartu hari ini. Kotak status, pengambilan lokasi, dan antrean byte JPEG mengikuti CheckPoint. Saat menekan Kirim tanpa internet, jam HP ikut disimpan. Saat online, server menetapkan jam kejadian. Kiriman tetap tertunda sampai RPC mengakui UUID-nya.
- **Kamera dan izin** mengikuti v15, dengan dialog aplikasi sebagai wadah layar penuh. Foto dari kamera depan dikompres lewat fungsi yang sudah dipakai Stok Terbuang. Panduan Android/iPhone muncul bila kamera tak bisa dibuka.
- **Ringkasan** memakai pasangan label dan nilai dari Rincian CheckPoint, `KartuCatatan` untuk alasan, dan `BilahAksi` dari CheckPoint untuk Kirim. Setelah pulang, satu panel konfirmasi menghitung waktu dari dua kejadian mentah.
- **Absenkan teman** mengikuti tabel Pengumuman untuk pencarian, kolom beku, pagination, dan aksi ikon dengan tooltip. Jam Outlet yang ditampilkan berasal dari pengaturan efektif. Stepper mengikuti Periode gaji v15 dan tercatat di hub desain.
- **Navigasi** menambah Absensi › Absen bagi Crew, termasuk CK. Pintasan Freelance nonaktif dengan label Segera hadir. Beranda memakai pintasan Apps Script sampai peralihan P60.
- Bucket privat memakai kebijakan baca per akun. Layar pemeriksaan P48 dapat meminta tautan berumur pendek dengan `db().storage.from("hrd-absensi").createSignedUrl(foto, 120)` lewat sesi HRD. Foto yang belum tertaut ke kejadian tidak dapat dibaca lewat kebijakan itu.

## Sisa untuk PM

- P47 menghitung jam/status dari kejadian mentah. P48 membuat pemeriksaan HRD. P49 dan P51 menambah Jadwal dan Freelance. P54 menangani retensi foto, termasuk menetapkan kebijakan untuk unggahan yang belum tertaut ke kejadian. P60 mengganti pintasan Beranda saat peralihan.

## Perlu keputusan Owner

Mockup v15 `pulang2` menampilkan satu konfirmasi tanpa nama. Konfirmasi sekarang tetap satu panel dan menampilkan nama hanya untuk absen wakil, termasuk setelah sinkron otomatis. Mohon Owner menilai apakah baris **Untuk** dipertahankan pada absen wakil.

## Temuan peninjau kedua

- Kiriman yang tertunda memakai jam tombol ditekan. Kiriman dapat tertunda meski HP masih menampilkan koneksi online. Masuk yang sudah diantrekan membuka aksi pulang pada hari yang sama.
- Percobaan ulang melewati item yang mendapat penolakan dari layanan dan mempertahankan urutan kiriman. Saat mengambil ulang foto, GPS yang gagal dibaca dicoba lagi.
- Dugaan P4602/P4603 terkonfirmasi. Saat sinkron otomatis, kedua penolakan ditandai gagal dan byte selfie di perangkat diganti Blob kosong. Alasan pada item tersebut kemudian tidak dapat dilengkapi dari antrean. Unggahan privat bisa sudah ada di Storage tanpa tautan ke absensi. Jika server memberi penolakan yang sama ketika formulir masih terbuka saat kirim langsung, selfie tetap ada di formulir. Mekanisme melengkapi alasan pada item offline perlu keputusan bisnis tersendiri.

## Bilah aksi layar depan Absen

Layar depan memakai `BilahAksi` seperti CheckPoint. Jam server atau HP dan tombol Absen masuk atau pulang tampil di dasar layar. Status tetap di kartu jam kerja, dan pintasan tetap tersedia di bawah kartu. Saat data gagal dimuat, tindakan Coba lagi juga memakai bilah bawah. Saat tidak ada aksi masuk atau pulang yang tersisa, jam tampil di kartu. Pengukuran penjaga bilah kini mencakup Absen pada WebKit.
