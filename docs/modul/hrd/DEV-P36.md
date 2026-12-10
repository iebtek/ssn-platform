# DEV P36 — Maintenance

## Kontrak

- `hrd_lapor_kerusakan({lokasi, aset, deskripsi, foto})` membuat nomor harian WIB `KR-MMDD-NN` dan jam dari server. Outlet berasal dari akun Crew aktif. Foto wajib 1–3.
- `hrd_daftar_maintenance()` memberi waktu server, daftar, dan konfigurasi tarif sesuai hak. Crew hanya menerima daftar outlet sendiri. Logistik hanya melihat laporan Valid. Owner dan Manager mengelola seluruh laporan. `hrd_detail_maintenance(id)` mengikuti batas yang sama, termasuk akses foto bertanda waktu.
- `hrd_ubah_maintenance({id, revisi, aksi, ...})` menerima validasi/koreksi dari Owner atau Manager dan draf/selesai dari Logistik. Revisi mengunci perubahan yang sudah basi. Validasi otomatis memakai tarif database. Simpan draf pertama atau langsung Selesai mencatat waktu mulai di server. Penyerahan ulang memakai waktu selesai terbaru.
- `hrd_verifikasi_maintenance({ids, verifikasi, alasan})` mengunci laporan terurut dan menerapkan keputusan dalam satu transaksi. Satu laporan yang tidak memenuhi syarat membatalkan seluruh aksi. Laporan dikembalikan dengan satu alasan yang sama.
- `hrd_final_maintenance(bulan)` khusus Owner untuk bulan yang telah lewat, dengan snapshot yang tidak dihitung ulang. M5 belum membaca snapshot. Nilai awal tarif, pokok, dan pembulatan tersimpan di `hrd.param_maintenance`. Layar setelan nominal menyusul.
- Pemicu pemberitahuan mengirim laporan baru ke Owner/Manager, tugas Valid dan pengembalian Belum sesuai ke Logistik. Tautan lonceng membuka detail berdasarkan ID laporan.

## Revisi peninjau kedua

- Koreksi **Belum selesai** mengosongkan keputusan, waktu, dan alasan verifikasi sebelumnya. Riwayat audit tetap tersedia. Simpan draf hanya meneruskan keputusan **Belum sesuai** agar alasan pengembalian tetap terlihat. Laporan yang dibuka kembali menjadi Ditangani dan hasil berikutnya perlu verifikasi baru.
- Bulan SLA dihitung dalam WIB. Validasi memakai kunci bulan yang sama dengan Final sebelum mengunci laporan. Koreksi dan verifikasi memakai kunci baris yang juga diambil Final. Ketiganya mengecek snapshot bulan sesudah mengambil kunci dan menolak keputusan saat bulan sudah Final. Pengiriman hasil oleh Logistik tetap tersedia, dan verifikasi hasil itu ditolak jika bulan SLA sudah Final.
- Form manual menolak nominal di luar rentang bilangan bulat database dan menampilkan **Nominal tidak valid.** pada isian. Server membedakan galat nominal dari catatan wajib. Impor tipe dan aturan Maintenance di layar lewat `@ssn/domain`.

## Tampilan

Form mengikuti kartu isian CK dan catatan putih. Daftar memakai TabelCK, bilah filter, ikon aksi yang terdaftar, dan pagination bersama. Keputusan massal menggunakan centang P35. Kartu memakai KartuRingkasBertab, KartuRingkasHariIni, dan TabelKartuRingkas dengan Status eksplisit di HP. Batas aksi utama mengikuti BilahAksi. Nomor daftar berupa teks biasa dan detail dibuka lewat Aksi, mengikuti aturan daftar CK. Tidak ada antrean offline atau tombol Mulai.

Detail pengerjaan memakai kembali dan dialog Buang perubahan dari pola Ubah CK. Tautan laporan pada lonceng tetap membuka detail saat pengguna sudah berada di halaman tujuan. Tunjangan membedakan jumlah terverifikasi tepat waktu dan terlambat. Nominal tepat waktu yang masih menunggu verifikasi tampil terpisah dengan keterangan belum masuk hitungan.

Butir 0 memakai `kolomStatusHP` pada pemanggil yang membutuhkan kolom Status di posisi kedua. Judul dan urutan laptop tetap dari pemanggil. Lonceng menandai pemberitahuan dibaca di tab tujuan melalui parameter URL dan membersihkannya setelah berhasil. Centang semua selama memuat nonaktif tanpa penjelasan hasil kosong.

## Tindak lanjut CI 48428205491

- Penjaga bilah memindai impor `BilahAksi`, sehingga tiga rute Maintenance baru ikut diuji. Fixture sekarang membuka formulir validasi, pengerjaan, dan laporan melalui peran serta aksi yang berlaku. Tiga layar memakai `formHalaman`, pola formulir CK yang mengimbangi padding bawah kerangka agar bilah menempel di kaki area gulir.
- Tes P21f membatasi data pada pengumuman umum. Pemberitahuan pribadi ke Owner, Manager, dan Logistik dari tes Maintenance memiliki hitungan belum dibaca sendiri dan tetap diuji di P35/P36.
- Tabel daftar yang memuat atau kosong dapat menerima fokus papan ketik walau belum memiliki aksi baris. Ini menutup keadaan `scrollable-region-focusable` yang muncul pada audit Data Karyawan di WebKit.

## Tindak lanjut CI 48442593005

- Acuan Produksi dan Acuan Packing merakit rincian bahan dari katalog bersama. Katalog menunggu seluruh halaman `ck_stok_saldo`, yang sebelumnya memanggil `boleh_lihat_harga()` untuk setiap saldo kandidat walaupun hanya mengirim 500 baris. Pada data uji ramai, detail Packing sudah terbuka sementara katalog masih dimuat dan tabel menulis “Belum ada bahan.”
- Migrasi `20261210002300_ck_saldo_izin_sekali.sql` memakai pola BUG-13. PostgreSQL mengevaluasi izin harga dan akses CK sekali per kueri melalui `InitPlan`. Susunan kolom, penyamaran harga, batas akses, dan `security_barrier` tetap memakai kontrak lama. Tes Acuan memakai data nyata di database lokal dan mempertahankan asersi serta batas waktunya.
- Tes Pembeli juga mereproduksi `Response has been disposed` tanpa batas total CI. Sesudah kembali dari detail, baris dari cache sudah terlihat sementara fixture pagination masih membaca respons pembaruan dari server. Tes kini menunggu handler yang masih aktif sebelum Playwright menutup halaman.

## Retensi

- Foto memakai bucket privat `hrd-maintenance`, dikompres dengan pola Stok Terbuang. Setelah 60 hari dari waktu laporan, akses baca berhenti dan pekerja terjadwal menghapus objek melalui Storage API. Metadata laporan dan riwayat tetap tersimpan. Unggahan yang tidak dipakai dibersihkan setelah satu hari.
- Jadwal berjalan tiap jam pada menit 15 UTC, maksimum 100 objek per giliran. Objek yang gagal dihapus akan muncul lagi pada giliran berikutnya.
- PM perlu memasang fungsi `maintenance-retensi` tanpa pemeriksaan JWT gateway dan menyediakan konfigurasi cron sesuai pola `dokumen-sinkron`: vault `maintenance_project_url` dan `maintenance_cron_secret` serta variabel server `MAINTENANCE_CRON_SECRET` dengan nilai yang cocok. Penyesuaian workflow dan pemasangan lingkungan di luar wilayah P36.

## Perlu keputusan Owner

- Jika diperlukan layar pembekuan bulan dan riwayat bulan, masukkan ke brief payroll atau pengaturan berikutnya. P36 menyiapkan RPC dan snapshot saja.
- Lintas bulan mengikuti PRD 10 Des. Penyelesaian terlambat masuk bulan jatuh tempo sebelum snapshot dikunci, dengan tunjangan Rp0. Implementasi lama mengelompokkan kasus terbawa dengan cara berbeda.
- Alasan koreksi dan tarif dimasukkan secara manual sesuai PRD. Saat laporan dikoreksi menjadi Selesai tanpa jam pengerjaan, pokok ikut dihitung dan tunjangan Rp0.
- Keputusan Owner yang dipertahankan pada revisi ini adalah maksimum tiga foto pengerjaan untuk semua putaran dan retensi 60 hari sejak laporan dibuat, termasuk tugas yang masih terbuka.
